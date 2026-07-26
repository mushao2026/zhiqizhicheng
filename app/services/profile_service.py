"""
岗位画像数据服务
提供画像读取、LLM 可读上下文构建、以及从对话自动提取岗位特征的功能。
"""
import json
import logging
from typing import Dict, Optional

from sqlalchemy.orm import Session

from app.models import StudentProfile
from app.services.llm_client import llm_client

logger = logging.getLogger(__name__)


class ProfileService:
    """岗位画像服务 —— 提供画像读取、LLM上下文构建、以及从对话自动提取岗位特征的功能"""

    # ------------------------------------------------------------------
    # 公开接口
    # ------------------------------------------------------------------

    def get_profile_for_prompt(
        self, user_id: str, db: Session
    ) -> Optional[Dict]:
        """
        从数据库读取岗位画像，返回格式化字典。
        返回结构：
        {
            "basic": { job_title, industry, company, location },
            "requirements": { experience_level, education, salary_range },
            "dimensions": [ { name, value, max }, ... ]
        }
        """
        profile = (
            db.query(StudentProfile)
            .filter(StudentProfile.user_id == user_id)
            .first()
        )
        if not profile:
            return None

        basic = {
            "job_title": profile.name,
            "industry": profile.grade,
            "company": profile.school,
            "location": profile.major,
        }

        requirements = {
            "experience_level": profile.learning_style,
            "knowledge_level": profile.knowledge_level,
            "education": profile.learning_goal,
        }

        dimensions = []
        if profile.profile_data and isinstance(profile.profile_data, dict):
            dimensions = profile.profile_data.get("dimensions", [])

        return {
            "basic": basic,
            "requirements": requirements,
            "dimensions": dimensions,
        }

    def build_profile_context_block(self, profile_data: Dict) -> str:
        """
        将岗位画像数据转为 LLM 可读的系统提示段落。
        以 "【岗位画像】" 开头，列出关键岗位特征。
        """
        if not profile_data:
            return ""

        basic = profile_data.get("basic", {})
        requirements = profile_data.get("requirements", {})

        lines = ["【岗位画像】"]

        job_title = basic.get("job_title")
        if job_title:
            lines.append(f"- 岗位名称：{job_title}")

        industry = basic.get("industry")
        if industry:
            lines.append(f"- 行业：{industry}")

        company = basic.get("company")
        if company:
            lines.append(f"- 企业类型：{company}")

        knowledge_level = requirements.get("knowledge_level")
        if knowledge_level is not None:
            lines.append(f"- 技能要求等级：{knowledge_level}/10")

        experience_level = requirements.get("experience_level")
        if experience_level:
            lines.append(f"- 经验要求：{experience_level}")

        education = requirements.get("education")
        if education:
            lines.append(f"- 学历要求：{education}")

        return "\n".join(lines)

    async def extract_and_update_profile(
        self, user_id: str, conversation_text: str, db: Session
    ) -> Optional[Dict]:
        """从对话文本中LLM提取岗位特征，增量合并到profile_data（列表去重、标量覆盖）"""
        profile = (
            db.query(StudentProfile)
            .filter(StudentProfile.user_id == user_id)
            .first()
        )
        if not profile:
            logger.debug("用户 %s 无画像记录，跳过自动提取", user_id)
            return None

        extraction_prompt = f"""请从以下对话中提取岗位和能力相关的特征信息，以JSON格式返回。
仅提取对话中明确体现的信息，无法判断的字段返回 null。

对话内容：
{conversation_text}

请严格返回如下JSON格式（不要其他说明）：
{{
    "required_skills": ["技能1", "技能2"],
    "preferred_skills": ["加分技能1"],
    "core_responsibilities": ["核心职责1"],
    "knowledge_level": null,
    "experience_level": null
}}"""

        try:
            messages = [{"role": "user", "content": extraction_prompt}]
            response = await llm_client.chat(messages, temperature=0.3, max_tokens=512)

            # 解析 LLM 返回的 JSON
            if "```json" in response:
                json_str = response.split("```json")[1].split("```")[0].strip()
            elif "```" in response:
                json_str = response.split("```")[1].split("```")[0].strip()
            else:
                json_str = response.strip()

            extracted = json.loads(json_str)

            # 合并到现有 profile_data（列表字段追加去重，标量字段仅有效值覆盖）
            current_data = profile.profile_data if profile.profile_data else {}
            if not isinstance(current_data, dict):
                current_data = {}

            # 列表字段：追加去重
            for list_key in ("required_skills", "preferred_skills", "core_responsibilities"):
                new_items = extracted.get(list_key)
                if new_items and isinstance(new_items, list):
                    existing = current_data.get(list_key, [])
                    if not isinstance(existing, list):
                        existing = []
                    merged = list(dict.fromkeys(existing + new_items))  # 保序去重
                    current_data[list_key] = merged

            # 标量字段：仅当 LLM 返回了有效值时覆盖
            if extracted.get("knowledge_level") is not None:
                current_data["knowledge_level"] = extracted["knowledge_level"]
            if extracted.get("experience_level") is not None:
                current_data["experience_level"] = extracted["experience_level"]

            profile.profile_data = current_data
            db.commit()
            db.refresh(profile)

            logger.info("用户 %s 岗位画像已自动更新", user_id)
            return current_data

        except json.JSONDecodeError:
            logger.warning("LLM 返回的岗位画像数据无法解析为 JSON，跳过更新")
            return None
        except Exception as e:
            logger.error("岗位画像自动提取失败: %s", e)
            return None


# 全局单例
profile_service = ProfileService()
