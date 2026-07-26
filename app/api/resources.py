from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.models import LearningResource, LearningPath, User
from app.schemas import (
    LearningResourceCreate,
    LearningResourceResponse
)
from app.api.auth import get_current_user
from app.services.deepseek import deepseek_service
from app.services.xfyun_ppt import xfyun_ppt_service

router = APIRouter(prefix="/api/resources", tags=["学习资源"])


@router.post("/generate-ppt", response_model=LearningResourceResponse)
async def generate_ppt(
    resource_data: LearningResourceCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """生成PPT大纲"""
    print("\n" + "=" * 100)
    print("[FUNCTION CALLED] generate_ppt 函数被调用了！")
    print(f"[FUNCTION CALLED] path_id: {resource_data.path_id}, stage: {resource_data.stage}")
    print("=" * 100 + "\n")

    # 获取学习路线
    path = db.query(LearningPath).filter(
        LearningPath.id == resource_data.path_id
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
            detail="无权为此学习路线生成资源"
        )

    # 获取阶段信息
    stages = path.path_data.get("stages", [])
    stage_info = None
    for stage in stages:
        if stage.get("stage_number") == resource_data.stage:
            stage_info = stage
            break

    if not stage_info:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="阶段不存在"
        )

    topic = stage_info.get("stage_name", path.subject)

    print("=" * 80)
    print(f"[RESOURCES API] 开始生成 PPT，主题: {topic}")
    print(f"[RESOURCES API] 使用服务: xfyun_ppt_service")
    print("=" * 80)

    # 调用讯飞 PPT 生成服务
    try:
        ppt_data = await xfyun_ppt_service.generate_ppt_outline(
            topic=topic,
            slides_count=10
        )

        # 调试：打印返回数据
        print(f"[DEBUG] PPT Data Type: {type(ppt_data)}")
        print(f"[DEBUG] PPT Data Keys: {list(ppt_data.keys()) if isinstance(ppt_data, dict) else 'Not a dict'}")
        print(f"[DEBUG] PPT URL: {ppt_data.get('ppt_url') if isinstance(ppt_data, dict) else 'N/A'}")

        # 确保 ppt_data 是字典类型
        if not isinstance(ppt_data, dict):
            ppt_data = {"title": topic, "content": str(ppt_data)}

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"生成PPT失败: {str(e)}"
        )

    # 保存资源
    ppt_url = ppt_data.get("ppt_url")
    print(f"[DEBUG] Saving with URL: {ppt_url}")
    print(f"[DEBUG] Saving with metadata: {ppt_data}")

    resource = LearningResource(
        path_id=resource_data.path_id,
        stage=resource_data.stage,
        resource_type="ppt",
        title=ppt_data.get("title", topic),
        url=ppt_url,  # 保存下载链接
        content=ppt_data.get("content", str(ppt_data)),
        resource_metadata=ppt_data  # 完整的元数据
    )

    print(f"[DEBUG] Resource before commit - URL: {resource.url}, Metadata: {resource.resource_metadata}")

    db.add(resource)
    db.commit()
    db.refresh(resource)

    print(f"[DEBUG] Resource after commit - URL: {resource.url}, Metadata: {resource.resource_metadata}")

    return resource


@router.get("/videos", response_model=List[dict])
async def get_video_resources(
    subject: str,
    current_user: User = Depends(get_current_user)
):
    """获取视频资源链接"""
    # 这里返回一些常见的学习视频平台链接
    video_platforms = [
        {
            "platform": "Bilibili",
            "url": f"https://search.bilibili.com/all?keyword={subject}",
            "description": f"在B站搜索{subject}相关视频"
        },
        {
            "platform": "中国大学MOOC",
            "url": f"https://www.icourse163.org/search.htm?search={subject}",
            "description": f"在中国大学MOOC搜索{subject}课程"
        },
        {
            "platform": "网易公开课",
            "url": f"https://open.163.com/search?query={subject}",
            "description": f"在网易公开课搜索{subject}课程"
        },
        {
            "platform": "腾讯课堂",
            "url": f"https://ke.qq.com/course/list?mt1001={subject}",
            "description": f"在腾讯课堂搜索{subject}课程"
        }
    ]

    return video_platforms


@router.get("/stage/{path_id}/{stage}", response_model=List[LearningResourceResponse])
async def get_stage_resources(
    path_id: str,
    stage: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """获取阶段资源"""
    # 检查路线权限
    path = db.query(LearningPath).filter(
        LearningPath.id == path_id
    ).first()

    if not path:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="学习路线不存在"
        )

    if str(path.user_id) != str(current_user.id) and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="无权访问此资源"
        )

    # 获取资源
    resources = db.query(LearningResource).filter(
        LearningResource.path_id == path_id,
        LearningResource.stage == stage
    ).all()

    return resources
