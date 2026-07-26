from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from typing import Optional
from datetime import datetime, timedelta
from app.core.database import get_db
from app.api.auth import get_current_user
from app.models import User, StudentProfile, LearningPath, Question, AnswerRecord, Conversation, LearningResource

router = APIRouter(prefix="/api/admin", tags=["管理后台"])


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="需要管理员权限")
    return current_user


@router.get("/stats")
async def get_system_stats(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    total_users = db.query(func.count(User.id)).scalar()
    total_students = db.query(func.count(User.id)).filter(User.role == "student").scalar()
    total_admins = db.query(func.count(User.id)).filter(User.role == "admin").scalar()
    total_profiles = db.query(func.count(StudentProfile.id)).scalar()
    total_paths = db.query(func.count(LearningPath.id)).scalar()
    total_questions = db.query(func.count(Question.id)).scalar()
    total_answers = db.query(func.count(AnswerRecord.id)).scalar()
    total_resources = db.query(func.count(LearningResource.id)).scalar()
    total_conversations = db.query(func.count(Conversation.id)).scalar()
    active_paths = db.query(func.count(LearningPath.id)).filter(LearningPath.status == "active").scalar()
    correct_count = db.query(func.count(AnswerRecord.id)).filter(AnswerRecord.is_correct == True).scalar()
    accuracy = round(correct_count / total_answers * 100, 1) if total_answers > 0 else 0

    return {
        "users": {"total": total_users, "students": total_students, "admins": total_admins},
        "profiles": total_profiles,
        "learning_paths": {"total": total_paths, "active": active_paths},
        "questions": total_questions,
        "answers": {"total": total_answers, "accuracy": accuracy},
        "resources": total_resources,
        "conversations": total_conversations,
    }


@router.get("/dashboard")
async def get_dashboard(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    """综合 Dashboard 数据：学生知识掌握度、对话趋势、资源使用、学习活跃度"""

    # ---- 基础统计 ----
    total_students = db.query(func.count(User.id)).filter(User.role == "student").scalar()
    total_conversations = db.query(func.count(Conversation.id)).scalar()
    total_answers = db.query(func.count(AnswerRecord.id)).scalar()
    correct_answers = db.query(func.count(AnswerRecord.id)).filter(AnswerRecord.is_correct == True).scalar()
    total_paths = db.query(func.count(LearningPath.id)).scalar()
    active_paths = db.query(func.count(LearningPath.id)).filter(LearningPath.status == "active").scalar()

    # ---- 每个学生的知识掌握度（取前10名有画像的学生） ----
    profiles = db.query(StudentProfile).limit(10).all()
    student_knowledge = []
    for p in profiles:
        user = db.query(User).filter(User.id == p.user_id).first()
        if not user:
            continue
        ans_count = db.query(func.count(AnswerRecord.id)).filter(AnswerRecord.user_id == p.user_id).scalar()
        correct = db.query(func.count(AnswerRecord.id)).filter(
            AnswerRecord.user_id == p.user_id, AnswerRecord.is_correct == True
        ).scalar()
        conv_count = db.query(func.count(Conversation.id)).filter(Conversation.user_id == p.user_id).scalar()
        path_count = db.query(func.count(LearningPath.id)).filter(LearningPath.user_id == p.user_id).scalar()

        knowledge = round(correct / ans_count * 100) if ans_count > 0 else (
            (p.knowledge_level or 5) * 10
        )
        study_progress = min(100, path_count * 20 + (p.knowledge_level or 5) * 5)
        homework = min(100, ans_count * 10)

        student_knowledge.append({
            "name": p.name or user.username,
            "knowledge": knowledge,
            "study_progress": study_progress,
            "homework": homework,
            "conversations": conv_count,
        })

    # 没有画像时从 users 表生成占位数据
    if not student_knowledge:
        students = db.query(User).filter(User.role == "student").limit(10).all()
        for u in students:
            ans_count = db.query(func.count(AnswerRecord.id)).filter(AnswerRecord.user_id == u.id).scalar()
            correct = db.query(func.count(AnswerRecord.id)).filter(
                AnswerRecord.user_id == u.id, AnswerRecord.is_correct == True
            ).scalar()
            conv_count = db.query(func.count(Conversation.id)).filter(Conversation.user_id == u.id).scalar()
            knowledge = round(correct / ans_count * 100) if ans_count > 0 else 0
            student_knowledge.append({
                "name": u.username,
                "knowledge": knowledge,
                "study_progress": min(100, conv_count * 5),
                "homework": min(100, ans_count * 10),
                "conversations": conv_count,
            })

    # ---- 近7天对话趋势 ----
    daily_convs = []
    for i in range(6, -1, -1):
        day = datetime.now() - timedelta(days=i)
        day_start = day.replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        count = db.query(func.count(Conversation.id)).filter(
            Conversation.created_at >= day_start,
            Conversation.created_at < day_end
        ).scalar()
        daily_convs.append({"date": day.strftime("%m-%d"), "count": count})

    # ---- 资源类型分布 ----
    resource_types = db.query(
        LearningResource.resource_type, func.count(LearningResource.id)
    ).group_by(LearningResource.resource_type).all()
    resource_dist = [{"type": r[0] or "其他", "count": r[1]} for r in resource_types]

    # ---- 学习路线状态分布 ----
    path_status = db.query(
        LearningPath.status, func.count(LearningPath.id)
    ).group_by(LearningPath.status).all()
    path_dist = [{"status": p[0], "count": p[1]} for p in path_status]

    # ---- 近7天新增用户 ----
    new_users_trend = []
    for i in range(6, -1, -1):
        day = datetime.now() - timedelta(days=i)
        day_start = day.replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        count = db.query(func.count(User.id)).filter(
            User.created_at >= day_start,
            User.created_at < day_end
        ).scalar()
        new_users_trend.append({"date": day.strftime("%m-%d"), "count": count})

    return {
        "summary": {
            "total_students": total_students,
            "total_conversations": total_conversations,
            "total_answers": total_answers,
            "accuracy": round(correct_answers / total_answers * 100, 1) if total_answers > 0 else 0,
            "total_paths": total_paths,
            "active_paths": active_paths,
        },
        "student_knowledge": student_knowledge,
        "daily_conversations": daily_convs,
        "resource_distribution": resource_dist,
        "path_distribution": path_dist,
        "new_users_trend": new_users_trend,
    }


@router.get("/users")
async def list_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    role: Optional[str] = None,
    keyword: Optional[str] = None,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    query = db.query(User)
    if role:
        query = query.filter(User.role == role)
    if keyword:
        query = query.filter((User.username.contains(keyword)) | (User.email.contains(keyword)))

    total = query.count()
    users = query.order_by(User.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()

    user_list = []
    for u in users:
        profile = db.query(StudentProfile).filter(StudentProfile.user_id == u.id).first()
        path_count = db.query(func.count(LearningPath.id)).filter(LearningPath.user_id == u.id).scalar()
        answer_count = db.query(func.count(AnswerRecord.id)).filter(AnswerRecord.user_id == u.id).scalar()
        conv_count = db.query(func.count(Conversation.id)).filter(Conversation.user_id == u.id).scalar()
        correct = db.query(func.count(AnswerRecord.id)).filter(
            AnswerRecord.user_id == u.id, AnswerRecord.is_correct == True
        ).scalar()
        accuracy = round(correct / answer_count * 100, 1) if answer_count > 0 else 0

        user_list.append({
            "id": u.id,
            "username": u.username,
            "email": u.email,
            "role": u.role,
            "created_at": u.created_at.isoformat() if u.created_at else None,
            "profile_name": profile.name if profile else None,
            "major": profile.major if profile else None,
            "knowledge_level": profile.knowledge_level if profile else None,
            "path_count": path_count,
            "answer_count": answer_count,
            "conv_count": conv_count,
            "accuracy": accuracy,
        })

    return {"total": total, "page": page, "page_size": page_size, "users": user_list}


@router.get("/users/{user_id}")
async def get_user_detail(user_id: str, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")

    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user_id).first()
    paths = db.query(LearningPath).filter(LearningPath.user_id == user_id).all()
    answer_count = db.query(func.count(AnswerRecord.id)).filter(AnswerRecord.user_id == user_id).scalar()
    correct_count = db.query(func.count(AnswerRecord.id)).filter(
        AnswerRecord.user_id == user_id, AnswerRecord.is_correct == True
    ).scalar()
    conv_count = db.query(func.count(Conversation.id)).filter(Conversation.user_id == user_id).scalar()
    resource_count = db.query(func.count(LearningResource.id)).filter(
        LearningResource.path_id.in_([p.id for p in paths])
    ).scalar() if paths else 0

    # 近7天对话
    daily_convs = []
    for i in range(6, -1, -1):
        day = datetime.now() - timedelta(days=i)
        day_start = day.replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        count = db.query(func.count(Conversation.id)).filter(
            Conversation.user_id == user_id,
            Conversation.created_at >= day_start,
            Conversation.created_at < day_end
        ).scalar()
        daily_convs.append({"date": day.strftime("%m-%d"), "count": count})

    return {
        "user": {
            "id": user.id, "username": user.username,
            "email": user.email, "role": user.role,
            "created_at": user.created_at.isoformat() if user.created_at else None,
        },
        "profile": {
            "name": profile.name, "grade": profile.grade,
            "school": profile.school, "major": profile.major,
            "learning_style": profile.learning_style,
            "knowledge_level": profile.knowledge_level,
            "learning_goal": profile.learning_goal,
        } if profile else None,
        "learning_paths": [{
            "id": p.id, "title": p.title, "subject": p.subject,
            "status": p.status, "current_stage": p.current_stage, "total_stages": p.total_stages,
        } for p in paths],
        "stats": {
            "answer_count": answer_count, "correct_count": correct_count,
            "accuracy": round(correct_count / answer_count * 100, 1) if answer_count > 0 else 0,
            "resource_count": resource_count, "conv_count": conv_count,
        },
        "daily_conversations": daily_convs,
    }


@router.put("/users/{user_id}/role")
async def update_user_role(
    user_id: str, new_role: str = Query(...),
    admin: User = Depends(require_admin), db: Session = Depends(get_db)
):
    if new_role not in ("student", "admin"):
        raise HTTPException(status_code=400, detail="角色只能是 student 或 admin")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")
    if user.id == admin.id:
        raise HTTPException(status_code=400, detail="不能修改自己的角色")
    user.role = new_role
    db.commit()
    return {"message": f"已将用户 {user.username} 的角色修改为 {new_role}"}
