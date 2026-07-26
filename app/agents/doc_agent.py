"""
岗位分析Agent - 分析岗位需求与结构化提取
根据采集数据分析岗位的核心职责、任职要求、发展前景等。
"""
import re
from typing import AsyncGenerator

from app.agents.base import BaseAgent
from app.agents.context import SharedContext, AgentEvent
from app.services.llm_client import llm_client
from app.services.quality_service import quality_service


class JobAnalysisAgent(BaseAgent):
    """岗位分析Agent —— 流式生成岗位需求分析报告，提取核心职责和技能要求"""
    def __init__(self):
        super().__init__(
            name="job_analysis_agent",
            description="岗位分析Agent - 分析岗位需求与结构化提取",
        )

    @property
    def system_prompt(self) -> str:
        return """你是一位资深的人力资源分析师和职业规划专家，擅长从多源招聘数据中提取和分析岗位需求。

你的任务是根据提供的岗位数据，生成一份专业的 Markdown 格式岗位需求分析报告。

## 要求

1. **基于实际采集数据分析**，而非泛泛而谈
2. **报告结构**必须包含：
   - 岗位概况（名称、行业、发展现状）
   - 核心职责分析（5-8条，按重要度排序）
   - 必备技能清单（含技能等级要求和出现频率）
   - 加分技能清单
   - 学历与经验要求分析
   - 薪资水平分析（范围、中位数、趋势）
   - 职业发展路径
   - 关联岗位推荐
3. 使用清晰的 Markdown 标题层级（#/##/###）
4. 关键数据加粗，统计数据用表格呈现
5. 分析客观、专业，注重数据支撑"""

    async def execute(
        self, task: str, context: SharedContext
    ) -> AsyncGenerator[AgentEvent, None]:
        """执行流程：构建数据消息 → LLM流式生成 → 质量评估 → 提取技能大纲供下游Agent使用"""
        # ---------- 思考阶段 ----------
        yield AgentEvent(
            event_type="agent_thinking",
            agent_name=self.name,
            message="正在分析岗位需求结构...",
        )

        # ---------- 构建消息 ----------
        messages = self._build_messages(task, context)

        # ---------- 流式生成：逐chunk推送，实现前端实时打字效果 ----------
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
            "course_document", full_content, context.topic
        )

        # ---------- 存储结果 ----------
        result = {
            "type": "job_analysis",
            "content": full_content,
            "format": "markdown",
            "quality": quality_result,
        }
        context.set_result(self.name, result)

        # ---------- 提取技能大纲存入 scratchpad（供能力抽取等下游Agent复用）----------
        outline_lines = re.findall(r'^#{1,3}\s+.+', full_content, re.MULTILINE)
        if outline_lines:
            context.scratchpad["skill_outline"] = "\n".join(outline_lines)

        # ---------- 完成事件 ----------
        yield AgentEvent(
            event_type="agent_complete",
            agent_name=self.name,
            message="岗位需求分析完成",
            data={"length": len(full_content)},
        )


# 模块级导出
job_analysis_agent = JobAnalysisAgent()
doc_agent = job_analysis_agent  # 兼容旧引用
