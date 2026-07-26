"""
演化分析Agent - 分析岗位-能力图谱的动态演化趋势
基于时序分析追踪技能热度、岗位需求、薪资水平的变化趋势。
"""
from typing import AsyncGenerator

from app.agents.base import BaseAgent
from app.agents.context import SharedContext, AgentEvent
from app.services.llm_client import llm_client
from app.services.quality_service import quality_service


class EvolutionAgent(BaseAgent):
    """演化分析Agent —— 基于图谱快照对比和时序分析，追踪岗位需求和能力要求的演化趋势"""
    def __init__(self):
        super().__init__(
            name="evolution_agent",
            description="演化分析Agent - 分析岗位-能力图谱的动态演化趋势",
        )

    @property
    def system_prompt(self) -> str:
        return """你是一位就业市场研究分析师和数据科学家，擅长通过时序分析技术追踪岗位需求和能力要求的动态演化趋势。

你的任务是根据提供的图谱数据和历史趋势，生成一份 **动态演化分析报告**。

## 输出要求（Markdown 格式）

1. **分析概述**：分析时间跨度、数据来源、分析方法
2. **技能热度趋势**（核心章节）：
   - 每个关键技能的趋势分类：快速上升、缓慢上升、稳定、缓慢下降、快速下降
   - 趋势数据和变化率
   - 趋势预测和原因分析
3. **岗位需求变化**：
   - 新兴岗位识别（最近出现的高增长岗位）
   - 消退岗位预警（需求持续下降的岗位）
   - 岗位需求量变化趋势
4. **薪资水平走势**：
   - 整体薪资趋势
   - 不同技能等级的薪资变化
   - 高薪技能排行
5. **区域差异分析**（如有数据）
6. **预警与建议**：
   - 新兴技能学习建议
   - 过时技能转型建议
   - 人才供需缺口分析

## 内容要求

- **基于实际数据分析**，注重数据支撑和趋势可视化建议
- 趋势分类使用统一标签，便于前端渲染
- 时间维度清晰（月度/季度/年度）
- 对于不确定的趋势，明确标注置信度"""

    async def execute(
        self, task: str, context: SharedContext
    ) -> AsyncGenerator[AgentEvent, None]:
        # ---------- 思考阶段 ----------
        yield AgentEvent(
            event_type="agent_thinking",
            agent_name=self.name,
            message="正在分析图谱演化趋势...",
        )

        # ---------- 构建消息 ----------
        messages = self._build_messages(task, context)

        # ---------- 注入图谱数据 ----------
        graph_data = context.get_result("graph_build_agent")
        if graph_data:
            messages.insert(1, {
                "role": "system",
                "content": f"【当前图谱数据】\n以下是最新构建的岗位-能力图谱，请基于此分析演化趋势：\n{str(graph_data.get('content', ''))[:3000]}",
            })

        # ---------- 流式生成 ----------
        full_content = ""
        async for chunk in llm_client.chat_stream(messages):
            full_content += chunk
            yield AgentEvent(
                event_type="agent_chunk",
                agent_name=self.name,
                data={"chunk": chunk},
            )

        # ---------- 质量评估 ----------
        quality_result = await quality_service.evaluate_resource(
            "code_cases", full_content, context.topic
        )

        # ---------- 存储结果 ----------
        result = {
            "type": "evolution_analysis",
            "content": full_content,
            "format": "markdown",
            "quality": quality_result,
        }
        context.set_result(self.name, result)

        # ---------- 完成事件 ----------
        yield AgentEvent(
            event_type="agent_complete",
            agent_name=self.name,
            message="演化趋势分析完成",
            data={"length": len(full_content)},
        )


# 模块级导出
evolution_agent = EvolutionAgent()
code_agent = evolution_agent  # 兼容旧引用
