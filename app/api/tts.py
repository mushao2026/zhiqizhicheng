"""
语音合成 API 端点
提供文本转语音（TTS）能力
"""
import io
import logging

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from app.services.xfyun_tts import xfyun_tts_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/tts", tags=["语音合成"])


class SynthesizeRequest(BaseModel):
    text: str
    vcn: str = "xiaoyan"
    speed: int = 50
    volume: int = 50
    pitch: int = 50


@router.post("/synthesize")
async def synthesize(req: SynthesizeRequest):
    """将文本合成为语音，返回 PCM 音频流（支持语速、音量、音调调节）"""
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="文本不能为空")

    # 讯飞单次合成文本长度建议不超过 8000 字节
    text_bytes = req.text.encode("utf-8")
    if len(text_bytes) > 8000:
        raise HTTPException(
            status_code=400,
            detail="文本过长，请控制在 8000 字节以内",
        )

    try:
        audio_data = await xfyun_tts_service.synthesize(
            text=req.text,
            vcn=req.vcn,
            speed=req.speed,
            volume=req.volume,
            pitch=req.pitch,
        )

        if not audio_data:
            raise HTTPException(status_code=500, detail="合成结果为空")

        return StreamingResponse(
            io.BytesIO(audio_data),
            media_type="audio/pcm",
            headers={
                "Content-Disposition": "attachment; filename=tts_output.pcm",
                "X-Audio-Sample-Rate": "16000",
                "X-Audio-Bits": "16",
            },
        )

    except RuntimeError as e:
        logger.error(f"TTS 合成失败: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        logger.error(f"TTS 服务异常: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="语音合成服务内部错误")
