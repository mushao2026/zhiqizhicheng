"""
AI 代码审查服务
使用 DeepSeek 对用户提交的代码进行多维度审查评分
"""
import json
import logging
from typing import Dict, Any, Optional

from app.services.deepseek import deepseek_service

logger = logging.getLogger(__name__)


class CodeReviewService:
    """AI 代码审查服务 -- 从正确性、代码风格、时间/空间复杂度四个维度评分"""

    async def review_code(
        self,
        code: str,
        language: str,
        question_context: str = "",
    ) -> Dict[str, Any]:
        """
        用 DeepSeek 审查代码

        Args:
            code: 用户提交的代码
            language: 编程语言
            question_context: 题目上下文（可选）

        Returns:
            包含评分、评论、建议、优化代码的字典
        """
        context_section = ""
        if question_context:
            context_section = f"\n题目背景：{question_context}"

        prompt = f"""你是一位资深的代码审查专家。请对以下 {language} 代码进行专业审查。{context_section}

代码：
```{language}
{code}
```

请从以下四个维度进行评分和点评（每项 0-25 分，总分 100）：
1. **正确性**（0-25分）：代码逻辑是否正确，是否能正确解决问题
2. **代码风格**（0-25分）：命名规范、代码可读性、注释质量
3. **时间复杂度**（0-25分）：算法效率，是否有更优解法
4. **空间复杂度**（0-25分）：内存使用是否合理

严格以JSON格式返回：
{{
    "scores": {{
        "correctness": {{"score": 分数, "comment": "点评"}},
        "style": {{"score": 分数, "comment": "点评"}},
        "time_complexity": {{"score": 分数, "comment": "点评"}},
        "space_complexity": {{"score": 分数, "comment": "点评"}}
    }},
    "total": 总分,
    "comments": ["总体评价1", "总体评价2"],
    "suggestions": ["改进建议1", "改进建议2"],
    "optimized_code": "优化后的代码（如有明显改进空间）"
}}

只返回JSON，不要其他说明文字。"""

        messages = [{"role": "user", "content": prompt}]
        response = await deepseek_service.chat_completion(messages, temperature=0.3, max_tokens=3000)

        try:
            data = deepseek_service._parse_json_response(response)
            if "raw_content" in data:
                return self._build_fallback_response(code, language, response)

            # 确保必要字段存在
            data.setdefault("scores", {})
            data["scores"].setdefault("correctness", {"score": 0, "comment": ""})
            data["scores"].setdefault("style", {"score": 0, "comment": ""})
            data["scores"].setdefault("time_complexity", {"score": 0, "comment": ""})
            data["scores"].setdefault("space_complexity", {"score": 0, "comment": ""})

            # 重新计算总分确保准确
            calculated_total = sum(
                data["scores"][dim]["score"]
                for dim in ["correctness", "style", "time_complexity", "space_complexity"]
            )
            data["total"] = calculated_total

            data.setdefault("comments", [])
            data.setdefault("suggestions", [])
            data.setdefault("optimized_code", "")

            return data

        except Exception as e:
            logger.error(f"代码审查解析失败: {e}")
            return self._build_fallback_response(code, language, response)

    def _build_fallback_response(
        self,
        code: str,
        language: str,
        raw_response: str,
    ) -> Dict[str, Any]:
        """当 AI 响应解析失败时的降级返回"""
        return {
            "scores": {
                "correctness": {"score": 15, "comment": "需要人工审查"},
                "style": {"score": 15, "comment": "需要人工审查"},
                "time_complexity": {"score": 15, "comment": "需要人工审查"},
                "space_complexity": {"score": 15, "comment": "需要人工审查"},
            },
            "total": 60,
            "comments": [raw_response[:500] if raw_response else "审查结果解析失败"],
            "suggestions": ["建议重新提交审查"],
            "optimized_code": "",
        }


# 全局单例
code_review_service = CodeReviewService()
