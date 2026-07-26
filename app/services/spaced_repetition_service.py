"""
智能错题本 + 艾宾浩斯复习服务
使用 SM-2 间隔重复算法管理知识点的复习调度，
支持变式题生成（调用 DeepSeek）
"""
import json
import logging
from datetime import datetime, timedelta, timezone
from typing import Dict, Any, List, Optional

from sqlalchemy.orm import Session

from app.models import ReviewSchedule, Question, AnswerRecord
from app.services.deepseek import deepseek_service

logger = logging.getLogger(__name__)


class SpacedRepetitionService:
    """SM-2 间隔重复算法实现"""

    # SM-2 算法常量
    DEFAULT_EASE_FACTOR = 2.5
    MIN_EASE_FACTOR = 1.3

    def calculate_sm2(
        self,
        quality: int,
        repetitions: int,
        ease_factor: float,
        interval: int,
    ) -> Dict[str, Any]:
        """
        SM-2 算法核心计算

        Args:
            quality: 回答质量评分 0-5（0-2 失败，3-5 成功）
            repetitions: 当前连续正确次数
            ease_factor: 当前难度因子
            interval: 当前间隔天数

        Returns:
            dict: { repetitions, ease_factor, interval }
        """
        quality = max(0, min(5, quality))

        if quality < 3:
            # 回答失败：重置重复次数，间隔回到 1 天
            new_repetitions = 0
            new_interval = 1
            new_ease_factor = ease_factor
        else:
            # 回答成功
            new_repetitions = repetitions + 1

            if new_repetitions == 1:
                new_interval = 1
            elif new_repetitions == 2:
                new_interval = 6
            else:
                new_interval = round(interval * ease_factor)

            # 更新 ease_factor
            new_ease_factor = ease_factor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
            new_ease_factor = max(self.MIN_EASE_FACTOR, new_ease_factor)

        return {
            "repetitions": new_repetitions,
            "ease_factor": round(new_ease_factor, 4),
            "interval": new_interval,
        }

    def get_or_create_schedule(
        self,
        db: Session,
        user_id: str,
        knowledge_point: str,
        question_id: Optional[str] = None,
    ) -> ReviewSchedule:
        """获取或创建复习调度记录"""
        schedule = db.query(ReviewSchedule).filter(
            ReviewSchedule.user_id == user_id,
            ReviewSchedule.knowledge_point == knowledge_point,
        ).first()

        if not schedule:
            now = datetime.now(timezone.utc)
            schedule = ReviewSchedule(
                user_id=user_id,
                knowledge_point=knowledge_point,
                question_id=question_id,
                ease_factor=self.DEFAULT_EASE_FACTOR,
                interval=1,
                repetitions=0,
                next_review=now,
                last_review=None,
                review_count=0,
            )
            db.add(schedule)
            db.commit()
            db.refresh(schedule)

        return schedule

    def submit_review(
        self,
        db: Session,
        user_id: str,
        knowledge_point: str,
        quality: int,
        question_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        提交复习结果，更新 SM-2 调度

        Args:
            db: 数据库会话
            user_id: 用户ID
            knowledge_point: 知识点
            quality: 回答质量 0-5
            question_id: 关联题目ID（可选）

        Returns:
            更新后的调度信息
        """
        schedule = self.get_or_create_schedule(db, user_id, knowledge_point, question_id)

        # SM-2 计算
        result = self.calculate_sm2(
            quality=quality,
            repetitions=schedule.repetitions,
            ease_factor=schedule.ease_factor,
            interval=schedule.interval,
        )

        now = datetime.now(timezone.utc)
        schedule.repetitions = result["repetitions"]
        schedule.ease_factor = result["ease_factor"]
        schedule.interval = result["interval"]
        schedule.next_review = now + timedelta(days=result["interval"])
        schedule.last_review = now
        schedule.review_count += 1

        db.commit()
        db.refresh(schedule)

        return {
            "id": schedule.id,
            "knowledge_point": schedule.knowledge_point,
            "quality": quality,
            "repetitions": schedule.repetitions,
            "ease_factor": schedule.ease_factor,
            "interval": schedule.interval,
            "next_review": schedule.next_review.isoformat() if schedule.next_review else None,
            "last_review": schedule.last_review.isoformat() if schedule.last_review else None,
            "review_count": schedule.review_count,
        }

    def get_due_reviews(
        self,
        db: Session,
        user_id: str,
    ) -> List[Dict[str, Any]]:
        """获取今日待复习的知识点"""
        now = datetime.now(timezone.utc)
        schedules = db.query(ReviewSchedule).filter(
            ReviewSchedule.user_id == user_id,
            ReviewSchedule.next_review <= now,
        ).order_by(ReviewSchedule.next_review.asc()).all()

        results = []
        for s in schedules:
            # 尝试关联原题信息
            question_text = None
            if s.question_id:
                question = db.query(Question).filter(Question.id == s.question_id).first()
                if question:
                    question_text = question.question_text

            results.append({
                "id": s.id,
                "knowledge_point": s.knowledge_point,
                "question_id": s.question_id,
                "question_text": question_text,
                "ease_factor": s.ease_factor,
                "interval": s.interval,
                "repetitions": s.repetitions,
                "next_review": s.next_review.isoformat() if s.next_review else None,
                "last_review": s.last_review.isoformat() if s.last_review else None,
                "review_count": s.review_count,
                "days_overdue": (now - s.next_review).days if s.next_review else 0,
            })

        return results

    async def generate_variant_question(
        self,
        db: Session,
        question_id: str,
    ) -> Dict[str, Any]:
        """
        根据原题生成变式题（调用 DeepSeek）

        Args:
            db: 数据库会话
            question_id: 原题ID

        Returns:
            变式题数据
        """
        question = db.query(Question).filter(Question.id == question_id).first()
        if not question:
            return {"error": "原题不存在"}

        knowledge_points = question.knowledge_points or []
        knowledge_str = ", ".join(knowledge_points) if isinstance(knowledge_points, list) else str(knowledge_points)

        prompt = f"""你是一位专业的出题教师。请根据以下原题，生成一道同知识点、同难度的变式题。

原题信息：
- 题目：{question.question_text}
- 题型：{question.question_type}
- 知识点：{knowledge_str}
- 难度：{question.difficulty}/5
- 正确答案：{question.correct_answer}
- 解析：{question.explanation}

要求：
1. 保持相同的知识点和难度
2. 题目内容必须完全不同（不能只是换个数字）
3. 考查角度可以略有变化

以JSON格式返回：
{{
    "question_text": "变式题题目",
    "question_type": "choice/fill/essay",
    "options": {{"A": "选项A", "B": "选项B", "C": "选项C", "D": "选项D"}},
    "correct_answer": "正确答案",
    "explanation": "详细解析",
    "knowledge_points": ["知识点"],
    "difficulty": 难度等级
}}

只返回JSON，不要其他说明文字。"""

        messages = [{"role": "user", "content": prompt}]
        response = await deepseek_service.chat_completion(messages, temperature=0.6)

        try:
            data = deepseek_service._parse_json_response(response)
            if "raw_content" in data:
                return {
                    "question_text": response[:500],
                    "question_type": question.question_type,
                    "options": None,
                    "correct_answer": "",
                    "explanation": "变式题生成结果解析失败，请重试",
                    "knowledge_points": knowledge_points,
                    "difficulty": question.difficulty,
                }
            return data
        except Exception as e:
            logger.error(f"变式题生成解析失败: {e}")
            return {"error": f"变式题生成失败: {str(e)}"}


# 全局单例
spaced_repetition_service = SpacedRepetitionService()
