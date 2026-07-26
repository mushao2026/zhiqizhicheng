"""
讯飞语音听写(STT)服务
使用讯飞语音听写 WebAPI，通过 WebSocket 协议将音频转为文字
签名方式与 xfyun_tts.py 一致（HMAC-SHA256）
"""
import asyncio
import base64
import hashlib
import hmac
import json
import logging
from datetime import datetime, timezone
from email.utils import format_datetime
from typing import Optional
from urllib.parse import urlencode

from app.core.config import settings

logger = logging.getLogger(__name__)


class XfyunSTTService:
    """讯飞语音听写服务 -- 将音频 base64 转为文字"""

    def __init__(self):
        self.app_id = settings.XFYUN_STT_APPID
        self.api_key = settings.XFYUN_STT_API_KEY
        self.api_secret = settings.XFYUN_STT_API_SECRET
        self.host = "ws-api.xfyun.cn"
        self.path = "/v2/iat"
        self.base_url = f"wss://{self.host}{self.path}"

    def _build_auth_url(self) -> str:
        """构建带签名鉴权的 WebSocket URL（与 TTS 签名方式一致）"""
        date = format_datetime(datetime.now(timezone.utc), usegmt=True)

        signature_origin = (
            f"host: {self.host}\n"
            f"date: {date}\n"
            f"GET {self.path} HTTP/1.1"
        )

        signature_sha = hmac.new(
            self.api_secret.encode("utf-8"),
            signature_origin.encode("utf-8"),
            digestmod=hashlib.sha256,
        ).digest()

        signature = base64.b64encode(signature_sha).decode("utf-8")

        authorization_origin = (
            f'api_key="{self.api_key}", '
            f'algorithm="hmac-sha256", '
            f'headers="host date request-line", '
            f'signature="{signature}"'
        )

        authorization = base64.b64encode(
            authorization_origin.encode("utf-8")
        ).decode("utf-8")

        query = urlencode({
            "host": self.host,
            "date": date,
            "authorization": authorization,
        })

        return f"{self.base_url}?{query}"

    async def recognize(self, audio_base64: str, audio_format: str = "wav") -> str:
        """
        将音频 base64 转为文字

        Args:
            audio_base64: 音频的 base64 编码字符串
            audio_format: 音频格式（wav, pcm, mp3 等）

        Returns:
            识别出的文字
        """
        try:
            import websockets
        except ImportError:
            raise RuntimeError("请安装 websockets 库: pip install websockets")

        ws_url = self._build_auth_url()

        # 讯飞听写 API 分帧发送音频数据
        # 每帧最大 1280 字节，每次发送 40ms 音频
        audio_bytes = base64.b64decode(audio_base64)
        chunk_size = 1280
        total_bytes = len(audio_bytes)

        # 计算帧数
        frame_count = (total_bytes + chunk_size - 1) // chunk_size

        # 通用参数
        common_args = {
            "app_id": self.app_id,
        }

        # 业务参数
        business_args = {
            "language": "zh_cn",
            "domain": "iat",
            "accent": "mandarin",
            "vad_eos": 3000,  # 静默检测时间（ms）
            "dwa": "wpgs",   # 动态修正
            "ptt": 0,        # 不返回标点（1=返回标点）
        }

        result_text = ""

        try:
            async with websockets.connect(ws_url, ping_interval=None) as ws:
                for i in range(frame_count):
                    start = i * chunk_size
                    end = min(start + chunk_size, total_bytes)
                    chunk = audio_bytes[start:end]
                    chunk_b64 = base64.b64encode(chunk).decode("utf-8")

                    # status: 0=第一帧, 1=中间帧, 2=最后一帧
                    if frame_count == 1:
                        status = 2
                    elif i == 0:
                        status = 0
                    elif i == frame_count - 1:
                        status = 2
                    else:
                        status = 1

                    frame = {
                        "common": common_args,
                        "business": business_args,
                        "data": {
                            "status": status,
                            "format": f"audio/{audio_format}",
                            "encoding": "raw",
                            "audio": chunk_b64,
                        },
                    }

                    # 第一帧需要携带更多信息
                    if status == 0:
                        frame["data"]["format"] = f"audio/{audio_format}"
                        frame["data"]["encoding"] = "raw"

                    await ws.send(json.dumps(frame))

                    # 等待一小段时间，避免发送过快
                    if status != 2:
                        await asyncio.sleep(0.04)

                # 接收识别结果
                while True:
                    resp_bytes = await asyncio.wait_for(ws.recv(), timeout=30.0)
                    resp = json.loads(resp_bytes)

                    code = resp.get("code", -1)
                    if code != 0:
                        error_msg = resp.get("message", "未知错误")
                        raise RuntimeError(
                            f"讯飞STT识别失败: code={code}, message={error_msg}"
                        )

                    # 拼接识别结果
                    result = resp.get("data", {}).get("result", {})
                    if result:
                        ws_list = result.get("ws", [])
                        for ws_item in ws_list:
                            for cw in ws_item.get("cw", []):
                                result_text += cw.get("w", "")

                    # status=2 表示最后一帧
                    if resp.get("data", {}).get("status") == 2:
                        break

        except Exception as e:
            logger.error(f"讯飞STT识别异常: {e}")
            raise

        return result_text


# 全局实例
xfyun_stt_service = XfyunSTTService()
