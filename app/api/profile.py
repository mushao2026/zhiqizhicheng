from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.models import StudentProfile, User
from app.schemas import (
    StudentProfileCreate,
    StudentProfileUpdate,
    StudentProfileResponse,
    ProfileDimension
)
from app.api.auth import get_current_user

router = APIRouter(prefix="/api/profile", tags=["学生画像"])


@router.post("/create", response_model=StudentProfileResponse)
async def create_profile(
    profile_data: StudentProfileCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """创建学生画像"""
    # 检查是否已存在画像
    existing_profile = db.query(StudentProfile).filter(
        StudentProfile.user_id == current_user.id
    ).first()

    if existing_profile:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="学生画像已存在，请使用更新接口"
        )

    # 初始化画像数据
    initial_profile_data = {
        "dimensions": [
            {"name": "知识掌握", "value": profile_data.knowledge_level * 10 if profile_data.knowledge_level else 50, "max": 100},
            {"name": "学习态度", "value": 50, "max": 100},
            {"name": "实践能力", "value": 50, "max": 100},
            {"name": "理解深度", "value": 50, "max": 100},
            {"name": "学习效率", "value": 50, "max": 100},
            {"name": "进步速度", "value": 50, "max": 100}
        ]
    }

    # 创建画像
    new_profile = StudentProfile(
        user_id=current_user.id,
        name=profile_data.name,
        age=profile_data.age,
        grade=profile_data.grade,
        school=profile_data.school,
        major=profile_data.major,
        learning_style=profile_data.learning_style,
        knowledge_level=profile_data.knowledge_level,
        learning_goal=profile_data.learning_goal,
        profile_data=initial_profile_data
    )

    db.add(new_profile)
    db.commit()
    db.refresh(new_profile)

    return new_profile


@router.get("/{user_id}", response_model=StudentProfileResponse)
async def get_profile(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """获取学生画像"""
    # 检查权限：只能查看自己的画像或管理员可以查看所有
    if str(current_user.id) != user_id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="无权访问此画像"
        )

    profile = db.query(StudentProfile).filter(
        StudentProfile.user_id == user_id
    ).first()

    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="画像不存在"
        )

    return profile


@router.put("/{user_id}", response_model=StudentProfileResponse)
async def update_profile(
    user_id: str,
    profile_data: StudentProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """更新学生画像"""
    # 检查权限
    if str(current_user.id) != user_id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="无权修改此画像"
        )

    profile = db.query(StudentProfile).filter(
        StudentProfile.user_id == user_id
    ).first()

    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="画像不存在"
        )

    # 更新字段
    update_data = profile_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        if field == "profile_data":
            continue  # profile_data 单独处理
        setattr(profile, field, value)

    if profile_data.profile_data is not None:
        profile.profile_data = profile_data.profile_data

    db.commit()
    db.refresh(profile)

    return profile


@router.get("/{user_id}/chart", response_model=dict)
async def get_profile_chart(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """获取学生画像扇形图数据"""
    # 检查权限
    if str(current_user.id) != user_id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="无权访问此画像"
        )

    profile = db.query(StudentProfile).filter(
        StudentProfile.user_id == user_id
    ).first()

    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="画像不存在"
        )

    return profile.profile_data or {"dimensions": []}
