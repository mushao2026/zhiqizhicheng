from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional
from app.api.auth import get_current_user
from app.models import User
from app.services.xfyun_virtual_human import xfyun_virtual_human_service

router = APIRouter(prefix="/api/virtual-human", tags=["数字人视频"])


class StartRequest(BaseModel):
    avatar_id: Optional[str] = None  # 改为可选，让用户可以不传
    width: Optional[int] = 1280
    height: Optional[int] = 720


class SayRequest(BaseModel):
    session: str
    text: str
    vcn: Optional[str] = "x3_qianxue"


class SessionRequest(BaseModel):
    session: str


@router.post("/start")
async def start_virtual_human(
    request: StartRequest,
    current_user: User = Depends(get_current_user)
):
    """
    启动数字人会话

    Returns:
        包含 session 和 stream_url 的响应
    """
    try:
        # 如果没有传 avatar_id，使用默认值（马可）
        avatar_id = request.avatar_id if request.avatar_id else "110017006"

        result = await xfyun_virtual_human_service.start(
            avatar_id=avatar_id,
            width=request.width,
            height=request.height,
            protocol="xrtc"  # 使用 xrtc 协议，适合网页播放
        )
        return result
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"启动数字人失败: {str(e)}"
        )


@router.post("/say")
async def say(
    request: SayRequest,
    current_user: User = Depends(get_current_user)
):
    """
    让数字人说话（控制时长约5秒）

    Args:
        session: 会话ID
        text: 要说的文本（建议20-30字，约5秒）
    """
    try:
        # 限制文本长度，确保时长约5秒（按正常语速，约20-30字）
        max_length = 30
        if len(request.text) > max_length:
            text = request.text[:max_length] + "..."
        else:
            text = request.text

        result = await xfyun_virtual_human_service.say(
            session=request.session,
            text=text,
            vcn=request.vcn
        )
        return result
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"数字人说话失败: {str(e)}"
        )


@router.post("/ping")
async def ping(
    request: SessionRequest,
    current_user: User = Depends(get_current_user)
):
    """
    保活心跳
    """
    try:
        result = await xfyun_virtual_human_service.ping(request.session)
        return result
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"心跳失败: {str(e)}"
        )


@router.post("/stop")
async def stop(
    request: SessionRequest,
    current_user: User = Depends(get_current_user)
):
    """
    停止数字人会话
    """
    try:
        result = await xfyun_virtual_human_service.stop(request.session)
        return result
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"停止数字人失败: {str(e)}"
        )
