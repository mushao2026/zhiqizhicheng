"""
匹配推荐Agent - 基于图谱的岗位-能力匹配分析
生成能力差距报告和个性化推荐建议。
"""
import json
import logging
from typing import AsyncGenerator

from app.agents.base import BaseAgent
from app.agents.context import SharedContext, AgentEvent
from app.services.llm_client import llm_client
from app.services.knowledge_graph import KnowledgeGraph, ml_knowledge_graph

logger = logging.getLogger(__name__)

# 模块级单例知识图谱
_kg: KnowledgeGraph = ml_knowledge_graph()


class MatchAgent(BaseAgent):
    """匹配推荐Agent —— 基于图谱的多维度匹配算法，生成差距分析和个性化提升建议"""
    def __init__(self):
        super().__init__(
            name="match_agent",
            description="匹配推荐Agent - 基于图谱的岗位-能力匹配分析",
        )

    @property
    def system_prompt(self) -> str:
        return """你是一位职业规划顾问和人才评估专家，擅长基于知识图谱进行岗位-能力匹配分析。

你的任务是根据提供的图谱数据和求职者信息，生成一份 **岗位-能力匹配分析报告**。

## 输出格式要求

输出 **严格合法的 JSON**，不要添加任何额外说明文字或 Markdown 代码块标记。

JSON 结构如下：
{
  "overall_match_score": 72,
  "dimension_scores": {
    "skill_match": 68,
    "experience_match": 75,
    "education_match": 80,
    "location_match": 70
  },
  "gap_analysis": {
    "missing_skills": [
      {"skill": "Kubernetes", "importance": 0.45, "learning_time": "2个月"},
      {"skill": "微服务架构", "importance": 0.40, "learning_time": "3个月"}
    ],
    "improve_skills": [
      {"skill": "MySQL", "current_level": "初级", "target_level": "中级", "gap": 0.3}
    ],
    "strength_skills": [
      {"skill": "Java", "level": "高级", "advantage": "超过85%的求职者"}
    ]
  },
  "recommendations": [
    {
      "type": "learning_path",
      "title": "云原生技术提升路径",
      "steps": ["Docker基础", "Kubernetes入门", "微服务设计模式"],
      "estimated_time": "3个月"
    }
  ],
  "recommended_jobs": [
    {"title": "Java高级开发", "match_score": 85, "company_type": "互联网大厂"},
    {"title": "后端架构师", "match_score": 65, "company_type": "中型企业"}
  ]
}

## 匹配要求

- **基于图谱数据进行匹配**，确保分析有数据支撑
- 匹配维度：技能匹配度、经验匹配度、学历匹配度、地域匹配度
- 差距分析：缺失技能、需要提升的技能、优势技能
- 推荐策略：学习路径推荐、技能提升建议、岗位推荐列表
- 匹配度分数范围：0-100"""

    @staticmethod
    def _find_target_node(task: str) -> str | None:
        """
        从任务描述中提取与知识图谱匹配的知识点 ID。
        匹配节点 name 或 id；返回首个命中的 node_id，否则 None。
        """
        task_lower = task.lower()
        for nid, info in _kg.nodes.items():
            if nid.lower() in task_lower or info["name"] in task:
                return nid
        return None

    async def execute(
        self, task: str, context: SharedContext
    ) -> AsyncGenerator[AgentEvent, None]:
        # ---------- 思考阶段 ----------
        yield AgentEvent(
            event_type="agent_thinking",
            agent_name=self.name,
            message="正在进行岗位-能力匹配分析...",
        )

        # ---------- 知识图谱辅助 ----------
        kg_context = ""
        target_node = self._find_target_node(task)
        if target_node:
            order_ids = _kg.get_learning_order(target_node)
            order_info = [_kg.nodes[nid] for nid in order_ids]
            order_lines = [
                f"  {i+1}. [{o['id']}] {o['name']}（难度{'*' * o['difficulty']}，{o['category']}）"
                for i, o in enumerate(order_info)
            ]
            kg_context = (
                "\n\n## 知识图谱技能依赖关系\n"
                "以下是根据知识图谱依赖关系推荐的技能提升顺序，请参考并融入匹配分析：\n"
                + "\n".join(order_lines)
            )

        # ---------- 构建消息 ----------
        messages = self._build_messages(task, context)
        # 将知识图谱上下文注入到 system prompt 末尾
        if kg_context and messages:
            messages[0] = {
                "role": messages[0]["role"],
                "content": messages[0]["content"] + kg_context,
            }

        # ---------- 注入图谱数据 ----------
        graph_data = context.get_result("graph_build_agent")
        if graph_data:
            messages.insert(1, {
                "role": "system",
                "content": f"【岗位-能力图谱】\n以下是当前构建的图谱数据：\n{str(graph_data.get('content', ''))[:3000]}",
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

        # ---------- 存储结果 ----------
        result = {
            "type": "match_analysis",
            "content": parsed_data if parsed_data else full_content,
        }
        if target_node:
            result["knowledge_graph_order"] = _kg.get_learning_order(target_node)
        context.set_result(self.name, result)

        # ---------- 完成事件 ----------
        match_score = parsed_data.get("overall_match_score", 0) if parsed_data else 0
        yield AgentEvent(
            event_type="agent_complete",
            agent_name=self.name,
            message=f"匹配分析完成，综合匹配度：{match_score}分",
            data={"match_score": match_score, "parsed": parsed_data is not None},
        )

    @staticmethod
    def _try_parse_json(content: str):
        """尝试从 LLM 输出中提取并解析 JSON"""
        for candidate in [content.strip()]:
            try:
                return json.loads(candidate)
            except json.JSONDecodeError:
                pass

        for marker in ["```json", "```"]:
            if marker in content:
                try:
                    json_str = content.split(marker, 1)[1].split("```", 1)[0].strip()
                    return json.loads(json_str)
                except (json.JSONDecodeError, IndexError):
                    pass

        try:
            start = content.index("{")
            end = content.rindex("}") + 1
            return json.loads(content[start:end])
        except (ValueError, json.JSONDecodeError):
            pass

        logger.warning("匹配推荐Agent输出无法解析为JSON，返回原始文本")
        return None


# 模块级导出
match_agent = MatchAgent()
path_agent = match_agent  # 兼容旧引用
