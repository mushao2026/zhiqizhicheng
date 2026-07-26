"""
讯飞数字人 WebSocket 服务
基于官方 demo 改造
"""
import asyncio
import json
import uuid
import base64
import hashlib
import hmac
from datetime import datetime
from time import mktime
from wsgiref.handlers import format_date_time
from urllib.parse import urlencode
from typing import Optional, Callable
import websockets


class XfyunAvatarWebSocket:
    def __init__(self, app_id: str, api_key: str, api_secret: str):
        self.app_id = app_id
        self.api_key = api_key
        self.api_secret = api_secret
        self.base_url = "wss://avatar.cn-huadong-1.xf-yun.com/v1/interact"
        self.ws = None
        self.stream_url = None
        self.connected = False
        self.avatar_linked = False

    def _generate_auth_url(self) -> str:
        """生成带鉴权的 WebSocket URL"""
        # 解析 URL
        url = self.base_url.replace("wss://", "")
        host = url.split("/")[0]
        path = "/" + "/".join(url.split("/")[1:])

        # 生成时间戳
        now = datetime.now()
        date = format_date_time(mktime(now.timetuple()))

        # 生成签名
        signature_origin = f"host: {host}\ndate: {date}\nGET {path} HTTP/1.1"
        signature_sha = hmac.new(
            self.api_secret.encode('utf-8'),
            signature_origin.encode('utf-8'),
            digestmod=hashlib.sha256
        ).digest()
        signature_sha = base64.b64encode(signature_sha).decode('utf-8')

        # 生成 authorization
        authorization_origin = (
            f'api_key="{self.api_key}", '
            f'algorithm="hmac-sha256", '
            f'headers="host date request-line", '
            f'signature="{signature_sha}"'
        )
        authorization = base64.b64encode(authorization_origin.encode('utf-8')).decode('utf-8')

        # 组装 URL
        params = urlencode({
            "host": host,
            "date": date,
            "authorization": authorization
        })

        return f"{self.base_url}?{params}"

    async def connect(self):
        """连接 WebSocket"""
        auth_url = self._generate_auth_url()
        self.ws = await websockets.connect(auth_url)
        self.connected = True
        print(f"[WebSocket] 已连接")

    async def start_avatar(self, avatar_id: str, vcn: str = "x3_qianxue") -> str:
        """启动数字人"""
        if not self.connected:
            await self.connect()

        start_msg = {
            "header": {
                "app_id": self.app_id,
                "request_id": str(uuid.uuid4()),
                "ctrl": "start"
            },
            "parameter": {
                "tts": {
                    "vcn": vcn
                },
                "avatar": {
                    "stream": {
                        "protocol": "xrtc"
                    },
                    "avatar_id": avatar_id
                }
            }
        }

        print(f"[WebSocket] 发送启动请求: {json.dumps(start_msg, ensure_ascii=False)}")
        await self.ws.send(json.dumps(start_msg))

        # 等待响应
        response = await self.ws.recv()
        data = json.loads(response)

        print(f"[WebSocket] 收到响应: {json.dumps(data, ensure_ascii=False)}")

        if data['header']['code'] != 0:
            raise Exception(f"启动失败: {data['header']['message']}")

        # 检查是否有 stream_url
        if 'avatar' in data['payload'] and 'stream_url' in data['payload']['avatar']:
            self.stream_url = data['payload']['avatar']['stream_url']
            self.avatar_linked = True
            print(f"[WebSocket] 获取到流地址: {self.stream_url}")
            return self.stream_url

        return None

    async def send_text(self, text: str, vcn: str = "x3_qianxue"):
        """发送文本让数字人说话"""
        if not self.avatar_linked:
            raise Exception("数字人未连接")

        text_msg = {
            "header": {
                "app_id": self.app_id,
                "request_id": str(uuid.uuid4()),
                "ctrl": "text_driver"
            },
            "parameter": {
                "tts": {
                    "vcn": vcn
                },
                "avatar_dispatch": {
                    "interactive_mode": 0
                }
            },
            "payload": {
                "text": {
                    "content": text
                }
            }
        }

        await self.ws.send(json.dumps(text_msg))
        print(f"[WebSocket] 发送文本: {text}")

    async def ping(self):
        """发送心跳"""
        ping_msg = {
            "header": {
                "app_id": self.app_id,
                "request_id": str(uuid.uuid4()),
                "ctrl": "ping"
            }
        }
        await self.ws.send(json.dumps(ping_msg))

    async def close(self):
        """关闭连接"""
        if self.ws:
            await self.ws.close()
            self.connected = False
            self.avatar_linked = False
            print(f"[WebSocket] 已关闭")


# 创建全局实例
from app.core.config import settings

xfyun_avatar_ws_service = XfyunAvatarWebSocket(
    app_id=settings.XFYUN_VIRTUAL_HUMAN_APPID,
    api_key=settings.XFYUN_VIRTUAL_HUMAN_API_KEY,
    api_secret=settings.XFYUN_VIRTUAL_HUMAN_API_SECRET
)
