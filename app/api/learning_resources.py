"""
多类型学习资源API
支持：课程文档、思维导图、练习题(多类型)、拓展阅读、代码实操案例(5+种)、学习评估报告
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from app.core.database import get_db
from app.models import LearningResource, LearningPath, User
from app.api.auth import get_current_user
from app.services.learning_resource_generator import resource_generator
from app.services.email_service import email_service

router = APIRouter(prefix="/api/learning-resources", tags=["多类型学习资源"])


class CourseDocRequest(BaseModel):
    topic: str
    knowledge_level: int = 5
    learning_style: str = "综合"


class MindMapRequest(BaseModel):
    topic: str
    depth: int = 3


class QuestionsRequest(BaseModel):
    topic: str
    difficulty: int = 3
    count: int = 10
    question_types: Optional[List[str]] = None


class ExtendedReadingRequest(BaseModel):
    topic: str
    count: int = 5


class CodeCasesRequest(BaseModel):
    topic: str
    language: str = "python"
    count: int = 5
    case_types: Optional[List[str]] = None


class AssessmentRequest(BaseModel):
    topic: str
    path_id: Optional[str] = None
    user_answers: List[dict]


class GenerateAllRequest(BaseModel):
    topic: str
    knowledge_level: int = 5
    learning_style: str = "综合"
    question_count: int = 10
    code_language: str = "python"
    path_id: Optional[str] = None
    stage: Optional[int] = None
    save_resources: bool = True


class SendReportEmailRequest(BaseModel):
    to_email: str
    topic: str
    path_id: Optional[str] = None
    user_answers: List[dict]


# ============ 1. 课程文档 ============

@router.post("/course-document")
async def generate_course_document(
    request: CourseDocRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """生成专业课程讲解文档"""
    try:
        result = await resource_generator.generate_course_document(
            topic=request.topic,
            knowledge_level=request.knowledge_level,
            learning_style=request.learning_style
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"生成课程文档失败: {str(e)}")


# ============ 2. 思维导图 ============

@router.post("/mindmap")
async def generate_mindmap(
    request: MindMapRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """生成知识思维导图（Markdown 格式，用于 Markmap 渲染）"""
    try:
        result = await resource_generator.generate_mindmap(
            topic=request.topic,
            depth=request.depth
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"生成思维导图失败: {str(e)}")


@router.post("/kity-mindmap")
async def generate_kity_mindmap(
    request: MindMapRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """生成 KityMinder 兼容的结构化思维导图（前端可交互渲染）"""
    try:
        result = await resource_generator.generate_kity_mindmap(
            topic=request.topic,
            depth=request.depth,
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"生成思维导图失败: {str(e)}")


# ============ 3. 练习题（多类型）============

@router.post("/questions")
async def generate_questions(
    request: QuestionsRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """生成多种类型练习题"""
    try:
        result = await resource_generator.generate_questions(
            topic=request.topic,
            difficulty=request.difficulty,
            count=request.count,
            question_types=request.question_types
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"生成练习题失败: {str(e)}")


# ============ 4. 拓展阅读 ============

@router.post("/extended-reading")
async def generate_extended_reading(
    request: ExtendedReadingRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """生成拓展阅读材料"""
    try:
        result = await resource_generator.generate_extended_reading(
            topic=request.topic,
            count=request.count
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"生成拓展阅读失败: {str(e)}")


# ============ 5. 代码实操案例 ============

@router.post("/code-cases")
async def generate_code_cases(
    request: CodeCasesRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """生成代码实操案例（至少5种类型）"""
    try:
        result = await resource_generator.generate_code_cases(
            topic=request.topic,
            language=request.language,
            count=request.count,
            case_types=request.case_types
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"生成代码案例失败: {str(e)}")


# ============ 6. 学习评估报告 ============

@router.post("/assessment-report")
async def generate_assessment_report(
    request: AssessmentRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """生成学习评估与提升报告"""
    try:
        result = await resource_generator.generate_assessment_report(
            user_answers=request.user_answers,
            topic=request.topic
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"生成评估报告失败: {str(e)}")


# ============ 7. 一键生成所有资源 ============

@router.post("/generate-all")
async def generate_all_resources(
    request: GenerateAllRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """一键生成所有类型的学习资源"""
    try:
        result = await resource_generator.generate_all_resources(
            topic=request.topic,
            knowledge_level=request.knowledge_level,
            learning_style=request.learning_style,
            question_count=request.question_count,
            code_language=request.code_language
        )

        # 如果需要保存资源到数据库
        if request.save_resources and request.path_id:
            for resource_type, data in result.get("resources", {}).items():
                if "error" in data:
                    continue
                try:
                    import json
                    resource = LearningResource(
                        path_id=request.path_id,
                        stage=request.stage or 1,
                        resource_type=resource_type,
                        title=f"{request.topic} - {resource_type}",
                        content=json.dumps(data, ensure_ascii=False),
                        resource_metadata=data
                    )
                    db.add(resource)
                except Exception:
                    pass
            db.commit()

        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"生成资源失败: {str(e)}")


# ============ 8. 发送报告到QQ邮箱 ============

@router.post("/send-report-email")
async def send_report_email(
    request: SendReportEmailRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """生成评估报告并发送到QQ邮箱"""
    try:
        # 先生成评估报告
        report = await resource_generator.generate_assessment_report(
            user_answers=request.user_answers,
            topic=request.topic
        )

        # 发送邮件
        email_result = await email_service.send_report_email(
            to_email=request.to_email,
            report_data=report,
            subject=f"学习评估报告 - {request.topic}"
        )

        return {
            "report": report,
            "email": email_result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"发送报告邮件失败: {str(e)}")


# ============ 9. 获取资源类型列表 ============

@router.get("/types")
async def get_resource_types():
    """获取支持的所有资源类型"""
    return {
        "resource_types": [
            {
                "type": "course_document",
                "name": "课程讲解文档",
                "description": "结构化的专业课程文档，包含概念讲解、重点剖析、实践应用等",
                "icon": "📖"
            },
            {
                "type": "mindmap",
                "name": "知识思维导图",
                "description": "Markdown层级结构，可渲染为可视化思维导图",
                "icon": "🧠"
            },
            {
                "type": "questions",
                "name": "练习题",
                "description": "选择题、填空题、简答题、判断题、编程题等多种题型",
                "icon": "📝"
            },
            {
                "type": "extended_reading",
                "name": "拓展阅读材料",
                "description": "经典理论、前沿研究、实践案例、工具教程等推荐阅读",
                "icon": "📚"
            },
            {
                "type": "code_cases",
                "name": "代码实操案例",
                "description": "基础语法、算法实现、小型项目、调试案例、性能优化、系统集成等6+种类型",
                "icon": "💻"
            },
            {
                "type": "assessment_report",
                "name": "学习评估报告",
                "description": "6维能力分析、提升计划、学习建议、资源推荐",
                "icon": "📊"
            }
        ],
        "code_case_types": [
            {"type": "basic_syntax", "name": "基础语法示例"},
            {"type": "algorithm", "name": "算法实现"},
            {"type": "project", "name": "小型项目"},
            {"type": "debugging", "name": "调试案例"},
            {"type": "optimization", "name": "性能优化"},
            {"type": "integration", "name": "系统集成"}
        ],
        "question_types": [
            {"type": "choice", "name": "选择题"},
            {"type": "fill", "name": "填空题"},
            {"type": "essay", "name": "简答题"},
            {"type": "true_false", "name": "判断题"},
            {"type": "programming", "name": "编程题"}
        ]
    }
