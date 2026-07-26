"""
讯飞星火大模型服务
使用 OpenAI 兼容的 HTTP API 调用讯飞星火模型
"""
import httpx
from typing import List, Dict, Optional
from app.core.config import settings


class XfyunService:
    def __init__(self):
        self.api_password = settings.XFYUN_API_PASSWORD
        self.base_url = settings.XFYUN_BASE_URL
        self.model = settings.XFYUN_MODEL

    async def chat(
        self,
        question: str,
        history: Optional[List[Dict[str, str]]] = None
    ) -> str:
        """
        调用讯飞星火大模型进行对话

        Args:
            question: 用户问题
            history: 历史对话记录 [{"role": "user", "content": "..."}, {"role": "assistant", "content": "..."}]

        Returns:
            AI回答内容
        """
        # 构建消息列表
        messages = []

        # 添加历史记录
        if history:
            messages.extend(history)

        # 添加当前问题
        messages.append({
            "role": "user",
            "content": question
        })

        # 构建请求体（OpenAI 兼容格式）
        payload = {
            "model": self.model,
            "messages": messages,
            "stream": False,
            "max_tokens": 2048,
            "temperature": 0.7
        }

        # 构建请求头（Bearer APIPassword）
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {self.api_password}"
        }

        # 完整 URL
        url = f"{self.base_url}/chat/completions"

        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(
                    url,
                    json=payload,
                    headers=headers
                )
                response.raise_for_status()

                result = response.json()

                # 解析响应（OpenAI 兼容格式）
                if "choices" in result and len(result["choices"]) > 0:
                    return result["choices"][0]["message"]["content"]
                else:
                    raise Exception(f"讯飞API返回格式异常: {result}")

        except httpx.HTTPStatusError as e:
            raise Exception(f"讯飞API调用失败 (HTTP {e.response.status_code}): {e.response.text}")
        except Exception as e:
            raise Exception(f"讯飞API调用异常: {str(e)}")


# 创建全局实例
xfyun_service = XfyunService()
