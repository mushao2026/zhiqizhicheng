"""
Bilibili 视频搜索服务
通过 B 站官方搜索接口获取视频列表，供"学习视频"功能展示与播放。

说明：
- B 站搜索接口现在普遍要求 WBI 签名 (w_rid + wts)，这里使用社区已知的算法实现。
- 为通过反爬校验，请求需要携带 buvid3 等 Cookie，本服务先访问首页拿到 Cookie，再发起搜索。
- 接口失败时回退到不带签名的 search/all/v2 旧接口，保证功能可用。
"""

from __future__ import annotations

import asyncio
import hashlib
import re
import time
import urllib.parse
from typing import Any, Dict, List, Optional

import httpx


_DEFAULT_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/124.0.0.0 Safari/537.36"
    ),
    "Referer": "https://www.bilibili.com/",
    "Accept": "application/json, text/plain, */*",
    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
}

# WBI 签名混淆表，B站前端 JS 中固定常量
_MIXIN_KEY_ENC_TAB = [
    46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35,
    27, 43, 5, 49, 33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13,
    37, 48, 7, 16, 24, 55, 40, 61, 26, 17, 0, 1, 60, 51, 30, 4,
    22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36, 20, 34, 44, 52,
]


def _get_mixin_key(orig_key: str) -> str:
    return "".join(orig_key[i] for i in _MIXIN_KEY_ENC_TAB if i < len(orig_key))[:32]


def _enc_wbi(params: Dict[str, Any], img_key: str, sub_key: str) -> Dict[str, Any]:
    """对参数进行 WBI 签名（添加 wts 与 w_rid）。"""
    mixin_key = _get_mixin_key(img_key + sub_key)
    wts = int(time.time())
    params = {**params, "wts": wts}
    sorted_items = sorted(params.items())
    # 过滤特殊字符
    cleaned = [
        (k, "".join(ch for ch in str(v) if ch not in "!'()*"))
        for k, v in sorted_items
    ]
    query = urllib.parse.urlencode(cleaned)
    w_rid = hashlib.md5((query + mixin_key).encode("utf-8")).hexdigest()
    params["w_rid"] = w_rid
    return params


class BilibiliSearchService:
    """B 站搜索封装。线程安全的轻量缓存：cookie 与 wbi key。"""

    NAV_URL = "https://api.bilibili.com/x/web-interface/nav"
    SEARCH_WBI_URL = "https://api.bilibili.com/x/web-interface/wbi/search/type"
    SEARCH_FALLBACK_URL = "https://api.bilibili.com/x/web-interface/search/type"
    HOME_URL = "https://www.bilibili.com/"

    def __init__(self) -> None:
        self._cookies: Optional[Dict[str, str]] = None
        self._wbi_keys: Optional[Dict[str, str]] = None
        self._lock = asyncio.Lock()

    async def _ensure_cookies(self, client: httpx.AsyncClient) -> None:
        if self._cookies:
            return
        try:
            r = await client.get(self.HOME_URL, headers=_DEFAULT_HEADERS, timeout=10)
            cookies = {k: v for k, v in r.cookies.items()}
            if cookies:
                self._cookies = cookies
        except Exception:
            self._cookies = self._cookies or {}

    async def _ensure_wbi_keys(self, client: httpx.AsyncClient) -> Optional[Dict[str, str]]:
        if self._wbi_keys:
            return self._wbi_keys
        try:
            r = await client.get(
                self.NAV_URL,
                headers=_DEFAULT_HEADERS,
                cookies=self._cookies or {},
                timeout=10,
            )
            data = r.json()
            wbi_img = (data.get("data") or {}).get("wbi_img") or {}
            img_url = wbi_img.get("img_url") or ""
            sub_url = wbi_img.get("sub_url") or ""
            img_key = img_url.rsplit("/", 1)[-1].split(".")[0] if img_url else ""
            sub_key = sub_url.rsplit("/", 1)[-1].split(".")[0] if sub_url else ""
            if img_key and sub_key:
                self._wbi_keys = {"img_key": img_key, "sub_key": sub_key}
        except Exception:
            self._wbi_keys = None
        return self._wbi_keys

    @staticmethod
    def _clean_html(text: str) -> str:
        """B站搜索结果中的 title 含 <em class="keyword"></em> 高亮标签，去掉。"""
        if not text:
            return ""
        return re.sub(r"<[^>]+>", "", text)

    @staticmethod
    def _format_duration(value: Any) -> str:
        if value is None:
            return ""
        s = str(value)
        # B 站常见返回格式 "12:34" 或秒数
        if ":" in s:
            return s
        try:
            sec = int(s)
            m, sec = divmod(sec, 60)
            h, m = divmod(m, 60)
            if h:
                return f"{h}:{m:02d}:{sec:02d}"
            return f"{m}:{sec:02d}"
        except (TypeError, ValueError):
            return s

    def _normalize(self, item: Dict[str, Any]) -> Dict[str, Any]:
        bvid = item.get("bvid") or ""
        aid = item.get("aid") or item.get("id")
        pic = item.get("pic") or ""
        if pic.startswith("//"):
            pic = "https:" + pic
        return {
            "bvid": bvid,
            "aid": aid,
            "title": self._clean_html(item.get("title") or ""),
            "author": item.get("author") or "",
            "mid": item.get("mid"),
            "description": self._clean_html(item.get("description") or ""),
            "pic": pic,
            "duration": self._format_duration(item.get("duration")),
            "play": item.get("play") or 0,
            "video_review": item.get("video_review") or 0,
            "favorites": item.get("favorites") or 0,
            "pubdate": item.get("pubdate"),
            "tag": item.get("tag") or "",
            "video_url": f"https://www.bilibili.com/video/{bvid}" if bvid else "",
            "player_url": (
                f"https://player.bilibili.com/player.html?bvid={bvid}&high_quality=1&danmaku=0"
                if bvid else ""
            ),
        }

    async def search(
        self,
        keyword: str,
        page: int = 1,
        page_size: int = 20,
        order: str = "totalrank",
    ) -> Dict[str, Any]:
        """
        :param keyword: 搜索关键词
        :param page: 页码，从 1 开始
        :param page_size: 每页数量，B站接口最大 50
        :param order: 排序方式 totalrank/click(播放多)/pubdate(最新)/dm(弹幕多)/stow(收藏多)
        """
        keyword = (keyword or "").strip()
        if not keyword:
            return {"keyword": keyword, "total": 0, "page": page, "videos": []}

        page_size = max(1, min(int(page_size or 20), 50))
        valid_orders = {"totalrank", "click", "pubdate", "dm", "stow", "scores"}
        if order not in valid_orders:
            order = "totalrank"

        params_base = {
            "search_type": "video",
            "keyword": keyword,
            "page": page,
            "page_size": page_size,
            "order": order,
        }

        async with httpx.AsyncClient(follow_redirects=True) as client:
            async with self._lock:
                await self._ensure_cookies(client)
                wbi = await self._ensure_wbi_keys(client)

            data: Optional[Dict[str, Any]] = None

            # 优先使用 WBI 签名接口
            if wbi:
                signed = _enc_wbi(dict(params_base), wbi["img_key"], wbi["sub_key"])
                try:
                    resp = await client.get(
                        self.SEARCH_WBI_URL,
                        params=signed,
                        headers=_DEFAULT_HEADERS,
                        cookies=self._cookies or {},
                        timeout=15,
                    )
                    payload = resp.json()
                    if payload.get("code") == 0:
                        data = payload.get("data") or {}
                except Exception:
                    data = None

            # 回退到旧接口
            if data is None:
                try:
                    resp = await client.get(
                        self.SEARCH_FALLBACK_URL,
                        params=params_base,
                        headers=_DEFAULT_HEADERS,
                        cookies=self._cookies or {},
                        timeout=15,
                    )
                    payload = resp.json()
                    if payload.get("code") == 0:
                        data = payload.get("data") or {}
                    else:
                        raise RuntimeError(
                            f"B站搜索失败: code={payload.get('code')} message={payload.get('message')}"
                        )
                except httpx.HTTPError as e:
                    raise RuntimeError(f"请求B站搜索接口失败: {e}") from e

        results = data.get("result") or []
        videos = [self._normalize(item) for item in results if item.get("bvid")]

        return {
            "keyword": keyword,
            "page": data.get("page") or page,
            "page_size": page_size,
            "total": data.get("numResults") or len(videos),
            "num_pages": data.get("numPages") or 1,
            "order": order,
            "videos": videos,
        }


bilibili_search_service = BilibiliSearchService()
