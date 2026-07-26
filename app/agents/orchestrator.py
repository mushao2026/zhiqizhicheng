import asyncio
from typing import AsyncGenerator, Dict, List, Optional
from app.agents.base import BaseAgent
from app.agents.context import SharedContext, AgentEvent


class Orchestrator:
    """多Agent编排器 —— 支持单Agent执行、并行并发、串行流水线三种协作模式"""

    def __init__(self):
        self._agents: Dict[str, BaseAgent] = {}

    def register(self, agent: BaseAgent):
        self._agents[agent.name] = agent

    def get_agent(self, name: str) -> Optional[BaseAgent]:
        return self._agents.get(name)

    def list_agents(self) -> List[Dict[str, str]]:
        return [
            {"name": a.name, "description": a.description}
            for a in self._agents.values()
        ]

    async def run_single(
        self, agent_name: str, task: str, context: SharedContext
    ) -> AsyncGenerator[AgentEvent, None]:
        agent = self._agents.get(agent_name)
        if not agent:
            yield AgentEvent(
                event_type="agent_error",
                agent_name=agent_name,
                message=f"Agent '{agent_name}' not found",
            )
            return

        yield AgentEvent(
            event_type="agent_start",
            agent_name=agent_name,
            message=f"{agent.description} 开始工作...",
        )

        async for event in agent.execute(task, context):
            yield event

    async def run_parallel(
        self, tasks: List[Dict[str, str]], context: SharedContext
    ) -> AsyncGenerator[AgentEvent, None]:
        """并行编排：多个Agent并发执行，通过队列汇聚事件流，保持实时推送"""
        yield AgentEvent(
            event_type="orchestrator_plan",
            agent_name="orchestrator",
            message=f"计划并行执行 {len(tasks)} 个Agent任务",
            data={"task_count": len(tasks), "agents": [t["agent"] for t in tasks]},
        )

        # 异步队列：每个Agent协程完成后发送None作为哨兵，主协程计数收集
        queue: asyncio.Queue = asyncio.Queue()

        async def run_and_enqueue(agent_name: str, task_desc: str):
            async for event in self.run_single(agent_name, task_desc, context):
                await queue.put(event)
            await queue.put(None)

        workers = [
            asyncio.create_task(run_and_enqueue(t["agent"], t["task"]))
            for t in tasks
        ]

        done_count = 0
        while done_count < len(tasks):
            event = await queue.get()
            if event is None:
                done_count += 1
            else:
                yield event

        await asyncio.gather(*workers)

    async def run_sequential(
        self, steps: List[Dict[str, str]], context: SharedContext
    ) -> AsyncGenerator[AgentEvent, None]:
        """串行流水线：按顺序依次执行，前序Agent结果通过SharedContext传递给后续Agent"""
        for step in steps:
            async for event in self.run_single(step["agent"], step["task"], context):
                yield event


orchestrator = Orchestrator()
