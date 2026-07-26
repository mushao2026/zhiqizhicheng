"""
统一LLM客户端
支持 DeepSeek 和讯飞星火双通道，DeepSeek 优先，失败自动降级讯飞
"""
import json
import logging
from typing import AsyncGenerator, Dict, List

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)


class LLMClient:
    """统一 LLM 调用客户端，支持流式和非流式调用，具备自动降级能力"""

    def __init__(self):
        # 双通道配置：DeepSeek（主） + 讯飞星火（备），实现高可用降级
        self._deepseek_api_key = settings.DEEPSEEK_API_KEY
        self._deepseek_base_url = settings.DEEPSEEK_BASE_URL
        self._deepseek_model = settings.DEEPSEEK_MODEL

        self._xfyun_api_password = settings.XFYUN_API_PASSWORD
        self._xfyun_base_url = settings.XFYUN_BASE_URL
        self._xfyun_model = settings.XFYUN_MODEL

    # ------------------------------------------------------------------
    # 公开接口
    # ------------------------------------------------------------------

    async def chat_stream(
        self,
        messages: List[Dict[str, str]],
        temperature: float = 0.7,
        max_tokens: int = 4096,
    ) -> AsyncGenerator[str, None]:
        """
        流式聊天调用，逐 chunk 输出文本。
        DeepSeek 优先，失败自动降级讯飞。
        """
        try:
            async for chunk in self._stream_deepseek(messages, temperature, max_tokens):
                yield chunk
        except Exception as e:
            # 降级策略：DeepSeek失败后自动切换讯飞星火，对调用方完全透明
            logger.warning("DeepSeek 流式调用失败，降级到讯飞: %s", e)
            try:
                async for chunk in self._stream_xfyun(messages, temperature, max_tokens):
                    yield chunk
            except Exception as e2:
                logger.error("讯飞流式调用也失败: %s", e2)
                raise RuntimeError(f"所有 LLM 通道均失败: DeepSeek={e}, 讯飞={e2}") from e2

    async def chat(
        self,
        messages: List[Dict[str, str]],
        temperature: float = 0.7,
        max_tokens: int = 4096,
    ) -> str:
        """
        非流式聊天调用，收集所有 chunk 后返回完整文本。
        """
        chunks: List[str] = []
        async for chunk in self.chat_stream(messages, temperature, max_tokens):
            chunks.append(chunk)
        return "".join(chunks)

    # ------------------------------------------------------------------
    # 内部：DeepSeek 流式
    # ------------------------------------------------------------------

    async def _stream_deepseek(
        self,
        messages: List[Dict[str, str]],
        temperature: float,
        max_tokens: int,
    ) -> AsyncGenerator[str, None]:
        """DeepSeek SSE流式解析：逐行解析data:前缀的JSON，提取delta.content"""
        headers = {
            "Authorization": f"Bearer {self._deepseek_api_key}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": self._deepseek_model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
            "stream": True,
        }
        url = f"{self._deepseek_base_url}/chat/completions"

        async with httpx.AsyncClient(timeout=120.0) as client:
            async with client.stream("POST", url, headers=headers, json=payload) as resp:
                resp.raise_for_status()
                async for line in resp.aiter_lines():
                    if not line.startswith("data: "):
                        continue
                    data_str = line[len("data: "):]
                    if data_str.strip() == "[DONE]":
                        break
                    try:
                        data = json.loads(data_str)
                        delta = data["choices"][0].get("delta", {})
                        content = delta.get("content")
                        if content:
                            yield content
                    except (json.JSONDecodeError, KeyError, IndexError):
                        continue

    # ------------------------------------------------------------------
    # 内部：讯飞星火流式
    # ------------------------------------------------------------------

    async def _stream_xfyun(
        self,
        messages: List[Dict[str, str]],
        temperature: float,
        max_tokens: int,
    ) -> AsyncGenerator[str, None]:
        headers = {
            "Authorization": f"Bearer {self._xfyun_api_password}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": self._xfyun_model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
            "stream": True,
        }
        url = f"{self._xfyun_base_url}/chat/completions"

        async with httpx.AsyncClient(timeout=120.0) as client:
            async with client.stream("POST", url, headers=headers, json=payload) as resp:
                resp.raise_for_status()
                async for line in resp.aiter_lines():
                    if not line.startswith("data: "):
                        continue
                    data_str = line[len("data: "):]
                    if data_str.strip() == "[DONE]":
                        break
                    try:
                        data = json.loads(data_str)
                        delta = data["choices"][0].get("delta", {})
                        content = delta.get("content")
                        if content:
                            yield content
                    except (json.JSONDecodeError, KeyError, IndexError):
                        continue


# 全局单例
llm_client = LLMClient()
