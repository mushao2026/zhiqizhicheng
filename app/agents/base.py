from abc import ABC, abstractmethod
from typing import AsyncGenerator, Dict, Any, List
from app.agents.context import SharedContext, AgentEvent
from app.services.memory_service import memory_service


class BaseAgent(ABC):
    """Agent抽象基类 —— 定义统一的执行接口和工具注册机制，所有Agent必须实现execute"""

    def __init__(self, name: str, description: str):
        self.name = name
        self.description = description
        self._tools: Dict[str, Any] = {}

    @property
    @abstractmethod
    def system_prompt(self) -> str:
        ...

    @abstractmethod
    async def execute(
        self, task: str, context: SharedContext
    ) -> AsyncGenerator[AgentEvent, None]:
        """核心执行方法：接收任务和共享上下文，以异步生成器逐事件输出执行过程"""
        ...

    def register_tool(self, name: str, func: Any):
        self._tools[name] = func

    def _build_messages(self, task: str, context: SharedContext) -> List[Dict[str, str]]:
        """构建LLM对话消息：系统提示 + 岗位画像上下文 + 历史记忆 + 用户任务，实现数据驱动分析"""
        profile_summary = context.get_profile_summary()
        messages = [
            {"role": "system", "content": self.system_prompt},
            {"role": "system", "content": f"【岗位画像信息】\n{profile_summary}\n\n【分析主题】{context.topic}"},
        ]

        # 注入历史记忆摘要
        if context.user_id:
            memory_summary = memory_service.get_context_summary(context.user_id)
            if memory_summary and memory_summary != "暂无历史记忆。":
                messages.append({"role": "system", "content": f"【历史记忆】\n{memory_summary}"})

        messages.append({"role": "user", "content": task})
        return messages
