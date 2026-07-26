from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import List, Dict, Optional
from app.api.auth import get_current_user
from app.models import User
from app.services.xfyun import xfyun_service

router = APIRouter(prefix="/api/xfyun", tags=["讯飞AI"])


class XfyunChatRequest(BaseModel):
    question: str
    history: Optional[List[Dict[str, str]]] = None


class XfyunChatResponse(BaseModel):
    success: bool
    answer: str
    message: Optional[str] = None


@router.post("/chat", response_model=XfyunChatResponse)
async def xfyun_chat(
    request: XfyunChatRequest,
    current_user: User = Depends(get_current_user)
):
    """
    讯飞星火大模型对话接口

    Args:
        request: 包含问题和历史记录的请求体
        current_user: 当前登录用户

    Returns:
        包含AI回答的响应
    """
    try:
        # 调用讯飞服务
        answer = await xfyun_service.chat(
            question=request.question,
            history=request.history
        )

        return XfyunChatResponse(
            success=True,
            answer=answer,
            message="对话成功"
        )

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"讯飞AI调用失败: {str(e)}"
        )
