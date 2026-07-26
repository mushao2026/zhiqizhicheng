from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime


# User Schemas
class UserBase(BaseModel):
    username: str
    email: Optional[EmailStr] = None
    role: str = "student"


class UserCreate(UserBase):
    password: str


class UserLogin(BaseModel):
    username: str
    password: str


class UserResponse(UserBase):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# Student Profile Schemas
class StudentProfileBase(BaseModel):
    name: Optional[str] = None
    age: Optional[int] = None
    grade: Optional[str] = None
    school: Optional[str] = None
    major: Optional[str] = None
    learning_style: Optional[str] = None
    knowledge_level: Optional[int] = Field(None, ge=1, le=10)
    learning_goal: Optional[str] = None


class StudentProfileCreate(StudentProfileBase):
    pass


class StudentProfileUpdate(StudentProfileBase):
    profile_data: Optional[Dict[str, Any]] = None


class ProfileDimension(BaseModel):
    name: str
    value: float
    max: float = 100.0


class StudentProfileResponse(StudentProfileBase):
    id: str
    user_id: str
    profile_data: Optional[Dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Learning Path Schemas
class LearningPathBase(BaseModel):
    title: str
    description: Optional[str] = None
    subject: str
    difficulty: str


class LearningPathCreate(BaseModel):
    learning_goal: str
    subject: str
    current_level: int = Field(ge=1, le=10)
    learning_style: Optional[str] = None


class LearningPathResponse(LearningPathBase):
    id: str
    user_id: str
    total_stages: int
    current_stage: int
    status: str
    path_data: Optional[Dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Question Schemas
class QuestionBase(BaseModel):
    question_text: str
    question_type: str
    options: Optional[Dict[str, Any]] = None
    explanation: Optional[str] = None
    knowledge_points: Optional[List[str]] = None
    difficulty: int = Field(ge=1, le=5)


class QuestionCreate(BaseModel):
    path_id: str
    stage: int
    count: int = 5


class QuestionResponse(QuestionBase):
    id: str
    path_id: str
    stage: int
    created_at: datetime

    class Config:
        from_attributes = True


class QuestionWithAnswer(QuestionResponse):
    correct_answer: str


# Answer Record Schemas
class AnswerSubmit(BaseModel):
    question_id: str
    user_answer: str
    time_spent: int


class AnswerRecordResponse(BaseModel):
    id: str
    user_id: str
    question_id: str
    user_answer: str
    is_correct: bool
    time_spent: int
    attempt_count: int
    created_at: datetime

    class Config:
        from_attributes = True


# Learning Resource Schemas
class LearningResourceBase(BaseModel):
    resource_type: str
    title: str
    url: Optional[str] = None
    content: Optional[str] = None


class LearningResourceCreate(BaseModel):
    path_id: str
    stage: int
    resource_type: str


class LearningResourceResponse(LearningResourceBase):
    id: str
    path_id: str
    stage: int
    resource_metadata: Optional[Dict[str, Any]] = None
    created_at: datetime

    class Config:
        from_attributes = True


# Conversation Schemas
class ConversationMessage(BaseModel):
    content: str
    session_id: Optional[str] = None


class ConversationResponse(BaseModel):
    id: str
    user_id: str
    session_id: str
    role: str
    content: str
    conversation_metadata: Optional[Dict[str, Any]] = None
    created_at: datetime

    class Config:
        from_attributes = True


class ChatResponse(BaseModel):
    message: str
    session_id: str
    suggestions: Optional[List[str]] = None
