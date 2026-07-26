from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import asyncio
from datetime import datetime, UTC
from app.core.database import get_db
from app.models import Question, AnswerRecord, LearningPath, User, StudentProfile
from app.schemas import (
    QuestionCreate,
    QuestionResponse,
    QuestionWithAnswer,
    AnswerSubmit,
    AnswerRecordResponse
)
from app.api.auth import get_current_user
from app.services.deepseek import deepseek_service
from app.services.dimension_updater import dimension_updater
from app.services.email_service import email_service

router = APIRouter(prefix="/api/questions", tags=["题库"])


class WrongQuestionSummaryRequest(BaseModel):
    topic: str = "错题复盘"
    record_ids: Optional[List[str]] = None
    limit: int = 20


class SendWrongQuestionSummaryEmailRequest(WrongQuestionSummaryRequest):
    to_email: str


def _serialize_wrong_question(record: AnswerRecord, question: Question) -> Dict[str, Any]:
    return {
        "record_id": record.id,
        "question_id": question.id,
        "path_id": question.path_id,
        "stage": question.stage,
        "question_text": question.question_text,
        "question_type": question.question_type,
        "options": question.options,
        "knowledge_points": question.knowledge_points or [],
        "difficulty": question.difficulty,
        "user_answer": record.user_answer,
        "correct_answer": question.correct_answer,
        "explanation": question.explanation,
        "time_spent": record.time_spent,
        "attempt_count": record.attempt_count,
        "created_at": record.created_at
    }


def _get_wrong_question_records(
    db: Session,
    user_id: str,
    record_ids: Optional[List[str]] = None,
    limit: int = 20
) -> List[Dict[str, Any]]:
    query = db.query(AnswerRecord, Question).join(
        Question, Question.id == AnswerRecord.question_id
    ).filter(
        AnswerRecord.user_id == user_id,
        AnswerRecord.is_correct == False
    )

    if record_ids:
        query = query.filter(AnswerRecord.id.in_(record_ids))

    rows = query.order_by(AnswerRecord.created_at.desc()).all()
    records = [_serialize_wrong_question(record, question) for record, question in rows]

    if record_ids:
        order_map = {record_id: index for index, record_id in enumerate(record_ids)}
        records.sort(key=lambda item: order_map.get(item["record_id"], len(order_map)))
        return records

    safe_limit = max(1, min(limit, 50))
    return records[:safe_limit]


async def _build_wrong_question_summary_payload(
    topic: str,
    current_user: User,
    db: Session,
    record_ids: Optional[List[str]] = None,
    limit: int = 20
) -> Dict[str, Any]:
    wrong_questions = _get_wrong_question_records(
        db=db,
        user_id=current_user.id,
        record_ids=record_ids,
        limit=limit
    )

    if not wrong_questions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="当前没有可总结的错题记录"
        )

    report = await deepseek_service.generate_wrong_question_summary(
        topic=topic,
        wrong_questions=wrong_questions
    )

    if not report.get("question_reviews"):
        report["question_reviews"] = [
            {
                "question_id": item.get("question_id", ""),
                "question_text": item.get("question_text", ""),
                "user_answer": item.get("user_answer", ""),
                "correct_answer": item.get("correct_answer", ""),
                "mistake_reason": "需要回到题干关键信息和相关知识点重新建立映射。",
                "review_focus": item.get("explanation") or "先复盘解析，再补做同类型练习题。"
            }
            for item in wrong_questions[:5]
        ]

    report.setdefault("report_summary", {})
    report["report_summary"].setdefault("core_issue", "当前错题显示仍存在重复性薄弱点，需要集中复盘。")
    report["report_summary"].setdefault("accuracy_risk", "中")
    report["report_summary"].setdefault("top_weak_points", [])
    report["report_summary"].setdefault("top_mistake_patterns", [])
    report.setdefault("knowledge_breakdown", [])
    report.setdefault("study_plan", {"today": [], "this_week": [], "next_week": []})
    report["study_plan"].setdefault("today", [])
    report["study_plan"].setdefault("this_week", [])
    report["study_plan"].setdefault("next_week", [])
    report.setdefault("recommended_actions", [])

    generated_at = datetime.now(UTC).isoformat()
    payload = {
        **report,
        "type": "wrong_question_summary",
        "topic": topic,
        "total_wrong_questions": len(wrong_questions),
        "generated_at": generated_at,
    }
    payload["html_body"] = email_service.build_wrong_question_summary_html(
        payload,
        subject=f"错题学习总结 - {topic}"
    )
    return payload


@router.post("/generate", response_model=List[QuestionResponse])
async def generate_questions(
    question_data: QuestionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """生成题目"""
    # 获取学习路线
    path = db.query(LearningPath).filter(
        LearningPath.id == question_data.path_id
    ).first()

    if not path:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="学习路线不存在"
        )

    # 检查权限
    if str(path.user_id) != str(current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="无权为此学习路线生成题目"
        )

    # 获取阶段信息
    stages = path.path_data.get("stages", [])
    stage_info = None
    for stage in stages:
        if stage.get("stage_number") == question_data.stage:
            stage_info = stage
            break

    if not stage_info:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="阶段不存在"
        )

    knowledge_point = stage_info.get("learning_content", path.subject)

    # 调用DeepSeek生成题目
    try:
        questions_data = await deepseek_service.generate_questions(
            knowledge_point=knowledge_point,
            difficulty=3,
            count=question_data.count
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"生成题目失败: {str(e)}"
        )

    # 保存题目到数据库
    created_questions = []
    for q_data in questions_data:
        question = Question(
            path_id=question_data.path_id,
            stage=question_data.stage,
            question_text=q_data.get("question_text", ""),
            question_type=q_data.get("question_type", "choice"),
            options=q_data.get("options"),
            correct_answer=q_data.get("correct_answer", ""),
            explanation=q_data.get("explanation", ""),
            knowledge_points=q_data.get("knowledge_points", []),
            difficulty=q_data.get("difficulty", 3)
        )
        db.add(question)
        created_questions.append(question)

    db.commit()

    # 刷新所有题目
    for q in created_questions:
        db.refresh(q)

    return created_questions


@router.get("/stage/{path_id}/{stage}", response_model=List[QuestionResponse])
async def get_stage_questions(
    path_id: str,
    stage: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """获取阶段题目"""
    # 检查路线权限
    path = db.query(LearningPath).filter(
        LearningPath.id == path_id
    ).first()

    if not path:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="学习路线不存在"
        )

    if str(path.user_id) != str(current_user.id) and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="无权访问此题目"
        )

    # 获取题目
    questions = db.query(Question).filter(
        Question.path_id == path_id,
        Question.stage == stage
    ).all()

    return questions


@router.post("/submit", response_model=dict)
async def submit_answer(
    answer_data: AnswerSubmit,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """提交答案"""
    # 获取题目
    question = db.query(Question).filter(
        Question.id == answer_data.question_id
    ).first()

    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="题目不存在"
        )

    # 判断答案是否正确
    is_correct = answer_data.user_answer.strip().lower() == question.correct_answer.strip().lower()

    # 保存答题记录
    answer_record = AnswerRecord(
        user_id=current_user.id,
        question_id=answer_data.question_id,
        user_answer=answer_data.user_answer,
        is_correct=is_correct,
        time_spent=answer_data.time_spent,
        attempt_count=1
    )
    db.add(answer_record)

    db.commit()

    # 异步更新学生画像维度（传递必要数据，避免db session生命周期问题）
    user_id = current_user.id
    q_difficulty = question.difficulty or 3
    q_time_spent = answer_data.time_spent or 0

    async def _update_dimensions():
        from app.core.database import SessionLocal
        session = SessionLocal()
        try:
            await dimension_updater.update_after_answer(
                user_id, is_correct, q_difficulty, q_time_spent, session
            )
        finally:
            session.close()

    asyncio.create_task(_update_dimensions())

    return {
        "is_correct": is_correct,
        "correct_answer": question.correct_answer,
        "explanation": question.explanation
    }


@router.get("/wrong", response_model=List[dict])
async def get_wrong_questions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """获取错题"""
    return _get_wrong_question_records(
        db=db,
        user_id=current_user.id,
        limit=50
    )


@router.post("/review/{question_id}", response_model=dict)
async def review_wrong_question(
    question_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """错题复习分析"""
    # 获取题目
    question = db.query(Question).filter(
        Question.id == question_id
    ).first()

    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="题目不存在"
        )

    # 获取用户的错误答案
    wrong_record = db.query(AnswerRecord).filter(
        AnswerRecord.user_id == current_user.id,
        AnswerRecord.question_id == question_id,
        AnswerRecord.is_correct == False
    ).first()

    if not wrong_record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="未找到错题记录"
        )

    # 调用DeepSeek分析错题
    try:
        analysis = await deepseek_service.analyze_wrong_answer(
            question=question.question_text,
            correct_answer=question.correct_answer,
            user_answer=wrong_record.user_answer
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"分析失败: {str(e)}"
        )

    return {
        "question": question.question_text,
        "user_answer": wrong_record.user_answer,
        "correct_answer": question.correct_answer,
        "analysis": analysis
    }


@router.post("/summary-report", response_model=dict)
async def generate_wrong_question_summary(
    request: WrongQuestionSummaryRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """生成整份错题学习总结。"""
    return await _build_wrong_question_summary_payload(
        topic=request.topic.strip() or "错题复盘",
        current_user=current_user,
        db=db,
        record_ids=request.record_ids,
        limit=request.limit
    )


@router.post("/send-summary-email", response_model=dict)
async def send_wrong_question_summary_email(
    request: SendWrongQuestionSummaryEmailRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """发送错题学习总结到邮箱。"""
    report = await _build_wrong_question_summary_payload(
        topic=request.topic.strip() or "错题复盘",
        current_user=current_user,
        db=db,
        record_ids=request.record_ids,
        limit=request.limit
    )
    email_result = await email_service.send_wrong_question_summary_email(
        to_email=request.to_email,
        report_data=report,
        subject=f"错题学习总结 - {report['topic']}"
    )
    return {
        "report": report,
        "email": email_result
    }


# ===== 自适应难度引擎端点 =====
from app.services.adaptive_difficulty_service import adaptive_difficulty_service


@router.get("/adaptive-difficulty/{knowledge_point}")
async def get_adaptive_difficulty(
    knowledge_point: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """获取指定知识点的推荐难度"""
    try:
        result = adaptive_difficulty_service.calculate_optimal_difficulty(
            user_id=current_user.id,
            knowledge_point=knowledge_point,
            db=db,
        )
        return result
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"计算推荐难度失败: {str(e)}"
        )
