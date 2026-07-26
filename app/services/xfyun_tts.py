"""
讯飞语音合成(TTS)服务
使用讯飞语音合成 WebAPI，通过 WebSocket 协议进行语音合成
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

import httpx
from app.core.config import settings

logger = logging.getLogger(__name__)


class XfyunTTSService:
    """讯飞语音合成服务 -- 将文本转为语音，支持多种音色"""

    def __init__(self):
        self.app_id = settings.XFYUN_TTS_APPID
        self.api_key = settings.XFYUN_TTS_API_KEY
        self.api_secret = settings.XFYUN_TTS_API_SECRET
        self.host = "tts-api.xfyun.cn"
        self.base_url = f"https://{self.host}"
        self.path = "/v2/tts"

    def _build_auth_url(self) -> str:
        """构建带签名鉴权的 WebSocket URL

        讯飞 TTS WebAPI 使用 HMAC-SHA256 签名方式鉴权，
        签名过程与数字人服务一致。
        """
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

        return f"wss://{self.host}{self.path}?{query}"

    async def synthesize(
        self,
        text: str,
        vcn: str = "xiaoyan",
        speed: int = 50,
        volume: int = 50,
        pitch: int = 50,
    ) -> bytes:
        """将文本合成为语音，返回音频 bytes（PCM / raw）

        Args:
            text:   要合成的文本
            vcn:    音色名称，如 xiaoyan(女)、xiaoyu(男)、vixy(女童)、x3_qianxue(千雪)
            speed:  语速 0-100
            volume: 音量 0-100
            pitch:  音调 0-100

        Returns:
            合成后的音频二进制数据
        """
        try:
            import websockets
        except ImportError:
            raise RuntimeError("请安装 websockets 库: pip install websockets")

        ws_url = self._build_auth_url()

        # 构造请求参数
        common_args = {
            "app_id": self.app_id,
        }
        business_args = {
            "aue": "raw",           # 音频编码: raw(pcm), lame(mp3)
            "auf": "audio/L16;rate=16000",  # 音频采样率
            "vcn": vcn,             # 音色
            "speed": speed,
            "volume": volume,
            "pitch": pitch,
            "tte": "utf8",          # 文本编码
            "bgs": 0,               # 是否有背景音
        }

        # 将文本分片（讯飞单次请求文本长度限制约 8000 字节）
        text_bytes = text.encode("utf-8")
        text_base64 = base64.b64encode(text_bytes).decode("utf-8")

        data_args = {
            "status": 2,   # 2 = 最一帧（单次请求模式）
            "text": text_base64,
        }

        frame = {
            "common": common_args,
            "business": business_args,
            "data": data_args,
        }

        audio_chunks: list[bytes] = []

        try:
            async with websockets.connect(ws_url) as ws:
                await ws.send(json.dumps(frame))

                while True:
                    resp_bytes = await asyncio.wait_for(
                        ws.recv(), timeout=30.0
                    )
                    resp = json.loads(resp_bytes)

                    code = resp.get("code", -1)
                    if code != 0:
                        error_msg = resp.get("message", "未知错误")
                        raise RuntimeError(
                            f"讯飞TTS合成失败: code={code}, message={error_msg}"
                        )

                    audio_data = resp.get("data", {}).get("audio", "")
                    if audio_data:
                        audio_chunks.append(base64.b64decode(audio_data))

                    # status=2 表示最后一帧
                    if resp.get("data", {}).get("status") == 2:
                        break

        except Exception as e:
            logger.error(f"讯飞TTS合成异常: {e}")
            raise

        return b"".join(audio_chunks)

    async def synthesize_to_base64(
        self,
        text: str,
        vcn: str = "xiaoyan",
        speed: int = 50,
        volume: int = 50,
        pitch: int = 50,
    ) -> str:
        """合成语音并返回 base64 编码"""
        audio_bytes = await self.synthesize(
            text, vcn=vcn, speed=speed, volume=volume, pitch=pitch
        )
        return base64.b64encode(audio_bytes).decode("utf-8")


# 全局实例
xfyun_tts_service = XfyunTTSService()
