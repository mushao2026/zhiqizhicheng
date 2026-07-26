import asyncio
import json as _json

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import uuid4
from app.core.database import get_db, SessionLocal
from app.models import Conversation, User
from app.schemas import ConversationMessage, ConversationResponse, ChatResponse
from app.api.auth import get_current_user
from app.services.deepseek import deepseek_service
from app.services.llm_client import llm_client
from app.services.profile_service import profile_service
from app.services.memory_service import memory_service

PLANNING_SYSTEM_PROMPT = """你是一位专业的AI学习规划师，专注于为学生提供个性化学习规划和辅导。

你的核心职责：
1. **学习规划**：根据学生的目标、水平和时间，制定清晰可执行的阶段性学习计划
2. **知识辅导**：深入浅出地讲解知识点，结合学生背景调整讲解方式
3. **进度追踪**：关注学生的学习进展，及时调整规划建议
4. **激励引导**：保持积极正面的态度，帮助学生建立学习信心

回答风格要求：
- 使用清晰的结构（如分阶段、分步骤）
- 给出具体可操作的建议，而非泛泛而谈
- 对于学习路线规划，明确时间节点和里程碑
- 适时提问了解学生情况，使规划更精准

{profile_block}"""


def _build_system_prompt(user_id: str, db: Session) -> str:
    """读取学生画像，构建个性化 system prompt"""
    profile_data = profile_service.get_profile_for_prompt(user_id, db)
    profile_block = ""
    if profile_data:
        profile_block = "\n" + profile_service.build_profile_context_block(profile_data)
    return PLANNING_SYSTEM_PROMPT.format(profile_block=profile_block)

router = APIRouter(prefix="/api/chat", tags=["对话"])


@router.post("/message", response_model=ChatResponse)
async def send_message(
    message_data: ConversationMessage,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """发送消息并获取AI回复"""
    # 生成或使用现有session_id (SQLite用字符串存储UUID)
    session_id = message_data.session_id or str(uuid4())
    if not isinstance(session_id, str):
        session_id = str(session_id)

    # 保存用户消息
    user_message = Conversation(
        user_id=current_user.id,
        session_id=session_id,
        role="user",
        content=message_data.content
    )
    db.add(user_message)
    db.commit()

    # 获取历史对话
    history_records = db.query(Conversation).filter(
        Conversation.user_id == current_user.id,
        Conversation.session_id == session_id
    ).order_by(Conversation.created_at.desc()).limit(10).all()

    # 构建对话历史
    history = [
        {"role": record.role, "content": record.content}
        for record in reversed(history_records)
    ]

    # 注入学生规划 system prompt（含个人画像）
    system_prompt = _build_system_prompt(str(current_user.id), db)
    messages_with_system = [{"role": "system", "content": system_prompt}] + history[:-1]

    # 调用DeepSeek API
    try:
        ai_response = await deepseek_service.chat(
            user_message=message_data.content,
            history=messages_with_system
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"AI服务调用失败: {str(e)}"
        )

    # 保存AI回复
    assistant_message = Conversation(
        user_id=current_user.id,
        session_id=session_id,
        role="assistant",
        content=ai_response
    )
    db.add(assistant_message)
    db.commit()

    # 异步触发画像自动提取
    asyncio.create_task(
        profile_service.extract_and_update_profile(
            current_user.id,
            f"User: {message_data.content}\nAI: {ai_response}",
            db
        )
    )

    # 记忆：保存本次对话到Agent记忆
    memory_service.add_memory(
        str(current_user.id),
        "learning",
        f"学生问: {message_data.content}\nAI答: {ai_response[:200]}",
    )

    # 生成建议
    suggestions = []
    if "学习路线" in ai_response or "规划" in ai_response:
        suggestions.append("生成学习路线")
    if "练习" in ai_response or "题目" in ai_response:
        suggestions.append("开始练习")
    if "PPT" in ai_response or "课件" in ai_response:
        suggestions.append("生成PPT")

    return {
        "message": ai_response,
        "session_id": session_id,
        "suggestions": suggestions if suggestions else None
    }


@router.get("/history", response_model=List[ConversationResponse])
async def get_chat_history(
    session_id: Optional[str] = None,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """获取对话历史"""
    query = db.query(Conversation).filter(
        Conversation.user_id == current_user.id
    )

    if session_id:
        query = query.filter(Conversation.session_id == session_id)

    conversations = query.order_by(
        Conversation.created_at.desc()
    ).limit(limit).all()

    return list(reversed(conversations))


@router.post("/analyze", response_model=dict)
async def analyze_learning_needs(
    message_data: ConversationMessage,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """分析学习需求"""
    analysis_prompt = f"""分析以下学习需求，提取关键信息：
{message_data.content}

请以JSON格式返回：
{{
    "subject": "学科",
    "goal": "学习目标",
    "current_level": "当前水平(1-10)",
    "time_available": "可用时间",
    "learning_style": "学习风格",
    "key_points": ["关键点1", "关键点2"]
}}

只返回JSON，不要其他说明。"""

    try:
        response = await deepseek_service.chat(analysis_prompt)

        import json
        if "```json" in response:
            json_str = response.split("```json")[1].split("```")[0].strip()
        elif "```" in response:
            json_str = response.split("```")[1].split("```")[0].strip()
        else:
            json_str = response.strip()

        analysis = json.loads(json_str)
        return analysis
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"分析失败: {str(e)}"
        )


@router.post("/stream")
async def chat_stream(
    message_data: ConversationMessage,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """SSE 流式对话端点"""
    session_id = message_data.session_id or str(uuid4())
    if not isinstance(session_id, str):
        session_id = str(session_id)

    user_id = current_user.id
    user_content = message_data.content

    # 保存用户消息
    user_message = Conversation(
        user_id=user_id,
        session_id=session_id,
        role="user",
        content=user_content
    )
    db.add(user_message)
    db.commit()

    # 获取历史对话
    history_records = db.query(Conversation).filter(
        Conversation.user_id == user_id,
        Conversation.session_id == session_id
    ).order_by(Conversation.created_at.desc()).limit(10).all()

    history = [
        {"role": record.role, "content": record.content}
        for record in reversed(history_records)
    ]

    # 注入学生规划 system prompt（含个人画像）
    system_prompt = _build_system_prompt(str(user_id), db)
    messages_with_system = [{"role": "system", "content": system_prompt}] + history

    async def event_generator():
        full_response = []
        try:
            async for chunk in llm_client.chat_stream(messages_with_system):
                full_response.append(chunk)
                yield f"data: {_json.dumps({'content': chunk}, ensure_ascii=False)}\n\n"
        except Exception as e:
            yield f"data: {_json.dumps({'error': str(e)}, ensure_ascii=False)}\n\n"
            return

        # 流结束后保存完整回复到数据库
        complete_text = "".join(full_response)
        db_session = SessionLocal()
        try:
            assistant_message = Conversation(
                user_id=user_id,
                session_id=session_id,
                role="assistant",
                content=complete_text
            )
            db_session.add(assistant_message)
            db_session.commit()

            # 异步触发画像自动提取
            asyncio.create_task(
                profile_service.extract_and_update_profile(
                    user_id,
                    f"User: {user_content}\nAI: {complete_text}",
                    db_session
                )
            )

            # 记忆：保存本次对话到Agent记忆
            memory_service.add_memory(
                str(user_id),
                "learning",
                f"学生问: {user_content}\nAI答: {complete_text[:200]}",
            )
        finally:
            db_session.close()

        yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        }
    )
