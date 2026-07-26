"""
讯飞数字人视频生成服务
使用讯飞 AI虚拟人技术 WebApi
"""
import base64
import hashlib
import hmac
from datetime import datetime, timezone
from email.utils import format_datetime
from urllib.parse import urlencode
import httpx
from typing import Dict, Any


class XfyunVirtualHuman:
    def __init__(self, app_id: str, api_key: str, api_secret: str):
        self.app_id = app_id
        self.api_key = api_key
        self.api_secret = api_secret
        self.host = "vms.cn-huadong-1.xf-yun.com"
        self.base_url = f"https://{self.host}"

    def _signed_url(self, path: str) -> str:
        """生成签名URL"""
        date = format_datetime(datetime.now(timezone.utc), usegmt=True)
        request_line = f"POST {path} HTTP/1.1"

        signature_origin = (
            f"host: {self.host}\n"
            f"date: {date}\n"
            f"{request_line}"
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

        return f"{self.base_url}{path}?{query}"

    async def start(
        self,
        avatar_id: str = "118801001",
        width: int = 1280,
        height: int = 720,
        protocol: str = "xrtc"
    ) -> Dict[str, Any]:
        """
        启动数字人会话

        Args:
            avatar_id: 数字人形象ID
            width: 视频宽度
            height: 视频高度
            protocol: 流协议 (xrtc 适合网页播放, rtmp 需要转码)

        Returns:
            包含 session 和 stream_url 的响应
        """
        path = "/v1/private/vms2d_start"
        body = {
            "header": {
                "app_id": self.app_id,
                "uid": "",
            },
            "parameter": {
                "vmr": {
                    "stream": {
                        "protocol": protocol
                    },
                    "avatar_id": avatar_id,
                    "width": width,
                    "height": height,
                }
            },
        }

        print(f"[DEBUG] 请求 URL: {self._signed_url(path)}")
        print(f"[DEBUG] 请求 Body: {body}")

        async with httpx.AsyncClient(timeout=30.0) as client:
            try:
                response = await client.post(self._signed_url(path), json=body)
                print(f"[DEBUG] 响应状态码: {response.status_code}")
                print(f"[DEBUG] 响应内容: {response.text}")
                response.raise_for_status()
                return response.json()
            except httpx.HTTPStatusError as e:
                print(f"[ERROR] HTTP 错误状态码: {e.response.status_code}")
                print(f"[ERROR] 错误响应内容: {e.response.text}")
                raise

    async def say(
        self,
        session: str,
        text: str,
        vcn: str = "x3_qianxue",
        speed: int = 50,
        pitch: int = 50,
        volume: int = 50
    ) -> Dict[str, Any]:
        """
        让数字人说话

        Args:
            session: 会话ID
            text: 要说的文本
            vcn: 音色 (x3_qianxue 是默认女声)
            speed: 语速 (0-100)
            pitch: 音调 (0-100)
            volume: 音量 (0-100)

        Returns:
            响应数据
        """
        path = "/v1/private/vms2d_ctrl"
        text_base64 = base64.b64encode(text.encode("utf-8")).decode("utf-8")

        body = {
            "header": {
                "app_id": self.app_id,
                "session": session,
                "uid": "",
            },
            "parameter": {
                "tts": {
                    "vcn": vcn,
                    "speed": speed,
                    "pitch": pitch,
                    "volume": volume,
                }
            },
            "payload": {
                "text": {
                    "encoding": "utf8",
                    "status": 3,
                    "seq": 1,
                    "text": text_base64,
                },
                "ctrl_w": {
                    "encoding": "utf8",
                    "format": "json",
                    "status": 3,
                    "seq": 1,
                },
            },
        }

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(self._signed_url(path), json=body)
            response.raise_for_status()
            return response.json()

    async def ping(self, session: str) -> Dict[str, Any]:
        """
        保活心跳

        Args:
            session: 会话ID

        Returns:
            响应数据
        """
        path = "/v1/private/vms2d_ping"
        body = {
            "header": {
                "app_id": self.app_id,
                "uid": "",
                "session": session,
            }
        }

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(self._signed_url(path), json=body)
            response.raise_for_status()
            return response.json()

    async def stop(self, session: str) -> Dict[str, Any]:
        """
        停止数字人会话

        Args:
            session: 会话ID

        Returns:
            响应数据
        """
        path = "/v1/private/vms2d_stop"
        body = {
            "header": {
                "app_id": self.app_id,
                "uid": "",
                "session": session,
            }
        }

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(self._signed_url(path), json=body)
            response.raise_for_status()
            return response.json()


# 创建全局实例
from app.core.config import settings

xfyun_virtual_human_service = XfyunVirtualHuman(
    app_id=settings.XFYUN_VIRTUAL_HUMAN_APPID,
    api_key=settings.XFYUN_VIRTUAL_HUMAN_API_KEY,
    api_secret=settings.XFYUN_VIRTUAL_HUMAN_API_SECRET
)
