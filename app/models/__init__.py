from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, Text, JSON
from sqlalchemy.sql import func
import uuid
from app.core.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    username = Column(String(50), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False)  # 'student' or 'admin'
    email = Column(String(100))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class StudentProfile(Base):
    __tablename__ = "student_profiles"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), nullable=False, index=True)
    name = Column(String(100))
    age = Column(Integer)
    grade = Column(String(20))
    school = Column(String(200))
    major = Column(String(100))
    learning_style = Column(String(50))  # 视觉/听觉/动手
    knowledge_level = Column(Integer)  # 1-10
    learning_goal = Column(Text)
    profile_data = Column(JSON)  # 扇形图数据
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class LearningPath(Base):
    __tablename__ = "learning_paths"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), nullable=False, index=True)
    title = Column(String(200))
    description = Column(Text)
    subject = Column(String(100))
    difficulty = Column(String(20))
    total_stages = Column(Integer)
    current_stage = Column(Integer, default=1)
    status = Column(String(20))  # 'active', 'completed', 'paused'
    path_data = Column(JSON)  # 路线详细数据
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class Question(Base):
    __tablename__ = "questions"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    path_id = Column(String(36), nullable=False, index=True)
    stage = Column(Integer)
    question_text = Column(Text, nullable=False)
    question_type = Column(String(20))  # 'choice', 'fill', 'essay'
    options = Column(JSON)  # 选项
    correct_answer = Column(Text)
    explanation = Column(Text)
    knowledge_points = Column(JSON)  # 改为JSON存储数组
    difficulty = Column(Integer)  # 1-5
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class AnswerRecord(Base):
    __tablename__ = "answer_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), nullable=False, index=True)
    question_id = Column(String(36), nullable=False, index=True)
    user_answer = Column(Text)
    is_correct = Column(Boolean)
    time_spent = Column(Integer)  # 秒
    attempt_count = Column(Integer, default=1)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class LearningResource(Base):
    __tablename__ = "learning_resources"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    path_id = Column(String(36), nullable=False, index=True)
    stage = Column(Integer)
    resource_type = Column(String(50))  # 'ppt', 'video', 'document', 'course_document', 'mindmap', 'questions', 'extended_reading', 'code_cases', 'assessment_report'
    title = Column(String(200))
    url = Column(Text)
    content = Column(Text)
    resource_metadata = Column(JSON)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), nullable=False, index=True)
    session_id = Column(String(36), index=True)
    role = Column(String(20))  # 'user' or 'assistant'
    content = Column(Text)
    conversation_metadata = Column(JSON)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class ReviewSchedule(Base):
    """艾宾浩斯复习调度表 —— 使用 SM-2 算法管理知识点复习计划"""
    __tablename__ = "review_schedules"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), nullable=False, index=True)
    knowledge_point = Column(String(200), nullable=False)
    question_id = Column(String(36))  # 关联原题
    ease_factor = Column(Float, default=2.5)
    interval = Column(Integer, default=1)
    repetitions = Column(Integer, default=0)
    next_review = Column(DateTime(timezone=True))
    last_review = Column(DateTime(timezone=True))
    review_count = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
