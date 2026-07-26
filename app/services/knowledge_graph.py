"""
岗位-能力知识图谱 - 用有向无环图(DAG)表示岗位与能力之间的关联关系。
支持拓扑排序、路径查询、子图提取等功能。纯 Python 实现，无需外部数据库。
"""
from __future__ import annotations

import json
from collections import deque
from typing import Any, Dict, List, Optional


class KnowledgeGraph:
    """岗位-能力知识图谱 -- 用有向无环图表示岗位与能力之间的多层次关联关系"""

    def __init__(self) -> None:
        self.nodes: Dict[str, Dict[str, Any]] = {}
        # from_id -> [(to_id, relation)]
        self._adj: Dict[str, List[str]] = {}
        # to_id -> [from_id] （反向索引，便于查询前置）
        self._reverse: Dict[str, List[str]] = {}
        self.edges: List[Dict[str, str]] = []

    # ------------------------------------------------------------------
    # 节点 & 边操作
    # ------------------------------------------------------------------
    def add_node(
        self,
        node_id: str,
        name: str,
        description: str = "",
        difficulty: int = 1,
        category: str = "",
    ) -> None:
        """添加岗位或能力节点"""
        self.nodes[node_id] = {
            "id": node_id,
            "name": name,
            "description": description,
            "difficulty": difficulty,
            "category": category,
        }
        self._adj.setdefault(node_id, [])
        self._reverse.setdefault(node_id, [])

    def add_edge(
        self, from_id: str, to_id: str, relation: str = "prerequisite"
    ) -> None:
        """添加关联关系边（requires/prerequisite/related/evolves_to）"""
        if from_id not in self.nodes:
            raise KeyError(f"节点 {from_id} 不存在")
        if to_id not in self.nodes:
            raise KeyError(f"节点 {to_id} 不存在")
        self.edges.append({"from": from_id, "to": to_id, "relation": relation})
        self._adj[from_id].append(to_id)
        self._reverse[to_id].append(from_id)

    # ------------------------------------------------------------------
    # 查询
    # ------------------------------------------------------------------
    def get_prerequisites(self, node_id: str) -> List[str]:
        """获取某个能力项的所有直接前置依赖"""
        return list(self._reverse.get(node_id, []))

    def get_learning_order(self, target_id: str) -> List[str]:
        """
        根据依赖关系生成从基础到目标的技能提升顺序（拓扑排序）。
        只返回能到达 target_id 的子图节点，按拓扑序排列。
        """
        # 1. 反向 BFS 找到所有可达前置节点
        needed: set = set()
        queue: deque = deque([target_id])
        while queue:
            current = queue.popleft()
            if current in needed:
                continue
            needed.add(current)
            for parent in self._reverse.get(current, []):
                if parent not in needed:
                    queue.append(parent)

        # 2. 在子图上做 Kahn 拓扑排序
        in_degree: Dict[str, int] = {n: 0 for n in needed}
        sub_adj: Dict[str, List[str]] = {n: [] for n in needed}
        for n in needed:
            for child in self._adj.get(n, []):
                if child in needed:
                    sub_adj[n].append(child)
                    in_degree[child] += 1

        zero_queue: deque = deque([n for n in needed if in_degree[n] == 0])
        order: List[str] = []
        while zero_queue:
            node = zero_queue.popleft()
            order.append(node)
            for child in sub_adj[node]:
                in_degree[child] -= 1
                if in_degree[child] == 0:
                    zero_queue.append(child)

        return order

    def get_related(self, node_id: str, max_depth: int = 2) -> List[Dict[str, Any]]:
        """
        获取相关的岗位或能力节点（BFS 双向遍历，max_depth 控制跳数）。
        返回 [{id, name, difficulty, category, distance}]，不含自身。
        """
        visited: Dict[str, int] = {}
        queue: deque = deque([(node_id, 0)])
        while queue:
            current, dist = queue.popleft()
            if current in visited:
                continue
            visited[current] = dist
            if dist >= max_depth:
                continue
            for neighbor in self._adj.get(current, []):
                if neighbor not in visited:
                    queue.append((neighbor, dist + 1))
            for parent in self._reverse.get(current, []):
                if parent not in visited:
                    queue.append((parent, dist + 1))

        results: List[Dict[str, Any]] = []
        for nid, dist in visited.items():
            if nid == node_id:
                continue
            node = self.nodes[nid]
            results.append(
                {
                    "id": nid,
                    "name": node["name"],
                    "difficulty": node["difficulty"],
                    "category": node["category"],
                    "distance": dist,
                }
            )
        results.sort(key=lambda x: x["distance"])
        return results

    # ------------------------------------------------------------------
    # 可视化
    # ------------------------------------------------------------------
    def to_mermaid(self) -> str:
        """导出为 Mermaid 格式的图谱可视化代码"""
        lines: List[str] = ["graph TD"]
        # 节点
        for nid, info in self.nodes.items():
            safe_name = info["name"].replace('"', "'")
            lines.append(f'    {nid}["{safe_name}"]')
        # 边
        for edge in self.edges:
            label = edge.get("relation", "")
            if label and label != "prerequisite":
                lines.append(f'    {edge["from"]} -->|{label}| {edge["to"]}')
            else:
                lines.append(f'    {edge["from"]} --> {edge["to"]}')
        return "\n".join(lines)

    def get_stats(self) -> Dict[str, Any]:
        """返回图谱统计信息"""
        categories: Dict[str, int] = {}
        total_difficulty = 0
        for info in self.nodes.values():
            cat = info.get("category", "未分类")
            categories[cat] = categories.get(cat, 0) + 1
            total_difficulty += info.get("difficulty", 1)
        node_count = len(self.nodes)
        return {
            "node_count": node_count,
            "edge_count": len(self.edges),
            "categories": categories,
            "avg_difficulty": round(total_difficulty / node_count, 2) if node_count else 0,
        }

    # ------------------------------------------------------------------
    # 序列化辅助
    # ------------------------------------------------------------------
    def to_dict(self) -> Dict[str, Any]:
        """返回完整图谱的字典表示（可直接 JSON 序列化）"""
        return {"nodes": list(self.nodes.values()), "edges": self.edges}


# ======================================================================
# 工厂函数：预置IT行业岗位-能力知识图谱
# ======================================================================
def ml_knowledge_graph() -> KnowledgeGraph:
    """返回一个预置好的IT行业岗位-能力知识图谱（约 20 个节点 + 依赖关系）"""
    kg = KnowledgeGraph()

    # -- 节点（岗位与能力） ----------------------------------------------------------
    kg.add_node("python_basics",       "Python基础",       "Python 语言基本语法与常用数据结构", 1, "基础技能")
    kg.add_node("java_basics",         "Java基础",         "Java 语言基础与面向对象编程",       1, "基础技能")
    kg.add_node("data_structure",      "数据结构与算法",    "链表、树、图、排序、查找等",       2, "基础技能")
    kg.add_node("database",            "数据库技术",        "SQL、MySQL、Redis等数据库技术",     2, "基础技能")
    kg.add_node("web_framework",       "Web开发框架",       "Spring Boot / Django / Flask",     3, "框架技术")
    kg.add_node("microservice",        "微服务架构",        "服务拆分、注册发现、网关、熔断",    4, "架构技术")
    kg.add_node("container",           "容器化技术",        "Docker / Kubernetes / 云原生",     4, "DevOps")
    kg.add_node("linux_ops",           "Linux运维",         "Linux命令、Shell脚本、系统管理",   2, "运维技能")
    kg.add_node("network",             "计算机网络",        "TCP/IP、HTTP、DNS、网络安全",      2, "基础技能")
    kg.add_node("os",                  "操作系统",          "进程、线程、内存管理、文件系统",    2, "基础技能")
    kg.add_node("frontend_basics",     "前端基础",          "HTML/CSS/JavaScript基础",          1, "基础技能")
    kg.add_node("api_design",          "API设计",           "RESTful API、GraphQL、接口设计",   3, "设计技能")
    kg.add_node("system_design",       "系统设计",          "高并发、高可用、分布式系统设计",    5, "架构技术")
    kg.add_node("machine_learning",    "机器学习基础",      "常见算法原理与应用",               4, "AI技能")
    kg.add_node("devops",              "DevOps实践",        "CI/CD、自动化部署、监控告警",      4, "DevOps")
    kg.add_node("version_control",     "版本控制",          "Git工作流、分支管理、代码审查",    2, "工具技能")
    kg.add_node("testing",             "软件测试",          "单元测试、集成测试、TDD",          3, "质量保障")
    kg.add_node("security",            "安全技术",          "Web安全、加密、认证授权",          3, "安全技能")
    kg.add_node("java_senior",         "Java高级开发",      "精通Java生态，能独立负责核心模块", 4, "岗位")
    kg.add_node("backend_architect",   "后端架构师",        "系统架构设计、技术选型、团队指导", 5, "岗位")

    # -- 边（关联关系） ------------------------------------------------
    kg.add_edge("java_basics",       "web_framework",     "prerequisite")
    kg.add_edge("web_framework",     "microservice",       "prerequisite")
    kg.add_edge("python_basics",     "machine_learning",   "prerequisite")
    kg.add_edge("data_structure",    "java_basics",        "prerequisite")
    kg.add_edge("data_structure",    "system_design",      "prerequisite")
    kg.add_edge("database",          "web_framework",      "prerequisite")
    kg.add_edge("database",          "microservice",       "prerequisite")
    kg.add_edge("linux_ops",         "container",          "prerequisite")
    kg.add_edge("container",         "devops",             "prerequisite")
    kg.add_edge("network",           "security",           "prerequisite")
    kg.add_edge("os",                "microservice",       "prerequisite")
    kg.add_edge("frontend_basics",   "api_design",         "prerequisite")
    kg.add_edge("api_design",        "web_framework",      "prerequisite")
    kg.add_edge("version_control",   "devops",             "prerequisite")
    kg.add_edge("testing",           "devops",             "prerequisite")
    kg.add_edge("java_basics",       "java_senior",        "requires")
    kg.add_edge("microservice",      "java_senior",        "requires")
    kg.add_edge("system_design",     "java_senior",        "requires")
    kg.add_edge("java_senior",       "backend_architect",  "requires")
    kg.add_edge("system_design",     "backend_architect",  "requires")

    return kg
