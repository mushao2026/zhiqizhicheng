"""
学习报告 PPT 导出 API 端点
聚合学情数据 + 学习路径 + 错题分析，调用讯飞 PPT 服务生成报告
"""
import logging
from typing import Optional
from pydantic import BaseModel

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import User
from app.api.auth import get_current_user
from app.services.learning_analytics_service import learning_analytics_service
from app.services.xfyun_ppt import xfyun_ppt_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/ppt-report", tags=["PPT报告"])


class PPTReportRequest(BaseModel):
    """PPT报告生成请求"""
    title: Optional[str] = None
    focus: Optional[str] = None  # 重点关注方向


@router.post("/generate")
async def generate_ppt_report(
    request: PPTReportRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """生成学习报告PPT"""
    try:
        # 1. 聚合学情数据
        analytics = await learning_analytics_service.get_user_analytics(
            user_id=current_user.id,
            db=db,
        )

        # 2. 构建 PPT 主题
        answer_stats = analytics.get("answer_stats", {})
        knowledge_mastery = analytics.get("knowledge_mastery", [])
        weak_dimensions = analytics.get("weak_dimensions", [])
        path_progress = analytics.get("path_progress", [])

        title = request.title or f"{current_user.username} 学习报告"

        # 构建详细查询描述，让讯飞 PPT 服务生成更精准的内容
        accuracy = answer_stats.get("accuracy", 0)
        total_q = answer_stats.get("total_questions", 0)
        weak_points = [dim["name"] for dim in weak_dimensions if dim.get("level") == "薄弱"]
        paths_count = len(path_progress)

        focus_section = f"特别关注：{request.focus}。" if request.focus else ""

        query = (
            f"生成一份'{title}'的中文PPT报告，内容要求：\n"
            f"1. 学习概览：共答 {total_q} 题，正确率 {accuracy}%\n"
            f"2. 薄弱环节：{', '.join(weak_points) if weak_points else '无明显薄弱环节'}\n"
            f"3. 学习路径：共 {paths_count} 条学习路线\n"
            f"4. 知识点掌握情况分析\n"
            f"5. 改进建议和学习计划\n"
            f"{focus_section}"
            f"适合教学使用，结构清晰，10页左右。"
        )

        # 3. 调用讯飞 PPT 服务
        ppt_result = await xfyun_ppt_service.generate_ppt_outline(
            topic=query,
            slides_count=10,
        )

        return {
            "status": "success",
            "ppt": ppt_result,
            "analytics_summary": {
                "accuracy": accuracy,
                "total_questions": total_q,
                "weak_points": weak_points,
                "paths_count": paths_count,
            },
        }

    except Exception as e:
        logger.error(f"PPT报告生成失败: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"PPT报告生成失败: {str(e)}"
        )
