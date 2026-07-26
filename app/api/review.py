"""
智能错题本 + 艾宾浩斯复习 API 端点
提供 SM-2 间隔重复算法的复习调度、变式题生成能力
"""
import logging
from typing import List, Optional
from pydantic import BaseModel, Field

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import User
from app.api.auth import get_current_user
from app.services.spaced_repetition_service import spaced_repetition_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/review", tags=["错题复习"])


class ReviewSubmitRequest(BaseModel):
    """复习结果提交请求"""
    knowledge_point: str
    quality: int = Field(ge=0, le=5, description="回答质量评分 0-5，0-2为失败，3-5为成功")
    question_id: Optional[str] = None


class VariantRequest(BaseModel):
    """变式题生成请求"""
    question_id: str


@router.get("/due")
async def get_due_reviews(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """获取今日待复习的知识点"""
    try:
        results = spaced_repetition_service.get_due_reviews(db, current_user.id)
        return {
            "total_due": len(results),
            "reviews": results,
        }
    except Exception as e:
        logger.error(f"获取待复习列表失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"获取待复习列表失败: {str(e)}"
        )


@router.post("/submit")
async def submit_review(
    request: ReviewSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """提交复习结果，更新 SM-2 调度"""
    try:
        result = spaced_repetition_service.submit_review(
            db=db,
            user_id=current_user.id,
            knowledge_point=request.knowledge_point,
            quality=request.quality,
            question_id=request.question_id,
        )
        return {
            "message": "复习结果已记录",
            "schedule": result,
        }
    except Exception as e:
        logger.error(f"提交复习结果失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"提交复习结果失败: {str(e)}"
        )


@router.post("/variant")
async def generate_variant(
    request: VariantRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """根据原题生成变式题"""
    try:
        result = await spaced_repetition_service.generate_variant_question(
            db=db,
            question_id=request.question_id,
        )
        if "error" in result:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=result["error"]
            )
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"变式题生成失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"变式题生成失败: {str(e)}"
        )
