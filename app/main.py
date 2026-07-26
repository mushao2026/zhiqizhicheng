from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import Base, engine
from app.api import auth, profile, chat, paths, questions, resources, xfyun, virtual_human, video_generate, learning_resources, learning_videos, admin, agent_stream, code_sandbox, knowledge, knowledge_graph, tts, review, voice, analytics, code_review, ppt_report

# 创建数据库表
Base.metadata.create_all(bind=engine)

# 创建FastAPI应用
app = FastAPI(
    title="智启职程 API",
    description="基于多智能体协同与能力图谱动态演化的人岗匹配与学习规划系统后端API",
    version="2.0.0"
)

# 配置CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 临时使用通配符以便测试
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(chat.router)
app.include_router(paths.router)
app.include_router(questions.router)
app.include_router(resources.router)
app.include_router(xfyun.router)
app.include_router(virtual_human.router)
app.include_router(video_generate.router)
app.include_router(learning_resources.router)
app.include_router(learning_videos.router)
app.include_router(admin.router)
app.include_router(agent_stream.router)
app.include_router(code_sandbox.router)
app.include_router(knowledge.router)
app.include_router(knowledge_graph.router)
app.include_router(tts.router)
app.include_router(review.router)
app.include_router(voice.router)
app.include_router(analytics.router)
app.include_router(code_review.router)
app.include_router(ppt_report.router)

# 注册多智能体Agent（岗位能力图谱分析系统）
from app.agents.orchestrator import orchestrator
from app.agents.profile_agent import DataCollectorAgent
from app.agents.doc_agent import JobAnalysisAgent
from app.agents.mindmap_agent import SkillExtractAgent
from app.agents.question_agent import GraphBuildAgent
from app.agents.code_agent import EvolutionAgent
from app.agents.path_agent import MatchAgent
from app.agents.tutor_agent import ReportAgent

orchestrator.register(DataCollectorAgent())
orchestrator.register(JobAnalysisAgent())
orchestrator.register(SkillExtractAgent())
orchestrator.register(GraphBuildAgent())
orchestrator.register(EvolutionAgent())
orchestrator.register(MatchAgent())
orchestrator.register(ReportAgent())


@app.get("/")
async def root():
    """根路径"""
    return {
        "message": "智启职程 API — 基于多智能体协同与能力图谱动态演化的人岗匹配与学习规划系统",
        "version": "2.0.0",
        "docs": "/docs"
    }


@app.get("/health")
async def health_check():
    """健康检查"""
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.DEBUG
    )
