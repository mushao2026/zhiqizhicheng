"""
学习视频 API
对接 B 站搜索，按用户输入的学习需求返回可在前端嵌入播放器中播放的视频列表。
"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.auth import get_current_user
from app.models import User
from app.services.bilibili_search import bilibili_search_service

router = APIRouter(prefix="/api/learning-videos", tags=["学习视频"])


@router.get("/search")
async def search_learning_videos(
    keyword: str = Query(..., description="学习关键词，例如 'Python入门'"),
    page: int = Query(1, ge=1, le=50),
    page_size: int = Query(20, ge=1, le=50),
    order: str = Query(
        "totalrank",
        description="排序方式: totalrank(综合) / click(播放多) / pubdate(最新) / dm(弹幕多) / stow(收藏多)",
    ),
    current_user: User = Depends(get_current_user),
):
    """
    根据关键词在 B 站搜索学习相关视频。
    返回的每条视频包含 player_url（可直接放进 <iframe> src 用于在网页里嵌入播放）。
    """
    if not keyword.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="关键词不能为空"
        )
    try:
        return await bilibili_search_service.search(
            keyword=keyword.strip(), page=page, page_size=page_size, order=order
        )
    except RuntimeError as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"调用B站搜索失败: {e}",
        ) from e
    except Exception as e:  # noqa: BLE001
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"学习视频搜索异常: {e}",
        ) from e


@router.get("/embed")
async def get_embed_url(
    bvid: str = Query(..., description="B站视频 BV 号"),
    autoplay: bool = Query(False, description="是否自动播放"),
    danmaku: bool = Query(False, description="是否显示弹幕"),
    current_user: User = Depends(get_current_user),
):
    """
    根据 bvid 拼接前端可直接嵌入的 B 站官方播放器地址。
    """
    bvid = bvid.strip()
    if not bvid.startswith("BV"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="bvid 必须以 'BV' 开头"
        )
    player_url = (
        f"https://player.bilibili.com/player.html?bvid={bvid}"
        f"&high_quality=1&danmaku={1 if danmaku else 0}&autoplay={1 if autoplay else 0}"
    )
    return {
        "bvid": bvid,
        "player_url": player_url,
        "video_url": f"https://www.bilibili.com/video/{bvid}",
    }
