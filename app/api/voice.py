"""
语音识别 API 端点
提供音频转文字（STT）能力，使用讯飞语音听写服务
"""
import logging
from pydantic import BaseModel

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import User
from app.api.auth import get_current_user
from app.services.stt_service import xfyun_stt_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/voice", tags=["语音识别"])


class VoiceRecognizeRequest(BaseModel):
    """语音识别请求"""
    audio: str  # 音频 base64 编码
    format: str = "wav"  # 音频格式


@router.post("/recognize")
async def recognize_audio(
    request: VoiceRecognizeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """接收音频 base64，返回识别文字"""
    if not request.audio:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="音频数据不能为空"
        )

    try:
        text = await xfyun_stt_service.recognize(
            audio_base64=request.audio,
            audio_format=request.format,
        )
        return {
            "text": text,
            "format": request.format,
        }
    except RuntimeError as e:
        logger.error(f"语音识别失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )
    except Exception as e:
        logger.error(f"语音识别服务异常: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="语音识别服务内部错误"
        )
