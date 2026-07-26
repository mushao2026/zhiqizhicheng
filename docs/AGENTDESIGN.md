# 智启职程 多智能体协作设计文档 — 基于多智能体协同与能力图谱动态演化的人岗匹配与学习规划

## 1. Agent 设计原则

### 1.1 单一职责

每个 Agent 只负责一类明确的图谱构建与分析任务。职责边界清晰，互不重叠：

- DataCollectorAgent 只做多源数据采集与清洗，不进行分析
- JobAnalysisAgent 只做岗位需求分析，不做能力抽取
- EvolutionAgent 只做演化趋势分析，不做图谱构建

单一职责使每个 Agent 的 system_prompt 更聚焦，LLM 输出质量更高。

### 1.2 松耦合

Agent 之间无直接调用关系，全部通过 Orchestrator 间接协作。Agent 的输入仅依赖 SharedContext，输出也仅写入 SharedContext。任意 Agent 的增删改不影响其他 Agent 的运行。

### 1.3 可扩展

新增 Agent 只需三步：
1. 继承 `BaseAgent`，实现 `system_prompt` 属性和 `execute()` 方法
2. 在 `app/main.py` 中调用 `orchestrator.register(NewAgent())`
3. 在 `app/api/agent_stream.py` 的 `AGENT_MAP` 中添加分析类型映射

无需修改现有 Agent 代码或 Orchestrator 核心逻辑。

### 1.4 数据驱动

所有 Agent 的行为均受多源采集数据和岗位画像影响。`BaseAgent._build_messages()` 在构建 LLM 消息时自动注入数据上下文，确保分析结果基于真实数据而非LLM臆测。

---

## 2. 各 Agent 详细设计

### 2.1 DataCollectorAgent - 数据采集 Agent

| 属性 | 值 |
|------|-----|
| 名称 | `data_collector_agent` |
| 类名 | `DataCollectorAgent` |
| 职责 | 从多源异构数据源采集岗位和能力相关数据，进行清洗、去重和标准化 |
| 是否调用 LLM | 否（纯数据采集与结构化处理） |

**输入**：
- `SharedContext.topic`：分析主题（如"Java后端工程师"）
- `SharedContext.data_sources`：指定的数据源列表
- `SharedContext.industry`：行业领域

**输出**：写入 `context.scratchpad["collected_data"]` 和 `context.results["data_collector_agent"]`

```python
# 输出数据结构
{
    "source_count": 5,
    "total_records": 1247,
    "sources": {
        "51job": {"count": 450, "status": "success"},
        "boss": {"count": 380, "status": "success"},
        "zhaopin": {"count": 280, "status": "success"},
        "industry_report": {"count": 87, "status": "success"},
        "skill_standard": {"count": 50, "status": "success"}
    },
    "data": [
        {
            "source": "51job",
            "job_title": "Java后端工程师",
            "company": "XX科技",
            "skills": ["Java", "Spring Boot", "MySQL", "Redis"],
            "salary_range": "15k-25k",
            "experience": "3-5年",
            "education": "本科",
            "location": "北京"
        },
        ...
    ],
    "quality_score": 85
}
```

**支持的数据源类型**：

| 数据源 | 数据类型 | 采集方式 |
|--------|---------|---------|
| 招聘网站（51job/BOSS/智联） | 岗位描述、技能要求、薪资 | API/HTML解析 |
| 行业报告 | 行业趋势、人才需求 | PDF解析 |
| 技能标准（国标/行标） | 能力模型、技能等级 | 结构化数据导入 |
| 企业官网 | 组织架构、岗位体系 | HTML解析 |
| 社交媒体 | 职场讨论、技能热度 | NLP提取 |

**协作关系**：
- 通常作为编排流程的**第一步**执行
- 输出的采集数据存储在 `scratchpad` 中，后续 Agent 通过 `_build_messages()` 读取数据上下文
- 无前置依赖

---

### 2.2 JobAnalysisAgent - 岗位分析 Agent

| 属性 | 值 |
|------|-----|
| 名称 | `job_analysis_agent` |
| 类名 | `JobAnalysisAgent` |
| 职责 | 分析岗位需求，提取岗位的核心职责、任职要求、发展前景等结构化信息 |
| 是否调用 LLM | 是（DeepSeek / 讯飞） |

**system_prompt 摘要**：
- 角色：资深人力资源分析师和职业规划专家
- 输出格式：严格合法 JSON
- 分析维度：岗位概况、核心职责（5-8条）、必备技能、加分技能、学历要求、经验要求、薪资分析、发展前景、关联岗位
- 关键要求：基于实际采集数据分析，而非泛泛而谈

**输入**：
- `task`：任务描述（如"分析Java后端工程师岗位需求"）
- `context`：SharedContext（采集数据自动注入）

**输出**：
```python
{
    "type": "job_analysis",
    "content": {
        "job_title": "Java后端工程师",
        "overview": "负责企业级后端系统的设计与开发...",
        "core_responsibilities": [
            "负责核心业务系统的后端开发与维护",
            "参与系统架构设计和技术选型",
            "编写高质量、可维护的代码",
            "进行代码审查和技术文档编写"
        ],
        "required_skills": [
            {"skill": "Java", "level": "精通", "frequency": 95},
            {"skill": "Spring Boot", "level": "熟练", "frequency": 88},
            {"skill": "MySQL", "level": "熟练", "frequency": 82}
        ],
        "preferred_skills": [
            {"skill": "Kubernetes", "level": "了解", "frequency": 45},
            {"skill": "分布式系统", "level": "了解", "frequency": 40}
        ],
        "salary_analysis": {
            "range": "15k-35k",
            "median": 22000,
            "trend": "上升"
        },
        "career_path": ["初级开发", "高级开发", "技术专家/架构师", "技术总监"]
    }
}
```

**协作关系**：
- 依赖 DataCollectorAgent 的采集数据（通过 SharedContext 自动获取）
- 可与 SkillExtractAgent 并行执行
- 输出存储在 `context.results["job_analysis_agent"]`

---

### 2.3 SkillExtractAgent - 能力抽取 Agent

| 属性 | 值 |
|------|-----|
| 名称 | `skill_extract_agent` |
| 类名 | `SkillExtractAgent` |
| 职责 | 从多源数据中抽取能力/技能要素，进行标准化、分类和层级划分 |
| 是否调用 LLM | 是（DeepSeek / 讯飞） |

**system_prompt 摘要**：
- 角色：能力素质模型专家和人力资源研究员
- 输出格式：严格合法 JSON
- 抽取维度：技术技能、软技能、工具技能、领域知识、认证资质
- 标准化：使用统一的能力分类体系，支持同义词合并
- 层级划分：基础级→中级→高级→专家级

**输入**：
- `task`：任务描述
- `context`：SharedContext

**输出**：
```python
{
    "type": "skill_extraction",
    "content": {
        "total_skills": 35,
        "categories": {
            "technical_skills": [
                {"name": "Java", "category": "编程语言", "level": "高级", "importance": 0.95},
                {"name": "Spring Boot", "category": "框架", "level": "中级", "importance": 0.88},
                {"name": "MySQL", "category": "数据库", "level": "中级", "importance": 0.82}
            ],
            "soft_skills": [
                {"name": "沟通能力", "category": "通用能力", "level": "中级", "importance": 0.70},
                {"name": "团队协作", "category": "通用能力", "level": "中级", "importance": 0.65}
            ],
            "tools": [
                {"name": "Git", "category": "版本控制", "level": "中级", "importance": 0.80},
                {"name": "Docker", "category": "容器化", "level": "初级", "importance": 0.55}
            ],
            "domain_knowledge": [
                {"name": "分布式系统", "category": "架构", "level": "中级", "importance": 0.60}
            ]
        },
        "skill_relations": [
            {"from": "Java", "to": "Spring Boot", "relation": "prerequisite", "weight": 0.9},
            {"from": "Spring Boot", "to": "微服务", "relation": "prerequisite", "weight": 0.7}
        ]
    }
}
```

**JSON 解析容错**：`_try_parse_json()` 方法依次尝试直接解析、提取 ` ```json ``` ` 代码块、提取首尾 `{}` 等三种策略，确保 LLM 输出格式不严格时仍能正确解析。

**协作关系**：
- 依赖 DataCollectorAgent 的采集数据（通过 SharedContext）
- 可与 JobAnalysisAgent 并行执行
- 输出存储在 `context.results["skill_extract_agent"]`

---

### 2.4 GraphBuildAgent - 图谱构建 Agent

| 属性 | 值 |
|------|-----|
| 名称 | `graph_build_agent` |
| 类名 | `GraphBuildAgent` |
| 职责 | 基于岗位分析和能力抽取结果，构建岗位-能力关联知识图谱 |
| 是否调用 LLM | 是（DeepSeek / 讯飞） |

**system_prompt 摘要**：
- 角色：知识图谱构建专家和本体论工程师
- 输出格式：严格合法 JSON
- 图谱结构：节点（岗位、能力、行业、企业）+ 边（要求、属于、关联、演进）
- 节点属性：名称、类别、重要度、出现频率、标准化程度
- 边属性：关系类型、权重、方向、时间属性

**输入**：
- `task`：任务描述
- `context`：SharedContext（含岗位分析和能力抽取的前序结果）

**输出**：
```python
{
    "type": "competency_graph",
    "content": {
        "graph_id": "graph_java_backend_2025",
        "nodes": [
            {"id": "job_001", "label": "Java后端工程师", "type": "job", "importance": 1.0},
            {"id": "skill_001", "label": "Java", "type": "skill", "importance": 0.95},
            {"id": "skill_002", "label": "Spring Boot", "type": "skill", "importance": 0.88},
            {"id": "industry_001", "label": "互联网", "type": "industry"}
        ],
        "edges": [
            {"source": "job_001", "target": "skill_001", "relation": "requires", "weight": 0.95, "level": "精通"},
            {"source": "job_001", "target": "skill_002", "relation": "requires", "weight": 0.88, "level": "熟练"},
            {"source": "skill_001", "target": "skill_002", "relation": "prerequisite", "weight": 0.9}
        ],
        "stats": {
            "node_count": 45,
            "edge_count": 78,
            "avg_degree": 3.5,
            "communities": 5
        }
    }
}
```

**协作关系**：
- 依赖 JobAnalysisAgent 和 SkillExtractAgent 的分析结果
- 通常在前两者并行完成后执行
- 输出存储在 `context.results["graph_build_agent"]`

---

### 2.5 EvolutionAgent - 演化分析 Agent

| 属性 | 值 |
|------|-----|
| 名称 | `evolution_agent` |
| 类名 | `EvolutionAgent` |
| 职责 | 分析岗位-能力图谱的动态演化趋势，包括技能热度变化、岗位需求变化等 |
| 是否调用 LLM | 是（DeepSeek / 讯飞） |

**system_prompt 摘要**：
- 角色：就业市场研究分析师和数据科学家
- 输出格式：严格合法 JSON
- 分析维度：技能热度趋势、岗位需求变化、新兴技能识别、消退技能预警、薪资走势、区域差异
- 时间跨度：支持月度/季度/年度分析
- 趋势分类：快速上升、缓慢上升、稳定、缓慢下降、快速下降

**输入**：
- `task`：任务描述
- `context`：SharedContext（含图谱数据）

**输出**：
```python
{
    "type": "evolution_analysis",
    "content": {
        "time_range": "2024-01 至 2025-06",
        "skill_trends": [
            {
                "skill": "Java",
                "trend": "stable",
                "change_rate": 0.02,
                "monthly_data": [95, 94, 96, 93, 95, 97, ...],
                "forecast": "持续稳定，仍是后端开发首选"
            },
            {
                "skill": "Rust",
                "trend": "fast_rising",
                "change_rate": 0.45,
                "monthly_data": [5, 8, 12, 18, 25, 32, ...],
                "forecast": "高速增长，预计1年内进入TOP10"
            }
        ],
        "job_market_changes": [
            {
                "change_type": "新兴岗位",
                "title": "AI Agent开发工程师",
                "emergence_time": "2025-Q1",
                "growth_rate": 2.5
            }
        ],
        "salary_trends": {
            "overall_trend": "上升",
            "avg_increase_rate": 0.08,
            "top_paying_skills": ["Kubernetes", "分布式系统", "云原生"]
        },
        "warnings": [
            {"skill": "jQuery", "trend": "declining", "recommendation": "建议向现代前端框架转型"}
        ]
    }
}
```

**协作关系**：
- 依赖 GraphBuildAgent 的图谱数据
- 可与 MatchAgent 并行执行
- 需要历史图谱快照（从 `evolution_records` 表读取）
- 输出存储在 `context.results["evolution_agent"]`

---

### 2.6 MatchAgent - 匹配推荐 Agent

| 属性 | 值 |
|------|-----|
| 名称 | `match_agent` |
| 类名 | `MatchAgent` |
| 职责 | 基于图谱进行岗位-能力匹配分析，生成能力差距报告和推荐建议 |
| 是否调用 LLM | 是（DeepSeek / 讯飞） |

**system_prompt 摘要**：
- 角色：职业规划顾问和人才评估专家
- 输出格式：严格合法 JSON
- 匹配维度：技能匹配度、经验匹配度、学历匹配度、综合匹配度
- 差距分析：缺失技能、需要提升的技能、优势技能
- 推荐策略：学习路径推荐、技能提升建议、岗位推荐列表

**输入**：
- `task`：任务描述（如"分析求职者与Java后端工程师的匹配度"）
- `context`：SharedContext（含图谱数据和求职者画像）

**输出**：
```python
{
    "type": "match_analysis",
    "content": {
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
}
```

**协作关系**：
- 依赖 GraphBuildAgent 的图谱数据
- 可与 EvolutionAgent 并行执行
- 输出存储在 `context.results["match_agent"]`

---

### 2.7 ReportAgent - 报告生成 Agent

| 属性 | 值 |
|------|-----|
| 名称 | `report_agent` |
| 类名 | `ReportAgent` |
| 职责 | 汇总所有分析结果，生成结构化的分析报告，含RAG知识检索增强 |
| 是否调用 LLM | 是（DeepSeek / 讯飞） |

**system_prompt 摘要**：
- 角色：资深行业研究分析师和报告撰写专家
- 报告结构：执行摘要、数据来源说明、岗位分析、能力图谱、演化趋势、匹配建议、结论与建议
- 写作风格：专业、客观、数据驱动，注重可视化建议
- 支持根据画像调整报告深度和侧重

**输入**：
- `task`：报告生成任务
- `context`：SharedContext（含所有前序Agent的结果）

**输出**：
```python
{
    "type": "analysis_report",
    "content": "# 多源异构数据驱动的Java后端工程师岗位与能力图谱分析报告\n\n## 执行摘要\n\n本报告基于5个数据源的1247条招聘数据...",
    "format": "markdown",
}
```

**协作关系**：
- 独立运行，汇总前序所有 Agent 的分析结果
- 通过 `context.get_result()` 读取其他 Agent 的输出
- 通常作为编排流程的**最后一步**执行
- 集成 RAG 检索增强，引用行业报告和学术文献
- 输出存储在 `context.results["report_agent"]`

---

## 3. Orchestrator 编排策略

### 3.1 架构概述

Orchestrator 是多智能体系统的调度中枢，维护 Agent 注册表，提供三种执行模式。系统中为全局单例，在 `app/main.py` 启动时注册所有 Agent。

```python
# app/main.py 启动时注册
orchestrator = Orchestrator()
orchestrator.register(DataCollectorAgent())
orchestrator.register(JobAnalysisAgent())
orchestrator.register(SkillExtractAgent())
orchestrator.register(GraphBuildAgent())
orchestrator.register(EvolutionAgent())
orchestrator.register(MatchAgent())
orchestrator.register(ReportAgent())
```

### 3.2 run_single - 单 Agent 执行

**适用场景**：单一维度分析、数据采集、报告生成

**执行流程**：

```
Orchestrator.run_single(agent_name, task, context)
  |
  | 1. 从注册表查找 Agent
  |    未找到 -> yield AgentEvent("agent_error") -> return
  |
  | 2. yield AgentEvent("agent_start")
  |
  | 3. async for event in agent.execute(task, context):
  |      yield event
  |    (透传 Agent 产生的所有事件)
  v
结束
```

### 3.3 run_parallel - 并行执行

**适用场景**：同时进行岗位分析和能力抽取、同时进行演化分析和匹配推荐

**执行流程**：

```
Orchestrator.run_parallel(tasks, context)
  |
  | 1. yield AgentEvent("orchestrator_plan")  -- 公布执行计划
  |
  | 2. 创建 asyncio.Queue
  |
  | 3. 为每个 task 创建协程:
  |    worker = asyncio.create_task(run_and_enqueue(agent, task))
  |    每个 worker 内部:
  |      async for event in run_single(...):
  |          queue.put(event)
  |      queue.put(None)  -- 终止标记
  |
  | 4. 主循环消费队列:
  |    done_count = 0
  |    while done_count < len(tasks):
  |        event = queue.get()
  |        if event is None:
  |            done_count += 1
  |        else:
  |            yield event  -- 向外输出事件
  |
  | 5. await asyncio.gather(*workers)  -- 确保所有 worker 完成
  v
结束
```

### 3.4 run_sequential - 串行执行

**适用场景**：有前后依赖的链式任务（如数据采集→岗位分析→图谱构建）

**数据传递**：前序 Agent 通过 `context.set_result()` 存储结果，后续 Agent 通过 `context.get_result()` 读取。

### 3.5 编排策略选择指南

| 场景 | 推荐策略 | 原因 |
|------|---------|------|
| 完整图谱构建 | 采集(single) + 分析&抽取(parallel) + 构建(single) + 演化&匹配(parallel) | 数据先行，分析并行，图谱构建依赖前序结果 |
| 仅岗位分析 | data_collector(single) + job_analysis(single) | 简单串行，数据驱动 |
| 仅能力抽取 | data_collector(single) + skill_extract(single) | 简单串行，数据驱动 |
| 演化趋势查询 | evolution_agent(single) | 直接查询历史数据 |
| 匹配分析 | match_agent(single) | 基于已有图谱直接匹配 |
| 生成分析报告 | report_agent(single) | 汇总前序结果，最后执行 |

---

## 4. 事件协议

### 4.1 事件格式

所有 Agent 事件通过 `AgentEvent` 数据类统一定义，序列化后通过 SSE 推送至前端：

```python
@dataclass
class AgentEvent:
    event_type: str      # 事件类型
    agent_name: str      # Agent 名称
    data: Any            # 事件数据
    message: str         # 可读消息
    timestamp: str       # ISO 8601 时间戳
```

### 4.2 事件类型详解

#### agent_start - Agent 启动

```json
{
  "event": "agent_start",
  "agent": "graph_build_agent",
  "data": null,
  "message": "图谱构建Agent - 构建岗位-能力关联图谱 开始工作...",
  "timestamp": "2025-05-30T10:00:00.000000"
}
```

#### agent_thinking - 思考中

```json
{
  "event": "agent_thinking",
  "agent": "job_analysis_agent",
  "data": null,
  "message": "正在分析岗位需求结构...",
  "timestamp": "2025-05-30T10:00:00.100000"
}
```

#### agent_chunk - 流式文本片段

```json
{
  "event": "agent_chunk",
  "agent": "evolution_agent",
  "data": {"chunk": "## 技能热度演化趋势\n\n基于时序分析..."},
  "message": "",
  "timestamp": "2025-05-30T10:00:01.000000"
}
```

#### agent_complete - Agent 完成

```json
{
  "event": "agent_complete",
  "agent": "graph_build_agent",
  "data": {"node_count": 45, "edge_count": 78},
  "message": "岗位-能力图谱构建完成",
  "timestamp": "2025-05-30T10:00:15.000000"
}
```

#### orchestrator_plan - 编排计划

```json
{
  "event": "orchestrator_plan",
  "agent": "orchestrator",
  "data": {
    "task_count": 4,
    "agents": ["data_collector_agent", "job_analysis_agent", "skill_extract_agent", "graph_build_agent"]
  },
  "message": "计划串行+并行执行 4 个Agent任务",
  "timestamp": "2025-05-30T10:00:02.000000"
}
```

### 4.3 典型事件时序

**完整图谱构建的事件流**：

```
1.  [data_collector]   agent_start
2.  [data_collector]   agent_thinking     "正在采集51job数据..."
3.  [data_collector]   agent_chunk        {chunk: "已采集 51job 450条数据\n"}
4.  [data_collector]   agent_chunk        {chunk: "已采集 BOSS 380条数据\n"}
5.  [data_collector]   agent_complete     {source_count: 5, total_records: 1247}
6.  [orchestrator]     orchestrator_plan  {task_count: 2, agents: [job_analysis, skill_extract]}
7.  [job_analysis]     agent_start
8.  [skill_extract]    agent_start
9.  [job_analysis]     agent_thinking     "正在分析岗位需求结构..."
10. [skill_extract]    agent_thinking     "正在抽取能力要素..."
11. [skill_extract]    agent_chunk        {chunk: '{"categories": {'}
12. [job_analysis]     agent_chunk        {chunk: '{"core_responsibilities": ['}
13. [...更多交错的 chunk 事件...]
14. [skill_extract]    agent_complete     {total_skills: 35}
15. [job_analysis]     agent_complete     {skill_count: 18}
16. [graph_build]      agent_start
17. [graph_build]      agent_chunk        {chunk: '{"nodes": ['}
18. [graph_build]      agent_complete     {node_count: 45, edge_count: 78}
19. [orchestrator]     orchestrator_plan  {task_count: 2, agents: [evolution, match]}
20. [evolution]        agent_start
21. [match]            agent_start
22. [evolution]        agent_complete     {trend_count: 35}
23. [match]            agent_complete     {match_score: 72}
24. [orchestrator]     orchestration_complete  {汇总所有结果}
```

---

## 5. 数据驱动机制

### 5.1 SharedContext 携带多源数据

SharedContext 是贯穿整个编排流程的数据载体。在 `/api/agent/generate` 端点中，从数据库读取岗位画像和数据源配置并注入 SharedContext：

```python
def _build_context(user, profile, req) -> SharedContext:
    job_profile = {
        "job_title": profile.job_title,
        "industry": profile.industry,
        "required_skills": profile.required_skills,
        "salary_range": profile.salary_range,
        "experience_level": profile.experience_level,
        "education": profile.education,
        "profile_data": profile.profile_data,  # JSON 字段
    }
    return SharedContext(
        user_id=str(user.id),
        topic=req.topic,
        job_profile=job_profile,
        industry=req.industry,
        data_sources=req.data_sources,
    )
```

### 5.2 BaseAgent._build_messages 自动注入数据上下文

所有继承 `BaseAgent` 的 Agent 在构建 LLM 消息时，通过 `_build_messages()` 方法自动注入数据上下文：

```python
def _build_messages(self, task: str, context: SharedContext) -> List[Dict[str, str]]:
    profile_summary = context.get_profile_summary()
    return [
        {"role": "system", "content": self.system_prompt},
        {"role": "system", "content": f"【岗位画像信息】\n{profile_summary}\n\n【分析主题】{context.topic}"},
        {"role": "user", "content": task},
    ]
```

`get_profile_summary()` 将岗位画像数据格式化为 LLM 可读的结构化文本：

```
【岗位画像信息】
岗位名称: Java后端工程师
行业: IT/互联网
必备技能: Java(精通), Spring Boot(熟练), MySQL(熟练)
经验要求: 3-5年
学历要求: 本科
薪资范围: 15k-35k
数据来源: 51job, BOSS直聘, 智联招聘
```

### 5.3 图谱版本化与演化追踪

系统通过图谱快照实现演化追踪：

```
首次构建图谱
  |
  v
GraphBuildAgent 输出 -> 保存为 evolution_records(version=1)
  |
  v
数据更新后重新构建
  |
  v
GraphBuildAgent 输出 -> 保存为 evolution_records(version=2)
  |
  v
EvolutionAgent 对比 version=1 和 version=2
  |
  v
生成演化分析报告：
  - 新增节点: 5个（新兴技能）
  - 删除节点: 2个（过时技能）
  - 权重变化: 12条边
  - 趋势预测: ...
  |
  v
前端可视化 -> 桑基图展示图谱变化
```

**版本化策略**：

| 触发条件 | 操作 |
|---------|------|
| 数据源更新 | 自动触发增量图谱更新 |
| 用户手动刷新 | 全量重新构建图谱 |
| 定时任务（每日） | 自动对比生成演化报告 |
| 版本保留策略 | 保留最近12个月的月度快照 |
