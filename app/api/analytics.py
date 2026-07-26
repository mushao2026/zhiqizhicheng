"""
学情分析数据聚合 API 端点
提供学情看板、学习趋势、知识点掌握热力图等数据接口
"""
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import User
from app.api.auth import get_current_user
from app.services.learning_analytics_service import learning_analytics_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/analytics", tags=["学情分析"])


@router.get("/dashboard")
async def get_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """返回完整学情数据（答题统计、学习时长、知识点掌握、趋势、薄弱维度、路径进度等）"""
    try:
        data = await learning_analytics_service.get_user_analytics(
            user_id=current_user.id,
            db=db,
        )
        return data
    except Exception as e:
        logger.error(f"获取学情看板失败: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"获取学情看板失败: {str(e)}"
        )


@router.get("/trend")
async def get_trend(
    days: int = Query(default=30, ge=1, le=365, description="天数范围"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """学习趋势数据（最近 N 天的每日答题数和正确率）"""
    try:
        data = await learning_analytics_service.get_trend(
            user_id=current_user.id,
            db=db,
            days=days,
        )
        return data
    except Exception as e:
        logger.error(f"获取学习趋势失败: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"获取学习趋势失败: {str(e)}"
        )


@router.get("/knowledge-mastery")
async def get_knowledge_mastery(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """知识点掌握热力图数据"""
    try:
        data = await learning_analytics_service.get_knowledge_mastery(
            user_id=current_user.id,
            db=db,
        )
        return data
    except Exception as e:
        logger.error(f"获取知识点掌握数据失败: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"获取知识点掌握数据失败: {str(e)}"
        )
