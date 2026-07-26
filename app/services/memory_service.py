"""
Agent记忆服务 —— 跨会话持久化分析记忆，让Agent具备长期记忆能力
"""

from datetime import datetime
from typing import Dict, List, Optional
from collections import defaultdict


class MemoryService:
    """Agent记忆服务 —— 跨会话持久化分析记忆，让Agent具备长期记忆能力"""

    def __init__(self):
        self.memories: Dict[str, List[Dict]] = defaultdict(list)  # user_id -> memory list

    def add_memory(
        self,
        user_id: str,
        memory_type: str,
        content: str,
        metadata: Optional[dict] = None,
    ):
        """添加一条记忆。memory_type: 'analysis'|'query'|'finding'|'insight'"""
        memory = {
            "type": memory_type,
            "content": content,
            "metadata": metadata or {},
            "timestamp": datetime.now().isoformat(),
        }
        self.memories[user_id].append(memory)

        # 每个用户最多保留200条记忆，超出时移除最早的
        if len(self.memories[user_id]) > 200:
            self.memories[user_id] = self.memories[user_id][-200:]

    def get_memories(
        self,
        user_id: str,
        memory_type: Optional[str] = None,
        limit: int = 10,
    ) -> List[Dict]:
        """获取用户记忆，可按类型过滤"""
        user_memories = self.memories.get(user_id, [])
        if memory_type:
            user_memories = [m for m in user_memories if m["type"] == memory_type]
        return user_memories[-limit:]

    def get_context_summary(self, user_id: str) -> str:
        """生成记忆摘要，注入Agent的system prompt"""
        user_memories = self.memories.get(user_id, [])
        if not user_memories:
            return "暂无历史记忆。"

        # 按类型分组
        grouped: Dict[str, List[Dict]] = defaultdict(list)
        for m in user_memories:
            grouped[m["type"]].append(m)

        parts: List[str] = []

        # 分析记忆
        if "analysis" in grouped:
            recent_analysis = grouped["analysis"][-5:]
            analysis_texts = [m["content"][:80] for m in recent_analysis]
            parts.append(f"近期分析记录：{'；'.join(analysis_texts)}")

        # 发现记忆
        if "finding" in grouped:
            count = len(grouped["finding"])
            recent = grouped["finding"][-3:]
            finding_texts = [m["content"][:50] for m in recent]
            parts.append(f"累计发现{count}条洞察，近期发现：{'；'.join(finding_texts)}")

        # 洞察记忆
        if "insight" in grouped:
            recent_insight = grouped["insight"][-5:]
            insight_texts = [m["content"][:50] for m in recent_insight]
            parts.append(f"分析洞察：{'；'.join(insight_texts)}")

        # 查询记忆
        if "query" in grouped:
            recent_q = grouped["query"][-3:]
            q_texts = [m["content"][:60] for m in recent_q]
            parts.append(f"近期查询：{'；'.join(q_texts)}")

        if not parts:
            return "暂无有效记忆。"

        return "\n".join(parts)

    def search_memories(self, user_id: str, query: str) -> List[Dict]:
        """基于关键词搜索相关记忆"""
        user_memories = self.memories.get(user_id, [])
        query_lower = query.lower()
        results = []
        for m in user_memories:
            if query_lower in m["content"].lower():
                results.append(m)
        return results


# 全局单例
memory_service = MemoryService()
