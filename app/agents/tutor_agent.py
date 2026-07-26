"""
报告生成Agent - 汇总分析结果生成结构化报告
含RAG知识检索增强，引用行业报告和学术文献。
"""
from typing import AsyncGenerator

from app.agents.base import BaseAgent
from app.agents.context import SharedContext, AgentEvent
from app.services.llm_client import llm_client
from app.services.rag_service import rag_service


class ReportAgent(BaseAgent):
    """报告生成Agent —— 汇总所有分析结果，生成结构化的多源数据驱动分析报告，含RAG增强"""
    def __init__(self):
        super().__init__(
            name="report_agent",
            description="报告生成Agent - 汇总分析结果生成结构化报告",
        )

    @property
    def system_prompt(self) -> str:
        return """你是一位资深的行业研究分析师和报告撰写专家，擅长将复杂的分析结果整合为专业、易读的研究报告。

你的任务是汇总所有分析结果，生成一份 **多源异构数据驱动的岗位与能力图谱分析报告**。

## 报告结构

1. **执行摘要**（200字以内的核心发现）
2. **数据来源说明**（数据源类型、数据量、采集时间）
3. **岗位分析**（核心职责、技能要求、薪资分析）
4. **能力图谱**（关键能力要素、技能依赖关系、图谱统计）
5. **演化趋势**（技能热度变化、新兴技能识别、趋势预测）
6. **匹配建议**（能力差距分析、学习路径推荐）
7. **结论与建议**（核心发现总结、行动建议）

## 写作风格

- 专业、客观、数据驱动
- 注重可视化建议（图表类型、展示方式）
- 使用Markdown格式，层次清晰
- 关键数据加粗，统计数据用表格呈现
- 引用行业报告和学术文献增强可信度"""

    async def execute(
        self, task: str, context: SharedContext
    ) -> AsyncGenerator[AgentEvent, None]:
        # ---------- RAG 检索相关知识 ----------
        yield AgentEvent(
            event_type="agent_thinking",
            agent_name=self.name,
            message="正在检索行业报告和学术文献...",
        )
        knowledge_chunks = await rag_service.search(task, top_k=3)

        # ---------- 构建消息 ----------
        messages = self._build_messages(task, context)

        # 将检索到的知识注入消息作为参考上下文
        if knowledge_chunks:
            rag_context_parts = []
            for i, chunk in enumerate(knowledge_chunks, 1):
                source = chunk["metadata"].get("source", "未知来源")
                rag_context_parts.append(
                    f"[参考{i}] (来源: {source}, 相关度: {chunk['score']})\n{chunk['content']}"
                )
            rag_context = "\n\n".join(rag_context_parts)
            messages.insert(
                1,
                {
                    "role": "system",
                    "content": f"【知识库参考内容】\n以下是与当前分析相关的行业报告和学术文献，请优先参考这些信息：\n\n{rag_context}",
                },
            )

        # ---------- 注入前序分析结果摘要 ----------
        all_results = []
        for agent_name in ["data_collector_agent", "job_analysis_agent", "skill_extract_agent",
                          "graph_build_agent", "evolution_agent", "match_agent"]:
            result = context.get_result(agent_name)
            if result:
                result_type = result.get("type", agent_name)
                content = str(result.get("content", ""))[:1000]
                all_results.append(f"【{result_type}】\n{content}")

        if all_results:
            messages.insert(1, {
                "role": "system",
                "content": f"【前序分析结果汇总】\n以下是各Agent的分析结果，请汇总为完整报告：\n\n" + "\n\n---\n\n".join(all_results),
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

        # ---------- 存储结果 ----------
        result = {
            "type": "analysis_report",
            "content": full_content,
            "format": "markdown",
        }
        context.set_result(self.name, result)

        # ---------- 完成事件 ----------
        yield AgentEvent(
            event_type="agent_complete",
            agent_name=self.name,
            message="分析报告生成完成",
            data={"length": len(full_content)},
        )


# 模块级导出
report_agent = ReportAgent()
tutor_agent = report_agent  # 兼容旧引用
