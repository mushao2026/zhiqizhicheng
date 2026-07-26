from dataclasses import dataclass, field
from typing import Dict, Any, Optional, List
from datetime import datetime


@dataclass
class AgentEvent:
    """Agent事件 —— 统一的事件信封，所有Agent间通信和SSE推送均使用此格式"""
    event_type: str
    agent_name: str
    data: Any = None
    message: str = ""
    timestamp: str = ""

    def __post_init__(self):
        if not self.timestamp:
            self.timestamp = datetime.now().isoformat()

    def to_dict(self) -> dict:
        return {
            "event": self.event_type,
            "agent": self.agent_name,
            "data": self.data,
            "message": self.message,
            "timestamp": self.timestamp,
        }


@dataclass
class SharedContext:
    """多Agent共享上下文 —— 跨Agent传递岗位画像、采集数据、分析结果和执行日志的核心数据容器"""
    user_id: str
    topic: str                                          # 分析主题（如"Java后端工程师"）
    job_profile: Optional[Dict[str, Any]] = None        # 岗位画像原始数据
    industry: str = "IT/互联网"                          # 行业领域
    data_sources: List[str] = field(default_factory=list)  # 数据来源列表

    results: Dict[str, Any] = field(default_factory=dict)         # 各Agent产出的最终结果
    execution_log: List[Dict[str, Any]] = field(default_factory=list)  # 执行日志，用于审计和调试
    scratchpad: Dict[str, Any] = field(default_factory=dict)      # Agent间共享的临时工作区

    def set_result(self, agent_name: str, result: Any):
        self.results[agent_name] = result
        self.execution_log.append({
            "agent": agent_name,
            "action": "complete",
            "timestamp": datetime.now().isoformat(),
            "result_keys": list(result.keys()) if isinstance(result, dict) else None,
        })

    def get_result(self, agent_name: str) -> Optional[Any]:
        return self.results.get(agent_name)

    def get_profile_summary(self) -> str:
        """将岗位画像转为LLM可读的文本摘要，注入system prompt实现数据驱动分析"""
        if not self.job_profile:
            return "暂无岗位画像数据，请根据通用行业标准进行分析。"

        parts = []
        p = self.job_profile
        if p.get("job_title"):
            parts.append(f"岗位名称: {p['job_title']}")
        if p.get("industry"):
            parts.append(f"行业: {p['industry']}")
        if p.get("required_skills"):
            skills = p["required_skills"]
            if isinstance(skills, list):
                parts.append(f"必备技能: {', '.join(skills)}")
        if p.get("experience_level"):
            parts.append(f"经验要求: {p['experience_level']}")
        if p.get("education"):
            parts.append(f"学历要求: {p['education']}")
        if p.get("salary_range"):
            parts.append(f"薪资范围: {p['salary_range']}")
        if self.data_sources:
            parts.append(f"数据来源: {', '.join(self.data_sources)}")

        dims = p.get("profile_data", {})
        if dims:
            if dims.get("core_responsibilities"):
                parts.append(f"核心职责: {', '.join(dims['core_responsibilities'][:5])}")
            if dims.get("preferred_skills"):
                parts.append(f"加分技能: {', '.join(dims['preferred_skills'])}")
            if dims.get("career_path"):
                parts.append(f"职业路径: {' → '.join(dims['career_path'])}")

        return "\n".join(parts) if parts else "暂无岗位画像数据。"
