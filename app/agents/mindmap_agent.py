"""
能力抽取Agent - 从多源数据中抽取能力/技能要素
输出标准化、分类和层级划分的能力要素。
"""
from typing import AsyncGenerator

from app.agents.base import BaseAgent
from app.agents.context import SharedContext, AgentEvent
from app.services.llm_client import llm_client


class SkillExtractAgent(BaseAgent):
    """能力抽取Agent —— 从多源数据中抽取能力要素，进行标准化分类和层级划分"""
    def __init__(self):
        super().__init__(
            name="skill_extract_agent",
            description="能力抽取Agent - 从多源数据中抽取能力/技能要素",
        )

    @property
    def system_prompt(self) -> str:
        return """你是一位能力素质模型专家和人力资源研究员，擅长从招聘数据中抽取和标准化能力要素。

你的任务是根据提供的岗位数据，抽取并标准化所有能力/技能要素。

## 输出格式要求

1. 以一级标题 `#` 开头，作为根节点（岗位名称 + "能力图谱"）
2. 使用 `##` 作为二级节点（能力大类：技术技能、软技能、工具技能、领域知识、认证资质）
3. 使用 `###` 或无序列表 `-` 作为子节点（具体能力项）
4. 层级最多 4 层，保持结构清晰
5. 每个节点标注：能力名称、重要度（高/中/低）、出现频率
6. 节点之间体现依赖关系（前置、包含、并列）

## 内容要求

- **基于实际采集数据抽取**，确保能力项有数据支撑
- 使用统一的能力分类体系，支持同义词合并
- 标注每个能力项的层级划分：基础级→中级→高级→专家级
- 体现能力之间的前置依赖关系
- 对于新兴技能和消退技能进行标注

## 示例格式

```markdown
# Java后端工程师能力图谱

## 技术技能

### 编程语言
- **Java**（重要度:高，频率:95%，级别:精通）
- **Python**（重要度:中，频率:35%，级别:了解）
- **SQL**（重要度:高，频率:80%，级别:熟练）

### 框架与中间件
- **Spring Boot**（重要度:高，频率:88%，级别:熟练）
- **MyBatis**（重要度:中，频率:65%，级别:熟练）

## 软技能
- **沟通能力**（重要度:中，频率:70%）
- **团队协作**（重要度:中，频率:65%）
```"""

    async def execute(
        self, task: str, context: SharedContext
    ) -> AsyncGenerator[AgentEvent, None]:
        # ---------- 思考阶段 ----------
        yield AgentEvent(
            event_type="agent_thinking",
            agent_name=self.name,
            message="正在抽取能力要素...",
        )

        # ---------- 构建消息 ----------
        messages = self._build_messages(task, context)

        # ---------- 跨模态一致性：引用岗位分析大纲 ----------
        skill_outline = context.scratchpad.get("skill_outline")
        if skill_outline:
            messages.insert(1, {
                "role": "system",
                "content": f"参考以下岗位分析结构，确保你的能力抽取覆盖相同的技能类别和维度：\n{skill_outline}",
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

        # ---------- 存储结果 ----------
        result = {
            "type": "skill_extraction",
            "content": full_content,
            "format": "markdown",
        }
        context.set_result(self.name, result)

        # ---------- 完成事件 ----------
        yield AgentEvent(
            event_type="agent_complete",
            agent_name=self.name,
            message="能力要素抽取完成",
            data={"length": len(full_content)},
        )


# 模块级导出
skill_extract_agent = SkillExtractAgent()
mindmap_agent = skill_extract_agent  # 兼容旧引用
