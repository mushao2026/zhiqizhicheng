"""
AI 代码审查 API 端点
提供代码多维度审查评分能力（正确性、代码风格、时间/空间复杂度）
"""
import logging
from pydantic import BaseModel
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import User, Question
from app.api.auth import get_current_user
from app.services.code_review_service import code_review_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/code-review", tags=["代码审查"])


class CodeReviewRequest(BaseModel):
    """代码审查请求"""
    code: str
    language: str = "python"
    question_id: Optional[str] = None


@router.post("/analyze")
async def analyze_code(
    request: CodeReviewRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """提交代码获取 AI 审查结果"""
    if not request.code.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="代码不能为空"
        )

    # 如果提供了 question_id，获取题目上下文
    question_context = ""
    if request.question_id:
        question = db.query(Question).filter(Question.id == request.question_id).first()
        if question:
            question_context = f"题目：{question.question_text}\n正确答案：{question.correct_answer}\n知识点：{question.knowledge_points}"

    try:
        result = await code_review_service.review_code(
            code=request.code,
            language=request.language,
            question_context=question_context,
        )
        return result
    except Exception as e:
        logger.error(f"代码审查失败: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"代码审查失败: {str(e)}"
        )
