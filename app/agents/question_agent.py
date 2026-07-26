"""
图谱构建Agent - 构建岗位-能力关联知识图谱
基于岗位分析和能力抽取结果，构建DAG结构的岗位-能力图谱。
"""
import json
import logging
from typing import AsyncGenerator

from app.agents.base import BaseAgent
from app.agents.context import SharedContext, AgentEvent
from app.services.llm_client import llm_client
from app.services.quality_service import quality_service

logger = logging.getLogger(__name__)


class GraphBuildAgent(BaseAgent):
    """图谱构建Agent —— 基于分析结果构建岗位-能力关联知识图谱"""
    def __init__(self):
        super().__init__(
            name="graph_build_agent",
            description="图谱构建Agent - 构建岗位-能力关联知识图谱",
        )

    @property
    def system_prompt(self) -> str:
        return """你是一位知识图谱构建专家和本体论工程师，擅长将岗位分析和能力抽取结果转化为结构化的知识图谱。

你的任务是根据提供的岗位分析和能力数据，构建一份 **岗位-能力关联知识图谱**。

## 输出格式要求

必须输出 **严格合法的 JSON**，不要添加任何额外说明文字或 Markdown 代码块标记。

JSON 结构如下：
{
  "nodes": [
    {
      "id": "job_001",
      "label": "Java后端工程师",
      "type": "job",
      "importance": 1.0
    },
    {
      "id": "skill_001",
      "label": "Java",
      "type": "skill",
      "category": "编程语言",
      "importance": 0.95,
      "frequency": 95
    }
  ],
  "edges": [
    {
      "source": "job_001",
      "target": "skill_001",
      "relation": "requires",
      "weight": 0.95,
      "level": "精通"
    },
    {
      "source": "skill_001",
      "target": "skill_002",
      "relation": "prerequisite",
      "weight": 0.9
    }
  ],
  "stats": {
    "node_count": 45,
    "edge_count": 78,
    "avg_degree": 3.5,
    "communities": 5
  }
}

## 构建要求

- **基于前序分析结果构建**，确保图谱有数据支撑
- 节点类型：job（岗位）、skill（技能）、industry（行业）、company（企业）、certification（认证）
- 边类型：requires（要求）、belongs_to（属于）、prerequisite（前置）、related（关联）、evolves_to（演进）
- 节点属性：名称、类别、重要度(importance 0-1)、出现频率(frequency 0-100)
- 边属性：关系类型、权重(weight 0-1)、方向、技能等级要求
- 图谱应为DAG（有向无环图），标注社区结构"""

    async def execute(
        self, task: str, context: SharedContext
    ) -> AsyncGenerator[AgentEvent, None]:
        # ---------- 思考阶段 ----------
        yield AgentEvent(
            event_type="agent_thinking",
            agent_name=self.name,
            message="正在构建岗位-能力关联图谱...",
        )

        # ---------- 构建消息 ----------
        messages = self._build_messages(task, context)

        # ---------- 注入前序分析结果 ----------
        job_analysis = context.get_result("job_analysis_agent")
        skill_extraction = context.get_result("skill_extract_agent")
        if job_analysis or skill_extraction:
            context_parts = []
            if job_analysis:
                context_parts.append(f"【岗位分析结果】\n{str(job_analysis.get('content', ''))[:2000]}")
            if skill_extraction:
                context_parts.append(f"【能力抽取结果】\n{str(skill_extraction.get('content', ''))[:2000]}")
            messages.insert(1, {
                "role": "system",
                "content": "\n\n".join(context_parts),
            })

        # ---------- 流式生成，收集完整内容 ----------
        full_content = ""
        async for chunk in llm_client.chat_stream(messages):
            full_content += chunk
            yield AgentEvent(
                event_type="agent_chunk",
                agent_name=self.name,
                data={"chunk": chunk},
            )

        # ---------- 尝试解析 JSON ----------
        parsed_data = self._try_parse_json(full_content)

        # ---------- 质量评估 ----------
        eval_content = parsed_data if parsed_data else full_content
        quality_result = await quality_service.evaluate_resource(
            "questions", eval_content, context.topic
        )

        # ---------- 存储结果 ----------
        result = {
            "type": "competency_graph",
            "content": parsed_data if parsed_data else full_content,
            "quality": quality_result,
        }
        context.set_result(self.name, result)

        # ---------- 完成事件 ----------
        node_count = len(parsed_data.get("nodes", [])) if parsed_data else 0
        edge_count = len(parsed_data.get("edges", [])) if parsed_data else 0
        yield AgentEvent(
            event_type="agent_complete",
            agent_name=self.name,
            message=f"图谱构建完成：{node_count}个节点，{edge_count}条边",
            data={"node_count": node_count, "edge_count": edge_count, "parsed": parsed_data is not None},
        )

    @staticmethod
    def _try_parse_json(content: str):
        """尝试从 LLM 输出中提取并解析 JSON"""
        # 先尝试直接解析
        for candidate in [content.strip()]:
            try:
                return json.loads(candidate)
            except json.JSONDecodeError:
                pass

        # 尝试提取 ```json ... ``` 代码块
        for marker in ["```json", "```"]:
            if marker in content:
                try:
                    json_str = content.split(marker, 1)[1].split("```", 1)[0].strip()
                    return json.loads(json_str)
                except (json.JSONDecodeError, IndexError):
                    pass

        # 尝试查找第一个 { 到最后一个 }
        try:
            start = content.index("{")
            end = content.rindex("}") + 1
            return json.loads(content[start:end])
        except (ValueError, json.JSONDecodeError):
            pass

        logger.warning("图谱构建Agent输出无法解析为JSON，返回原始文本")
        return None


# 模块级导出
graph_build_agent = GraphBuildAgent()
question_agent = graph_build_agent  # 兼容旧引用
