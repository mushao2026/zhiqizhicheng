"""
讯飞数字人视频生成服务（异步任务模式）
基于 https://www.xfyun.cn/doc/spark/videoGenerate.html
"""
import asyncio
import base64
import hashlib
import hmac
from datetime import datetime, timezone
from email.utils import format_datetime
from urllib.parse import urlencode
import httpx
from typing import Dict, Any, Optional


class XfyunVideoGenerate:
    def __init__(self, app_id: str, api_key: str, api_secret: str):
        self.app_id = app_id
        self.api_key = api_key
        self.api_secret = api_secret
        self.host = "vms.cn-huadong-1.xf-yun.com"
        self.base_url = f"https://{self.host}"

    def _signed_url(self, path: str) -> str:
        """生成 HMAC-SHA256 签名 URL"""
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

    async def create_task(
        self,
        prompt: str,
        word_count: Optional[int] = None,
        callback_url: Optional[str] = None,
    ) -> Dict[str, Any]:
        """创建视频生成任务，返回 task_id"""
        path = "/v1/private/video/generate"

        body: Dict[str, Any] = {
            "header": {"app_id": self.app_id},
            "parameter": {
                "avatar": {"prompt": prompt}
            },
        }

        if word_count is not None:
            body["parameter"]["avatar"]["word_count"] = word_count
        if callback_url:
            body["header"]["callback_url"] = callback_url

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(self._signed_url(path), json=body)
            response.raise_for_status()
            return response.json()

    async def query_task(self, task_id: str) -> Dict[str, Any]:
        """查询视频生成任务状态，完成时返回 payload（含 video/audio 等 URL）"""
        path = "/v1/private/video/query"

        body = {
            "header": {
                "app_id": self.app_id,
                "task_id": task_id,
            }
        }

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(self._signed_url(path), json=body)
            response.raise_for_status()
            return response.json()

    async def poll_until_complete(
        self,
        task_id: str,
        poll_interval: float = 3.0,
        max_wait: float = 300.0,
    ) -> Dict[str, Any]:
        """轮询直到任务完成"""
        elapsed = 0.0
        while elapsed < max_wait:
            result = await self.query_task(task_id)
            header = result.get("header", {})
            task_status = header.get("task_status", "")

            if task_status in ("3", "4"):
                return result

            await asyncio.sleep(poll_interval)
            elapsed += poll_interval

        raise TimeoutError(f"视频生成超时（{max_wait}秒），task_id: {task_id}")


from app.core.config import settings

xfyun_video_generate_service = XfyunVideoGenerate(
    app_id=settings.XFYUN_VIRTUAL_HUMAN_APPID,
    api_key=settings.XFYUN_VIRTUAL_HUMAN_API_KEY,
    api_secret=settings.XFYUN_VIRTUAL_HUMAN_API_SECRET,
)
