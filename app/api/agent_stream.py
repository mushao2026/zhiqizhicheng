"""
多Agent流式协作接口 - SSE端点
通过 Server-Sent Events 实时推送 Agent 协作过程
"""

import json
from typing import AsyncGenerator

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.agents.context import SharedContext
from app.agents.orchestrator import orchestrator
from app.api.auth import get_current_user
from app.core.database import get_db
from app.models import StudentProfile, User

router = APIRouter(prefix="/api/agent", tags=["多Agent流式接口"])

# resource_type -> agent_name 映射（支持单资源类型路由到对应Agent）
AGENT_MAP = {
    "document": "doc_agent",
    "mindmap": "mindmap_agent",
    "questions": "question_agent",
    "code": "code_agent",
    "path": "path_agent",
}


class GenerateRequest(BaseModel):
    """资源生成请求体"""
    topic: str = Field(..., description="学习主题")
    resource_type: str = Field(
        default="all",
        description="资源类型: all / document / mindmap / questions / code / path",
    )
    knowledge_level: int = Field(default=5, ge=1, le=10, description="知识水平 1-10")
    learning_style: str = Field(default="综合", description="学习风格")


def _build_context(
    user: User,
    profile: StudentProfile | None,
    req: GenerateRequest,
) -> SharedContext:
    """从数据库用户信息和请求参数构建 SharedContext"""
    student_profile = None
    if profile:
        student_profile = {
            "name": profile.name,
            "age": profile.age,
            "grade": profile.grade,
            "school": profile.school,
            "major": profile.major,
            "learning_style": profile.learning_style,
            "knowledge_level": profile.knowledge_level,
            "learning_goal": profile.learning_goal,
            "profile_data": profile.profile_data,
        }

    return SharedContext(
        user_id=str(user.id),
        topic=req.topic,
        student_profile=student_profile,
        knowledge_level=req.knowledge_level,
        learning_style=req.learning_style,
    )


async def _sse_event_generator(event_stream) -> AsyncGenerator[str, None]:
    """将AgentEvent流转为SSE文本流，同时收集各Agent完成结果用于最终汇总"""
    results: dict = {}

    async for event in event_stream:
        event_dict = event.to_dict()

        # 收集 agent 完成后的结果
        if event_dict.get("event") == "agent_complete":
            agent_name = event_dict.get("agent", "")
            if agent_name and event_dict.get("data"):
                results[agent_name] = event_dict["data"]

        yield f"data: {json.dumps(event_dict, ensure_ascii=False)}\n\n"

    # 发送最终完成事件，汇总所有结果
    complete_event = {
        "event": "orchestration_complete",
        "agent": "orchestrator",
        "data": results,
        "message": "所有Agent任务已完成",
    }
    yield f"data: {json.dumps(complete_event, ensure_ascii=False)}\n\n"


@router.post("/generate")
async def generate_resources(
    req: GenerateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """SSE流式接口：多Agent协作生成学习资源，实时推送Agent工作过程"""
    # 读取当前用户的 StudentProfile
    profile = db.query(StudentProfile).filter(
        StudentProfile.user_id == current_user.id
    ).first()

    context = _build_context(current_user, profile, req)

    async def event_generator() -> AsyncGenerator[str, None]:
        # 第一步：串行执行画像分析Agent，构建个性化上下文
        async for event in orchestrator.run_single(
            agent_name="profile_agent",
            task=f"分析学生画像，为主题「{req.topic}」生成个性化学习建议",
            context=context,
        ):
            yield f"data: {json.dumps(event.to_dict(), ensure_ascii=False)}\n\n"

        # 第二步：根据resource_type决定并行或单Agent执行
        if req.resource_type == "all":
            # 并行执行四个Agent，事件流实时推送前端
            tasks = [
                {"agent": "doc_agent", "task": f"为「{req.topic}」生成课程文档"},
                {"agent": "mindmap_agent", "task": f"为「{req.topic}」生成思维导图"},
                {"agent": "question_agent", "task": f"为「{req.topic}」生成练习题目"},
                {"agent": "code_agent", "task": f"为「{req.topic}」生成代码案例"},
            ]
            async for event in orchestrator.run_parallel(tasks, context):
                yield f"data: {json.dumps(event.to_dict(), ensure_ascii=False)}\n\n"
        else:
            # 单个执行对应的 agent
            agent_name = AGENT_MAP.get(req.resource_type)
            if not agent_name:
                error_event = {
                    "event": "error",
                    "agent": "orchestrator",
                    "data": None,
                    "message": f"不支持的资源类型: {req.resource_type}",
                }
                yield f"data: {json.dumps(error_event, ensure_ascii=False)}\n\n"
                return

            task_desc = f"为「{req.topic}」生成{_type_label(req.resource_type)}"
            async for event in orchestrator.run_single(agent_name, task_desc, context):
                yield f"data: {json.dumps(event.to_dict(), ensure_ascii=False)}\n\n"

        # 收集结果并发送完成事件
        results = {}
        for agent_name, result in context.results.items():
            results[agent_name] = result

        complete_event = {
            "event": "orchestration_complete",
            "agent": "orchestrator",
            "data": results,
            "message": "所有Agent任务已完成",
        }
        yield f"data: {json.dumps(complete_event, ensure_ascii=False)}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",       # 禁用缓存，保证实时性
            "Connection": "keep-alive",         # 长连接
            "X-Accel-Buffering": "no",          # 禁用Nginx缓冲
        },
    )


@router.get("/agents")
async def list_agents():
    """获取所有已注册 Agent 的名称和状态列表"""
    return {"agents": orchestrator.list_agents()}


def _type_label(resource_type: str) -> str:
    """资源类型中文标签"""
    labels = {
        "document": "课程文档",
        "mindmap": "思维导图",
        "questions": "练习题目",
        "code": "代码案例",
        "path": "学习路径",
    }
    return labels.get(resource_type, resource_type)
