import base64
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional
from app.api.auth import get_current_user
from app.models import User
from app.services.xfyun_video_generate import xfyun_video_generate_service
from app.services.deepseek import deepseek_service

router = APIRouter(prefix="/api/video-generate", tags=["视频生成"])


def _normalize_payload(result: dict) -> dict:
    """将讯飞返回的 payload 标准化，解码 Base64 字段"""
    payload = result.get("payload")
    if not payload:
        return result

    video = payload.get("video")
    if isinstance(video, dict) and video.get("video"):
        try:
            payload["video"] = base64.b64decode(video["video"]).decode("utf-8")
        except Exception:
            pass

    return result


class CreateTaskRequest(BaseModel):
    prompt: str
    word_count: Optional[int] = None
    callback_url: Optional[str] = None


class WaitCompleteRequest(BaseModel):
    task_id: str
    poll_interval: Optional[float] = 3.0
    max_wait: Optional[float] = 300.0


@router.post("/create")
async def create_video_task(
    request: CreateTaskRequest,
    current_user: User = Depends(get_current_user),
):
    """创建视频生成任务，返回 task_id"""
    try:
        result = await xfyun_video_generate_service.create_task(
            prompt=request.prompt,
            word_count=request.word_count,
            callback_url=request.callback_url,
        )
        return result
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"创建视频任务失败: {str(e)}",
        )


@router.get("/status/{task_id}")
async def get_task_status(
    task_id: str,
    current_user: User = Depends(get_current_user),
):
    """查询视频生成任务状态"""
    try:
        result = await xfyun_video_generate_service.query_task(task_id)
        return _normalize_payload(result)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"查询任务状态失败: {str(e)}",
        )


@router.post("/wait")
async def wait_for_completion(
    request: WaitCompleteRequest,
    current_user: User = Depends(get_current_user),
):
    """轮询等待视频生成完成，完成后返回包含视频URL的完整结果"""
    try:
        result = _normalize_payload(
            await xfyun_video_generate_service.poll_until_complete(
                task_id=request.task_id,
                poll_interval=request.poll_interval or 3.0,
                max_wait=request.max_wait or 300.0,
            )
        )
        return result
    except TimeoutError as e:
        raise HTTPException(
            status_code=status.HTTP_408_REQUEST_TIMEOUT,
            detail=str(e),
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"等待视频完成失败: {str(e)}",
        )


class GenerateScriptRequest(BaseModel):
    prompt: str


@router.post("/generate-script")
async def generate_script(
    request: GenerateScriptRequest,
    current_user: User = Depends(get_current_user),
):
    """用DeepSeek生成数字人播报文案"""
    system_prompt = (
        "你是一位专业的数字人视频播报文案撰写师。"
        "根据用户提供的主题，撰写一段适合数字人口播的讲解文案。\n"
        "要求：\n"
        "1. 语言自然流畅，适合口语播报\n"
        "2. 结构清晰，开头引入主题，中间展开讲解，结尾总结\n"
        "3. 长度控制在200-400字之间\n"
        "4. 避免使用markdown格式、标题符号等书面排版\n"
        "5. 直接输出文案内容，不要加任何前缀说明"
    )

    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": f"请为以下主题撰写数字人播报文案：\n{request.prompt}"},
    ]

    try:
        script = await deepseek_service.chat_completion(
            messages=messages,
            temperature=0.7,
            max_tokens=800,
        )
        return {"script": script.strip()}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"文案生成失败: {str(e)}",
        )
