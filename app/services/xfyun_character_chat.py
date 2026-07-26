"""
讯飞超拟人数字人交互服务
基于 WebSocket API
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
from typing import Optional, Dict, Any
import websockets


class XfyunCharacterChat:
    def __init__(self, app_id: str, api_key: str, api_secret: str):
        self.app_id = app_id
        self.api_key = api_key
        self.api_secret = api_secret
        self.base_url = "wss://sparkos.xfyun.cn/v1/openapi/chat"
        self.ws = None
        self.connected = False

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
        print(f"[超拟人数字人] WebSocket 已连接")

    async def chat(self, text: str, user_id: str = "default_user") -> Dict[str, Any]:
        """
        发送聊天消息

        Args:
            text: 用户输入的文本
            user_id: 用户ID

        Returns:
            包含回复文本和其他信息的字典
        """
        if not self.connected:
            await self.connect()

        # 构造请求消息
        request_msg = {
            "header": {
                "app_id": self.app_id,
                "uid": user_id,
                "request_id": str(uuid.uuid4()),
                "status": 0,  # 0: 首次请求, 1: 中间请求, 2: 最后一次请求
                "stmid": str(uuid.uuid4())  # 流消息ID
            },
            "parameter": {
                "chat": {
                    "domain": "general",
                    "temperature": 0.5,
                    "max_tokens": 2048
                }
            },
            "payload": {
                "message": {
                    "text": [
                        {
                            "role": "user",
                            "content": text
                        }
                    ]
                }
            }
        }

        print(f"[超拟人数字人] 发送消息: {text}")
        await self.ws.send(json.dumps(request_msg))

        # 接收响应
        full_response = ""
        while True:
            response = await self.ws.recv()
            data = json.loads(response)

            print(f"[超拟人数字人] 收到响应: {json.dumps(data, ensure_ascii=False)}")

            if data['header']['code'] != 0:
                raise Exception(f"请求失败: {data['header']['message']}")

            # 提取文本内容
            if 'payload' in data and 'choices' in data['payload']:
                choices = data['payload']['choices']
                if 'text' in choices and len(choices['text']) > 0:
                    content = choices['text'][0].get('content', '')
                    full_response += content

            # 检查是否结束
            if data['header']['status'] == 2:
                break

        return {
            "text": full_response,
            "success": True
        }

    async def close(self):
        """关闭连接"""
        if self.ws:
            await self.ws.close()
            self.connected = False
            print(f"[超拟人数字人] WebSocket 已关闭")


# 创建全局实例
from app.core.config import settings

xfyun_character_chat_service = XfyunCharacterChat(
    app_id=settings.XFYUN_VIRTUAL_HUMAN_APPID,
    api_key=settings.XFYUN_VIRTUAL_HUMAN_API_KEY,
    api_secret=settings.XFYUN_VIRTUAL_HUMAN_API_SECRET
)
