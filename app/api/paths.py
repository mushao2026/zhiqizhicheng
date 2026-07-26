from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.models import LearningPath, User, StudentProfile
from app.schemas import (
    LearningPathCreate,
    LearningPathResponse
)
from app.api.auth import get_current_user
from app.services.deepseek import deepseek_service

router = APIRouter(prefix="/api/path", tags=["学习路线"])


@router.post("/generate", response_model=LearningPathResponse)
async def generate_learning_path(
    path_data: LearningPathCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """生成学习路线"""
    # 获取学生画像
    profile = db.query(StudentProfile).filter(
        StudentProfile.user_id == current_user.id
    ).first()

    learning_style = profile.learning_style if profile else path_data.learning_style

    # 调用DeepSeek生成路线
    try:
        path_info = await deepseek_service.generate_learning_path(
            learning_goal=path_data.learning_goal,
            current_level=path_data.current_level,
            learning_style=learning_style
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"生成学习路线失败: {str(e)}"
        )

    # 创建学习路线记录
    new_path = LearningPath(
        user_id=current_user.id,
        title=path_info.get("title", f"{path_data.subject}学习路线"),
        description=path_info.get("description", ""),
        subject=path_data.subject,
        difficulty=path_info.get("difficulty", "中级"),
        total_stages=path_info.get("total_stages", 5),
        current_stage=1,
        status="active",
        path_data=path_info
    )

    db.add(new_path)
    db.commit()
    db.refresh(new_path)

    return new_path


@router.get("/{path_id}", response_model=LearningPathResponse)
async def get_learning_path(
    path_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """获取学习路线详情"""
    path = db.query(LearningPath).filter(
        LearningPath.id == path_id
    ).first()

    if not path:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="学习路线不存在"
        )

    # 检查权限
    if str(path.user_id) != str(current_user.id) and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="无权访问此学习路线"
        )

    return path


@router.put("/{path_id}/progress", response_model=LearningPathResponse)
async def update_progress(
    path_id: str,
    stage: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """更新学习进度"""
    path = db.query(LearningPath).filter(
        LearningPath.id == path_id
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
            detail="无权修改此学习路线"
        )

    # 更新进度
    path.current_stage = stage

    # 如果完成所有阶段，更新状态
    if stage >= path.total_stages:
        path.status = "completed"

    # 更新学生画像
    profile = db.query(StudentProfile).filter(
        StudentProfile.user_id == current_user.id
    ).first()

    if profile and profile.profile_data:
        # 根据进度更新画像数据
        progress_rate = (stage / path.total_stages) * 100
        dimensions = profile.profile_data.get("dimensions", [])

        for dim in dimensions:
            if dim["name"] == "学习效率":
                dim["value"] = min(100, dim["value"] + 2)
            elif dim["name"] == "进步速度":
                dim["value"] = min(100, progress_rate * 0.8)

        profile.profile_data = {"dimensions": dimensions}

    db.commit()
    db.refresh(path)

    return path


@router.get("/user/{user_id}", response_model=List[LearningPathResponse])
async def get_user_paths(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """获取用户所有学习路线"""
    # 检查权限
    if str(current_user.id) != user_id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="无权访问此用户的学习路线"
        )

    paths = db.query(LearningPath).filter(
        LearningPath.user_id == user_id
    ).order_by(LearningPath.created_at.desc()).all()

    return paths
