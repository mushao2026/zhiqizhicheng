"""
讯飞 PPT 生成服务
使用讯飞 HTTP REST API 生成 PPT
"""
import time
import hashlib
import hmac
import base64
import httpx
import asyncio
from typing import Dict


class XfyunPPTService:
    def __init__(self):
        self.app_id = "7c01de42"
        self.api_secret = "OGE3NGUwNDUyOWU1OTFmOThkMWYzZjY0"
        self.base_url = "https://zwapi.xfyun.cn"

    def make_headers(self) -> Dict[str, str]:
        """生成请求头（鉴权）"""
        timestamp = str(int(time.time()))

        # 1. MD5(appId + timestamp)，小写 hex
        auth = hashlib.md5((self.app_id + timestamp).encode("utf-8")).hexdigest()

        # 2. HMAC-SHA1(auth, APISecret)
        raw = hmac.new(
            self.api_secret.encode("utf-8"),
            auth.encode("utf-8"),
            hashlib.sha1,
        ).digest()

        # 3. Base64
        signature = base64.b64encode(raw).decode("utf-8")

        return {
            "appId": self.app_id,
            "timestamp": timestamp,
            "signature": signature,
        }

    async def create_ppt(self, query: str) -> Dict:
        """
        创建 PPT 生成任务

        Args:
            query: PPT 生成需求描述

        Returns:
            包含 sid 的响应数据
        """
        url = f"{self.base_url}/api/ppt/v2/create"

        data = {
            "query": query,
            "author": "Cogito",
            "language": "cn",
            "isCardNote": "true",   # 生成演讲备注
            "search": "false",      # 不联网搜索（节省次数）
            "isFigure": "false",    # 不自动配图（节省次数）
        }

        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                url,
                headers=self.make_headers(),
                data=data
            )
            response.raise_for_status()
            return response.json()

    async def query_progress(self, sid: str) -> Dict:
        """
        查询 PPT 生成进度

        Args:
            sid: 任务 ID

        Returns:
            进度信息
        """
        url = f"{self.base_url}/api/ppt/v2/progress"

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(
                url,
                headers=self.make_headers(),
                params={"sid": sid}
            )
            response.raise_for_status()
            return response.json()

    async def generate_ppt_outline(
        self,
        topic: str,
        slides_count: int = 10
    ) -> Dict:
        """
        生成 PPT（完整流程）

        Args:
            topic: PPT 主题
            slides_count: 幻灯片数量

        Returns:
            PPT 数据（包含下载链接）
        """
        # 构建查询语句
        query = f"生成一份关于'{topic}'的中文PPT，适合教学使用，结构清晰，{slides_count}页左右。"

        print(f"[XFYUN PPT] 开始生成 PPT: {topic}")

        # 1. 创建 PPT 生成任务
        create_result = await self.create_ppt(query)
        print(f"[XFYUN PPT] 创建任务响应: {create_result}")

        if create_result.get("code") != 0:
            error_msg = create_result.get('message', '未知错误')
            print(f"[XFYUN PPT] 创建任务失败: {error_msg}")
            raise Exception(f"创建任务失败: {error_msg}")

        sid = create_result.get("data", {}).get("sid")
        if not sid:
            print(f"[XFYUN PPT] 未获取到任务 ID")
            raise Exception("未获取到任务 ID")

        print(f"[XFYUN PPT] 任务 ID: {sid}")

        # 2. 轮询查询进度（最多等待 60 秒）
        max_attempts = 20
        for attempt in range(max_attempts):
            await asyncio.sleep(3)  # 每 3 秒查询一次

            progress_result = await self.query_progress(sid)
            print(f"[XFYUN PPT] 查询进度 (尝试 {attempt + 1}/{max_attempts}): {progress_result}")

            if progress_result.get("code") != 0:
                error_msg = progress_result.get('message', '未知错误')
                print(f"[XFYUN PPT] 查询进度失败: {error_msg}")
                raise Exception(f"查询进度失败: {error_msg}")

            data = progress_result.get("data", {})
            ppt_status = data.get("pptStatus")
            ppt_url = data.get("pptUrl")

            print(f"[XFYUN PPT] 状态: {ppt_status}, URL: {ppt_url}")

            if ppt_status == "done" and ppt_url:
                # 生成成功
                result = {
                    "title": f"{topic} - 学习大纲",
                    "total_slides": slides_count,
                    "sid": sid,
                    "ppt_url": ppt_url,
                    "status": "success",
                    "slides": []  # 讯飞返回的是完整 PPT 文件，不是大纲结构
                }
                print(f"[XFYUN PPT] 生成成功: {result}")
                return result

            if ppt_status == "build_failed":
                error_msg = data.get('errMsg', '未知错误')
                print(f"[XFYUN PPT] 生成失败: {error_msg}")
                raise Exception(f"生成失败: {error_msg}")

            # 继续等待
            if attempt == max_attempts - 1:
                print(f"[XFYUN PPT] 生成超时")
                raise Exception("生成超时，请稍后重试")

        # 不应该到达这里
        raise Exception("未知错误")

    async def get_template_list(self, style: str = "商务", color: str = "蓝色") -> Dict:
        """
        获取模板列表（测试接口）

        Args:
            style: 模板风格
            color: 模板颜色

        Returns:
            模板列表
        """
        url = f"{self.base_url}/api/ppt/v2/template/list"

        data = {
            "style": style,
            "color": color,
            "pageNum": 1,
            "pageSize": 5,
        }

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                url,
                headers=self.make_headers(),
                json=data
            )
            response.raise_for_status()
            return response.json()


# 创建全局实例
xfyun_ppt_service = XfyunPPTService()
