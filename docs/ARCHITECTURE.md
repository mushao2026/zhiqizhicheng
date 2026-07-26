# 智启职程 系统架构文档 — 基于多智能体协同与能力图谱动态演化的人岗匹配与学习规划系统

## 1. 系统总览

### 1.1 项目简介

**智启职程** 是一个面向就业市场智能分析的研究平台，基于多智能体（Multi-Agent）架构实现多源异构数据的自动采集与融合、岗位-能力知识图谱的自动构建、图谱的动态演化分析，以及人岗精准匹配与个性化学习规划。系统深度融合招聘网站、行业报告、技能标准等多源数据，构建岗位与能力之间的多层次关联图谱，并通过时序分析技术追踪岗位需求和能力要求的演化趋势。

### 1.2 技术栈

| 层级 | 技术选型 |
|------|----------|
| 前端框架 | React 18 + TypeScript |
| 构建工具 | Vite 5 |
| 样式方案 | TailwindCSS 3.4 |
| 状态管理 | Zustand 4.5 |
| 路由管理 | React Router 6 |
| 可视化 | ECharts / D3.js / Recharts / Cytoscape.js |
| Markdown渲染 | react-markdown + remark-gfm + rehype-highlight |
| 后端框架 | FastAPI 0.115 + Uvicorn |
| 数据库 | SQLite（SQLAlchemy 2.0 ORM） |
| 图数据库 | Neo4j（知识图谱存储） |
| 认证方案 | JWT（python-jose + bcrypt） |
| LLM 通道 | DeepSeek（主）+ 讯飞星火（备） |
| 数据采集 | httpx + BeautifulSoup + Scrapy |
| HTTP客户端 | httpx（异步流式） |

### 1.3 核心特性

- **多智能体协作**：7 个专职 Agent 由 Orchestrator 统一编排，支持单任务、并行、串行三种执行模式
- **双通道 LLM**：DeepSeek 优先调用，失败自动降级至讯飞星火，保障服务可用性
- **多源异构数据融合**：从招聘网站、行业报告、技能标准等多种异构数据源采集并融合岗位和能力数据
- **岗位-能力图谱构建**：基于知识图谱技术自动构建岗位与能力的多层次DAG关联图谱
- **动态演化分析**：基于时序分析追踪岗位需求、能力要求、薪资水平的演化趋势
- **SSE 流式输出**：全链路 Server-Sent Events 流式推送，前端实时展示 Agent 分析过程
- **智能匹配推荐**：基于图谱的岗位-能力匹配算法，支持求职者能力评估与岗位推荐
- **管理后台**：支持数据源管理、图谱监控、分析报告等运营功能

### 1.4 整体架构图

```
+------------------------------------------------------------------+
|                         接入层 (Frontend)                         |
|  React 18 + TypeScript + Vite + TailwindCSS + D3.js + ECharts    |
|  +------------------+  +-----------------+  +------------------+ |
|  | AuthPage         |  | WorkspacePage   |  | AdminPage        | |
|  | 登录/注册        |  | 分析工作台       |  | 管理后台          | |
|  +------------------+  +-----------------+  +------------------+ |
|  | ProfilePage      |  | GraphPage       |  | EvolutionPage    | |
|  | 岗位画像         |  | 图谱可视化       |  | 演化分析          | |
|  +------------------+  +-----------------+  +------------------+ |
+------------------------------------------------------------------+
        |  HTTP / SSE (EventSource)           |
        v                                      |
+------------------------------------------------------------------+
|                       编排层 (Orchestrator)                       |
|  FastAPI + Uvicorn                                              |
|  +------------------------------------------------------------+ |
|  |                    Orchestrator                              | |
|  |  run_single()    run_parallel()    run_sequential()         | |
|  +------------------------------------------------------------+ |
|        |               |                |                       |
|  +------------+  +------------+  +------------+  +------------+ |
|  | DataCollect|  | JobAnalysis|  | SkillExtract| | GraphBuild | |
|  | Agent      |  | Agent      |  | Agent       | | Agent      | |
|  +------------+  +------------+  +------------+  +------------+ |
|  +------------+  +------------+  +------------+                  |
|  | Evolution  |  | Match      |  | Report     |                  |
|  | Agent      |  | Agent      |  | Agent      |                  |
|  +------------+  +------------+  +------------+                  |
+------------------------------------------------------------------+
        |                                      |
        v                                      v
+------------------------------------------------------------------+
|                       能力层 (Services)                           |
|  +------------------+  +------------------+  +----------------+ |
|  | LLMClient        |  | DataCrawler      |  | GraphService   | |
|  | DeepSeek (主)    |  | 多源数据采集     |  | 图谱构建/查询   | |
|  | 讯飞星火 (备)    |  | 数据清洗/融合    |  | Neo4j 操作     | |
|  +------------------+  +------------------+  +----------------+ |
|  +------------------+  +------------------+                     |
|  | EvolutionService |  | MatchService     |                     |
|  | 时序演化分析     |  | 岗位-能力匹配    |                     |
|  +------------------+  +------------------+                     |
|  +------------------+  +------------------+                     |
|  | RAGService       |  | QualityService   |                     |
|  | 知识检索增强     |  | 数据质量评估     |                     |
|  +------------------+  +------------------+                     |
+------------------------------------------------------------------+
        |                                      |
        v                                      v
+------------------------------------------------------------------+
|                       数据层 (Data)                              |
|  +------------------+  +------------------+  +----------------+ |
|  | SQLite           |  | Neo4j            |  | Redis (可选)   | |
|  | SQLAlchemy ORM   |  | 图数据库         |  | 缓存/会话      | |
|  +------------------+  +------------------+  +----------------+ |
|  Tables:                                                         |
|  users | job_profiles | competency_graphs | job_requirements    |
|  evolution_records | match_results | data_sources | conversations |
+------------------------------------------------------------------+
```

### 1.5 Mermaid 架构图

#### 系统架构

```mermaid
graph TB
    subgraph 接入层
        A[React前端] --> B[Vite + TailwindCSS + D3.js]
    end
    
    subgraph 编排层
        C[Orchestrator编排器]
        C --> D[DataCollectorAgent]
        C --> E[JobAnalysisAgent]
        C --> F[SkillExtractAgent]
        C --> G[GraphBuildAgent]
        C --> H[EvolutionAgent]
        C --> I[MatchAgent]
        C --> J[ReportAgent]
    end
    
    subgraph 能力层
        K[DeepSeek LLM] 
        L[讯飞星火 LLM]
        M[RAG检索]
        N[图谱服务]
        O[演化分析]
        P[匹配推荐]
    end
    
    subgraph 数据层
        Q[(SQLite)]
        R[(Neo4j)]
        S[SharedContext]
    end
    
    A -->|SSE流式| C
    D --> S
    E --> S
    F --> S
    G --> S
    H --> S
    I --> S
    J --> S
    E --> K
    J --> M
    G --> N
    H --> O
    I --> P
    K -.->|降级| L
```

#### 数据流图

```mermaid
flowchart LR
    A[多源数据采集] --> B[数据清洗融合]
    B --> C[岗位分析]
    B --> D[能力抽取]
    C --> E[SharedContext构建]
    D --> E
    E --> F{Orchestrator编排}
    F -->|并行| G[GraphBuildAgent]
    F -->|并行| H[EvolutionAgent]
    F -->|并行| I[MatchAgent]
    G --> J[图谱更新]
    H --> K[演化趋势]
    I --> L[匹配结果]
    J --> M[结果汇总]
    K --> M
    L --> M
    M --> N[SSE流式推送]
    N --> O[前端可视化渲染]
    O -.->|新数据| A
```

---

## 2. 多智能体架构设计

### 2.1 Agent 总览

系统共注册 7 个专职 Agent，均由 `BaseAgent` 基类派生，通过 `Orchestrator` 统一调度：

| Agent 名称 | 类名 | 职责 |
|-----------|------|------|
| `data_collector_agent` | DataCollectorAgent | 多源异构数据采集与预处理（不调用 LLM） |
| `job_analysis_agent` | JobAnalysisAgent | 岗位需求分析与结构化提取 |
| `skill_extract_agent` | SkillExtractAgent | 能力/技能要素抽取与标准化 |
| `graph_build_agent` | GraphBuildAgent | 岗位-能力图谱的自动构建与更新 |
| `evolution_agent` | EvolutionAgent | 图谱动态演化趋势分析 |
| `match_agent` | MatchAgent | 岗位-能力智能匹配与推荐 |
| `report_agent` | ReportAgent | 分析报告生成，含RAG知识检索增强 |

### 2.2 Agent 协作关系图

```
                    +------------------+
                    |   Orchestrator   |
                    |  统一编排调度     |
                    +--------+---------+
                             |
            +----------------+----------------+
            |                |                 |
     run_single()     run_parallel()    run_sequential()
            |                |                 |
            v                v                 v
     单Agent执行       多Agent并行        多Agent串行
                             |
            +--------+-------+-------+--------+
            |        |       |       |        |
       data_collector job_analysis skill_extract graph_build
            agent      agent       agent         agent
                             |
                    (所有Agent共享)
                             |
                    +--------v---------+
                    |   SharedContext   |
                    | job_profile      |
                    | data_sources     |
                    | results          |
                    | scratchpad       |
                    +------------------+
```

**典型协作流程**（构建完整岗位-能力图谱时）：

1. `data_collector_agent` 先执行多源数据采集，将清洗后的结构化数据写入 `context.scratchpad["collected_data"]`
2. `job_analysis_agent` 和 `skill_extract_agent` 并行执行，分别分析岗位需求和抽取能力要素
3. `graph_build_agent` 读取前序结果，构建岗位-能力关联图谱
4. `evolution_agent` 基于历史数据进行演化趋势分析
5. 结果统一汇总至 `context.results`，最终通过 `orchestration_complete` 事件返回前端

### 2.3 Orchestrator 编排机制

Orchestrator 是整个多智能体系统的调度中枢，支持三种执行模式：

**run_single - 单 Agent 执行**

适用于单类型分析任务或独立处理。直接调用指定 Agent 的 `execute()` 方法，透传全部事件。

```python
async def run_single(self, agent_name: str, task: str, context: SharedContext)
    -> AsyncGenerator[AgentEvent, None]
```

**run_parallel - 并行执行**

适用于多维度同时分析。创建多个 `asyncio.Task`，通过 `asyncio.Queue` 汇合各 Agent 事件流，保证事件不丢失且按产生顺序输出。

```python
async def run_parallel(self, tasks: List[Dict[str, str]], context: SharedContext)
    -> AsyncGenerator[AgentEvent, None]
```

内部机制：
- 为每个任务创建独立的协程，协程将事件写入共享队列
- 每个协程完成后向队列写入 `None` 作为终止标记
- 主循环从队列消费事件，直到所有协程均完成
- 最后通过 `asyncio.gather()` 确保所有 worker 正常结束

**run_sequential - 串行执行**

适用于前后依赖的链式任务。按顺序依次执行，后续 Agent 可读取前序 Agent 写入 `context.results` 的结果。

```python
async def run_sequential(self, steps: List[Dict[str, str]], context: SharedContext)
    -> AsyncGenerator[AgentEvent, None]
```

### 2.4 SharedContext 共享上下文

`SharedContext` 是 Agent 间通信和数据共享的核心载体：

```python
@dataclass
class SharedContext:
    user_id: str                              # 用户标识
    topic: str                                # 当前分析主题（如"Java后端工程师"）
    job_profile: Optional[Dict]               # 岗位画像数据
    industry: str = "IT/互联网"               # 行业领域
    data_sources: List[str] = field(default_factory=list)  # 数据来源列表

    results: Dict[str, Any]                   # 各 Agent 的执行结果
    execution_log: List[Dict]                 # 执行日志
    scratchpad: Dict[str, Any]                # Agent 间临时数据交换
```

关键方法：
- `set_result(agent_name, result)`：Agent 完成后存储结果，同时记录执行日志
- `get_result(agent_name)`：读取指定 Agent 的结果（用于串行模式下后续 Agent 获取前序结果）
- `get_profile_summary()`：将岗位画像数据格式化为 LLM 可读的文本摘要

### 2.5 Agent 间通信协议

所有 Agent 通过 `AgentEvent` 数据类进行事件通信：

```python
@dataclass
class AgentEvent:
    event_type: str      # 事件类型
    agent_name: str      # 产生事件的 Agent 名称
    data: Any            # 事件附带数据
    message: str         # 可读描述信息
    timestamp: str       # ISO 格式时间戳（自动生成）
```

事件类型枚举：

| event_type | 触发时机 | data 内容 |
|-----------|---------|----------|
| `agent_start` | Agent 开始执行 | 无 |
| `agent_thinking` | Agent 进入思考/准备阶段 | 无 |
| `agent_chunk` | LLM 流式输出一个文本片段 | `{"chunk": "文本片段"}` |
| `agent_complete` | Agent 执行完成 | 执行结果摘要（节点数、边数等） |
| `agent_error` | Agent 执行出错 | 错误信息 |
| `orchestrator_plan` | Orchestrator 公布执行计划 | `{"task_count": N, "agents": [...]}` |
| `orchestration_complete` | 全部编排任务完成 | 汇总所有 Agent 结果 |

SSE 序列化格式：

```json
{
  "event": "agent_chunk",
  "agent": "graph_build_agent",
  "data": {"chunk": "## 岗位-能力关联分析\n\n"},
  "message": "",
  "timestamp": "2025-05-30T10:30:00.123456"
}
```

---

## 3. 技术架构分层

### 3.1 接入层

**前端技术栈**：React 18 + TypeScript + Vite 5 + TailwindCSS + D3.js + ECharts

前端采用单页应用（SPA）架构，通过 React Router 管理页面路由。核心页面包括：

| 路径 | 页面 | 功能 |
|------|------|------|
| `/` | HomePage | 首页/落地页 |
| `/auth` | AuthPage | 登录注册 |
| `/app/profile` | ProfilePage | 岗位画像管理 |
| `/app/workspace` | WorkspacePage | 分析工作台（核心） |
| `/app/graph` | GraphPage | 岗位-能力图谱可视化 |
| `/app/evolution` | EvolutionPage | 演化趋势分析 |
| `/app/match` | MatchPage | 岗位-能力匹配 |
| `/app/data-sources` | DataSourcesPage | 数据源管理 |
| `/app/reports` | ReportsPage | 分析报告 |
| `/app/xfyun-chat` | XfyunChatPage | 讯飞 AI 智能问答 |
| `/app/admin` | AdminPage | 管理后台 |
| `/app/analytics` | AnalyticsPage | 数据分析仪表板 |

**SSE 消费**：前端通过 `EventSource` 或 `fetch` + `ReadableStream` 接收后端 SSE 流，实时渲染 Agent 分析内容。

### 3.2 编排层

**Orchestrator + Agent 框架**

编排层是系统的中枢，负责：
- Agent 注册与生命周期管理
- 任务分发与执行模式选择
- 事件流的统一收集与转发
- 共享上下文的维护与传递

```
app/
  agents/
    __init__.py
    base.py                # BaseAgent 抽象基类
    context.py             # SharedContext + AgentEvent 数据模型
    orchestrator.py        # Orchestrator 编排器（单例）
    data_collector_agent.py # 数据采集 Agent
    job_analysis_agent.py   # 岗位分析 Agent
    skill_extract_agent.py  # 能力抽取 Agent
    graph_build_agent.py    # 图谱构建 Agent
    evolution_agent.py      # 演化分析 Agent
    match_agent.py          # 匹配推荐 Agent
    report_agent.py         # 报告生成 Agent
```

### 3.3 能力层

**LLM 调用**：`LLMClient` 统一封装 DeepSeek 和讯飞星火双通道。采用优先级策略——DeepSeek 优先调用，异常时自动降级至讯飞星火。支持流式（`chat_stream`）和非流式（`chat`）两种调用方式。

**数据采集服务**：`DataCrawlerService` 支持多源异构数据采集，包括招聘网站（前程无忧、BOSS直聘、智联招聘）、行业报告、技能标准等。内置数据清洗、去重和标准化流程。

**图谱服务**：`GraphService` 提供图谱构建、查询、更新等核心操作。支持 DAG 结构的岗位-能力关联图谱，提供拓扑排序、路径查询、子图提取等功能。

**演化分析服务**：`EvolutionService` 基于时序分析技术，追踪岗位需求、能力要求、薪资水平等维度的动态变化趋势。

**匹配推荐服务**：`MatchService` 基于图谱的岗位-能力匹配算法，支持求职者能力评估与岗位推荐。

**辅助服务**：RAG 知识检索增强、数据质量评估、报告生成等。

### 3.4 数据层

**SQLite + SQLAlchemy ORM + Neo4j**

关系数据库模型：

| 表名 | 模型类 | 说明 |
|------|--------|------|
| `users` | User | 用户账号（id, username, password_hash, role, email） |
| `job_profiles` | JobProfile | 岗位画像（岗位名称+行业+能力要求+薪资范围+画像数据JSON） |
| `competency_graphs` | CompetencyGraph | 能力图谱（图谱结构JSON + 节点数 + 边数 + 版本） |
| `job_requirements` | JobRequirement | 岗位需求（岗位+技能要求+学历要求+经验要求+薪资） |
| `evolution_records` | EvolutionRecord | 演化记录（图谱版本快照 + 时间戳 + 变化统计） |
| `match_results` | MatchResult | 匹配结果（求职者+岗位+匹配度+能力差距分析） |
| `data_sources` | DataSource | 数据源配置（来源URL+采集频率+状态+最后采集时间） |
| `conversations` | Conversation | 对话记录（用户/助手消息 + 元数据） |

---

## 4. 核心数据流

### 4.1 多源数据采集与融合流

系统从多种异构数据源采集岗位和能力数据，并进行清洗融合：

```
前端 (DataSourcesPage)
  |
  | POST /api/data-source/crawl
  | Body: {"sources": ["51job", "boss", "zhaopin"], "keywords": ["Java工程师"]}
  v
FastAPI (data_source router)
  |
  | 1. JWT 认证 -> get_current_user()
  | 2. 构建 SharedContext
  v
DataCollectorAgent.execute()
  |
  | 1. agent_start 事件
  | 2. 调用 DataCrawlerService 采集各数据源
  |    | 51job API -> HTML解析 -> 结构化数据
  |    | BOSS直聘 API -> JSON -> 结构化数据
  |    | 行业报告 -> PDF解析 -> 结构化数据
  | 3. 数据清洗：去重、标准化、格式统一
  | 4. agent_chunk 事件（逐源报告采集进度）
  | 5. agent_complete 事件
  v
清洗后的结构化数据 -> context.scratchpad["collected_data"]
  |
  v
SSE 流式响应 -> 前端实时展示采集进度
```

### 4.2 图谱构建流

基于采集的多源数据，通过多Agent协作构建岗位-能力图谱：

```
前端 (WorkspacePage)
  |
  | POST /api/agent/generate
  | Body: {"topic": "Java后端工程师", "mode": "full_analysis"}
  v
agent_stream.py -> generate_analysis()
  |
  | 1. JWT 认证 + 读取岗位画像
  | 2. 构建 SharedContext
  v
Orchestrator
  |
  |== 第一阶段：串行执行（数据采集）============================
  | run_single("data_collector_agent", ...)
  |   DataCollectorAgent 采集多源数据
  |   -> context.scratchpad["collected_data"]
  |
  |== 第二阶段：并行执行（分析+抽取）============================
  | run_parallel([
  |   {agent: "job_analysis_agent",    task: "分析岗位需求"},
  |   {agent: "skill_extract_agent",   task: "抽取能力要素"},
  | ], context)
  |
  |   asyncio.Queue 汇合事件流
  |
  |== 第三阶段：图谱构建 ==========================================
  | run_single("graph_build_agent", ...)
  |   GraphBuildAgent 读取前序结果，构建图谱
  |
  |== 第四阶段：并行执行（演化+匹配）============================
  | run_parallel([
  |   {agent: "evolution_agent", task: "分析演化趋势"},
  |   {agent: "match_agent",     task: "生成匹配推荐"},
  | ], context)
  v
orchestration_complete 事件（汇总所有结果）
  |
  v
SSE 流式响应 -> 前端图谱可视化 + 趋势图表 + 匹配结果
```

### 4.3 图谱演化分析流

系统定期对比不同时间点的图谱快照，分析岗位和能力的演化趋势：

```
定时触发 / 用户手动触发
  |
  v
EvolutionAgent.execute()
  |
  | 1. 读取历史图谱快照 (evolution_records)
  | 2. 对比当前图谱与历史图谱
  |    - 新增节点/边
  |    - 删除节点/边
  |    - 权重变化
  | 3. 时序趋势分析
  |    - 热门技能趋势（上升/下降/稳定）
  |    - 岗位需求变化（扩招/缩招/新兴）
  |    - 薪资水平走势
  | 4. 生成演化报告
  v
EvolutionRecord 更新
  |
  v
前端可视化 -> 趋势折线图 + 热力图 + 桑基图
```

---

## 5. 安全设计

### 5.1 JWT 认证

系统采用 JWT（JSON Web Token）无状态认证方案：

- **签发**：用户登录/注册时，使用 `python-jose` 库签发 JWT，payload 包含 `sub`（用户ID）、`username`、`role`、`exp`（过期时间）
- **签名算法**：HS256（HMAC-SHA256）
- **令牌有效期**：默认 30 分钟（可通过 `ACCESS_TOKEN_EXPIRE_MINUTES` 配置）
- **传输方式**：`Authorization: Bearer <token>` 请求头
- **验证**：每个需认证的接口通过 `Depends(get_current_user)` 依赖注入自动验证

### 5.2 角色权限

系统定义两种用户角色：

| 角色 | 权限范围 |
|------|---------|
| `analyst` | 数据采集、图谱构建、演化分析、匹配推荐等全部分析功能 |
| `admin` | 用户管理、数据源管理、系统监控等管理功能 |

角色信息写入 JWT payload，管理接口通过角色检查实现权限控制。

### 5.3 密码安全

- 使用 `bcrypt` 算法对用户密码进行加盐哈希存储
- 注册时生成随机盐值并哈希，数据库中仅存储哈希值
- 登录时对输入密码重新哈希后比对

### 5.4 CORS 配置

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],        # 生产环境应限制为具体域名
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

当前为开发阶段配置，允许所有来源。生产部署时应将 `allow_origins` 限制为前端实际部署域名。

### 5.5 API 安全建议

生产环境部署时建议额外配置：

- 通过 Nginx 反向代理暴露服务，启用 HTTPS
- 将 CORS `allow_origins` 限制为具体域名
- 配置请求频率限制（Rate Limiting）
- 使用环境变量管理所有密钥（SECRET_KEY、API_KEY 等），禁止硬编码
- 定期轮换 JWT 签名密钥
- 数据采集接口配置反爬策略和请求间隔
