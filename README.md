# 智启职程

> 基于多智能体协同与能力图谱动态演化的人岗匹配与学习规划系统

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Python](https://img.shields.io/badge/python-3.11+-blue.svg)](https://www.python.org/)
[![Node](https://img.shields.io/badge/node-18+-green.svg)](https://nodejs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688.svg)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18-61DAFB.svg)](https://react.dev/)

---

## 🎯 项目简介

**智启职程**是一个面向就业市场智能分析的AI Native应用，核心是**基于多智能体协同与能力图谱动态演化的人岗匹配与学习规划系统**。通过7个专业Agent（数据采集、岗位分析、能力抽取、图谱构建、演化分析、匹配推荐、报告生成）协同工作，从招聘网站、行业报告、技能标准等多源异构数据中自动构建岗位-能力知识图谱，并通过时序分析技术追踪岗位需求和能力要求的动态演化趋势，最终实现求职者与岗位的精准匹配以及个性化学习路径规划。

### 核心创新点

- **多智能体协同架构**：7个专职Agent由Orchestrator统一编排，支持单任务、并行、串行三种执行模式
- **能力图谱动态演化**：基于时序分析技术追踪岗位需求和能力要求的演化趋势
- **多源异构数据融合**：融合招聘网站、行业报告、技能标准等多种异构数据源
- **人岗精准匹配**：基于图谱的岗位-能力匹配算法，支持求职者能力评估与岗位推荐
- **个性化学习规划**：根据能力差距分析生成定制化学习路径

## ✨ 核心特性

- 🤖 **多智能体协同** — 7个专业Agent + Orchestrator（支持单Agent/并行/串行三种编排模式）
- 📡 **SSE流式输出** — 实时推送Agent工作过程，前端逐字渲染
- 🎛️ **Agent协作可视化** — 实时展示多Agent状态面板 + 执行时间线
- 📊 **多源异构数据融合** — 支持招聘网站、行业报告、技能标准、薪资数据等多种数据源的采集与融合
- 🕸️ **岗位-能力图谱** — 基于知识图谱技术构建岗位与能力的多层次关联图谱（DAG + 拓扑排序）
- 📈 **动态演化分析** — 基于时序分析追踪岗位需求、能力要求、薪资水平的演化趋势
- 🔍 **智能匹配推荐** — 基于图谱的岗位-能力匹配算法，支持求职者能力评估与岗位推荐
- 📚 **个性化学习规划** — 根据目标岗位和能力差距自动生成学习路径和资源推荐
- 💻 **数据处理沙箱** — Python数据分析代码在线运行验证
- 🔎 **RAG检索增强** — 智能分析Agent接入知识库检索，增强分析深度
- 📊 **可视化报告** — 自动生成岗位分析报告、能力雷达图、演化趋势图

## 🛠️ 技术栈

| 层级 | 技术 |
|------|------|
| 接入层 | React 18 + TypeScript + TailwindCSS + Vite + D3.js + ECharts |
| 编排层 | 自研Orchestrator + 7个Agent（纯Python，零外部框架依赖） |
| 能力层 | DeepSeek LLM + 讯飞星火 + RAG检索 + 知识图谱 + 时序分析 |
| 数据层 | SQLite + SQLAlchemy + Neo4j图数据库 + 内存向量检索 |

## 🚀 快速开始

### 环境要求

- Python 3.11+
- Node.js 18+

### 1. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 填入 API 密钥
```

### 2. 启动后端

```bash
pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8889 --reload
```

### 3. 启动前端

```bash
cd frontend
npm install
npm run dev
```

### 4. 初始化测试数据（可选）

```bash
python scripts/init_test_data.py    # 20个测试岗位画像
python scripts/init_ml_demo.py      # IT行业岗位能力图谱完整演示数据
```

### 5. 访问应用

- 前端: http://localhost:5175
- 后端: http://localhost:8889
- API文档: http://localhost:8889/docs

### 🔑 测试账号

| 账号 | 密码 | 角色 |
|------|------|------|
| admin | admin123 | 管理员 |
| demo_ml | 123456 | 分析师（含完整IT行业图谱数据） |
| analyst | 123456 | 分析师 |

## 📁 项目结构

```
智启职程/
├── app/                            # 后端（FastAPI）
│   ├── agents/                     # 多智能体框架
│   │   ├── base.py                 # Agent抽象基类
│   │   ├── context.py              # SharedContext共享上下文
│   │   ├── orchestrator.py         # Orchestrator编排器
│   │   ├── data_collector_agent.py # 数据采集Agent
│   │   ├── job_analysis_agent.py   # 岗位分析Agent
│   │   ├── skill_extract_agent.py  # 能力抽取Agent
│   │   ├── graph_build_agent.py    # 图谱构建Agent
│   │   ├── evolution_agent.py      # 演化分析Agent
│   │   ├── match_agent.py          # 匹配推荐Agent
│   │   └── report_agent.py         # 报告生成Agent（含RAG）
│   ├── api/                        # API路由（18个模块，68个端点）
│   ├── services/                   # 业务服务
│   │   ├── llm_client.py           # 统一LLM客户端（流式+降级）
│   │   ├── knowledge_graph.py      # 知识图谱服务
│   │   ├── learning_analytics_service.py  # 学习分析服务
│   │   ├── adaptive_difficulty_service.py # 自适应难度服务
│   │   ├── rag_service.py          # RAG检索服务
│   │   ├── quality_service.py      # 数据质量评估
│   │   ├── memory_service.py       # Agent记忆系统
│   │   └── xfyun_*.py              # 讯飞系列服务
│   ├── core/                       # 核心配置
│   ├── models/                     # 数据模型
│   └── schemas/                    # Pydantic模式
├── frontend/                       # 前端（React）
│   ├── src/
│   │   ├── pages/                  # 页面（14个）
│   │   ├── components/             # 组件（17个）
│   │   │   ├── agent/              # Agent协作面板
│   │   │   ├── common/             # 通用组件
│   │   │   ├── mindmap/            # 思维导图
│   │   │   ├── path/               # 学习路径可视化
│   │   │   ├── profile/            # 岗位画像可视化
│   │   │   ├── sandbox/            # 数据处理沙箱
│   │   │   └── quality/            # 质量评估
│   │   ├── hooks/                  # 自定义Hook
│   │   └── config/                 # API配置
│   └── public/                     # 静态资源
├── docs/                           # 文档
│   ├── ARCHITECTURE.md             # 系统架构文档（含Mermaid图）
│   ├── AGENTDESIGN.md              # 多智能体协作设计文档
│   ├── DEPLOYMENT.md               # 部署说明（含Docker）
│   └── PPT_SCRIPT.md               # 演示PPT脚本大纲
├── scripts/                        # 初始化脚本
├── vendor/                         # 图谱可视化静态资源
├── .env.example                    # 环境变量模板
├── docker-compose.yml              # Docker编排
├── Dockerfile                      # Docker构建
└── requirements.txt                # Python依赖
```

## 📖 配套文档

- [🏛️ 系统架构文档](docs/ARCHITECTURE.md) — 四层架构 + Mermaid架构图 + 数据流图
- [🤖 多智能体协作设计](docs/AGENTDESIGN.md) — 7个Agent详细设计 + 编排策略 + 事件协议
- [🐳 部署说明](docs/DEPLOYMENT.md) — 手动部署 + Docker一键部署
- [📊 演示PPT脚本](docs/PPT_SCRIPT.md) — PPT脚本 + 演讲要点

## 🏗️ 系统架构

```
┌─────────────────────────────────────────────────────────┐
│                   接入层 (Frontend)                       │
│       React 18 + TypeScript + Vite + TailwindCSS         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐ │
│  │ 岗位画像  │  │ 分析工作台│  │ 匹配推荐  │  │ 学习规划  │ │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘ │
└────────────────────────┬────────────────────────────────┘
                         │ HTTP / SSE
┌────────────────────────┴────────────────────────────────┐
│                   编排层 (Orchestrator)                    │
│  ┌─────────────────────────────────────────────────────┐ │
│  │              Orchestrator 统一编排                    │ │
│  │   run_single()  run_parallel()  run_sequential()    │ │
│  └─────────────────────────────────────────────────────┘ │
│  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐           │
│  │数据采集 │ │岗位分析 │ │能力抽取 │ │图谱构建 │           │
│  │ Agent  │ │ Agent  │ │ Agent  │ │ Agent  │           │
│  └────────┘ └────────┘ └────────┘ └────────┘           │
│  ┌────────┐ ┌────────┐ ┌────────┐                      │
│  │演化分析 │ │匹配推荐 │ │报告生成 │                      │
│  │ Agent  │ │ Agent  │ │ Agent  │                      │
│  └────────┘ └────────┘ └────────┘                      │
└────────────────────────┬────────────────────────────────┘
                         │
┌────────────────────────┴────────────────────────────────┐
│                   能力层 (Services)                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐              │
│  │ DeepSeek │  │ 讯飞星火  │  │ RAG检索  │              │
│  └──────────┘  └──────────┘  └──────────┘              │
└────────────────────────┬────────────────────────────────┘
                         │
┌────────────────────────┴────────────────────────────────┐
│                   数据层 (Data)                           │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐              │
│  │  SQLite  │  │  Neo4j   │  │  Redis   │              │
│  └──────────┘  └──────────┘  └──────────┘              │
└─────────────────────────────────────────────────────────┘
```

## 📄 许可证

MIT License
