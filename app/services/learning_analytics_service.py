"""
学情分析数据聚合服务
聚合用户全部学习数据，包括答题统计、学习时长、知识点掌握度、学习趋势等
"""
import logging
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Dict, Any, List

from sqlalchemy import func as sql_func
from sqlalchemy.orm import Session

from app.models import (
    AnswerRecord, Question, LearningPath, StudentProfile, Conversation
)

logger = logging.getLogger(__name__)


class LearningAnalyticsService:
    """学情分析数据聚合服务"""

    async def get_user_analytics(self, user_id: str, db: Session) -> Dict[str, Any]:
        """聚合用户全部学习数据"""
        # 1. 答题统计
        answer_stats = self._get_answer_stats(user_id, db)

        # 2. 学习时长估算（基于答题记录）
        study_time = self._get_study_time_stats(user_id, db)

        # 3. 知识点掌握度
        knowledge_mastery = self._get_knowledge_mastery(user_id, db)

        # 4. 学习趋势（最近30天）
        trend = self._get_learning_trend(user_id, db, days=30)

        # 5. 薄弱维度
        weak_dimensions = self._get_weak_dimensions(user_id, db)

        # 6. 学习路径进度
        path_progress = self._get_path_progress(user_id, db)

        # 7. 对话统计
        chat_stats = self._get_chat_stats(user_id, db)

        return {
            "answer_stats": answer_stats,
            "study_time": study_time,
            "knowledge_mastery": knowledge_mastery,
            "learning_trend": trend,
            "weak_dimensions": weak_dimensions,
            "path_progress": path_progress,
            "chat_stats": chat_stats,
            "generated_at": datetime.now(timezone.utc).isoformat(),
        }

    def _get_answer_stats(self, user_id: str, db: Session) -> Dict[str, Any]:
        """答题统计：总题数、正确率、各题型正确率"""
        records = db.query(AnswerRecord).filter(
            AnswerRecord.user_id == user_id
        ).all()

        total = len(records)
        correct = sum(1 for r in records if r.is_correct)

        # 按题型统计
        type_stats = defaultdict(lambda: {"total": 0, "correct": 0})
        for r in records:
            question = db.query(Question).filter(Question.id == r.question_id).first()
            if question:
                q_type = question.question_type or "unknown"
                type_stats[q_type]["total"] += 1
                if r.is_correct:
                    type_stats[q_type]["correct"] += 1

        type_accuracy = {}
        for q_type, stats in type_stats.items():
            type_accuracy[q_type] = {
                "total": stats["total"],
                "correct": stats["correct"],
                "accuracy": round(stats["correct"] / stats["total"] * 100, 1) if stats["total"] > 0 else 0,
            }

        # 按难度统计
        diff_stats = defaultdict(lambda: {"total": 0, "correct": 0})
        for r in records:
            question = db.query(Question).filter(Question.id == r.question_id).first()
            if question:
                diff = question.difficulty or 3
                diff_stats[diff]["total"] += 1
                if r.is_correct:
                    diff_stats[diff]["correct"] += 1

        difficulty_accuracy = {}
        for diff in sorted(diff_stats.keys()):
            stats = diff_stats[diff]
            difficulty_accuracy[str(diff)] = {
                "total": stats["total"],
                "correct": stats["correct"],
                "accuracy": round(stats["correct"] / stats["total"] * 100, 1) if stats["total"] > 0 else 0,
            }

        return {
            "total_questions": total,
            "correct_count": correct,
            "accuracy": round(correct / total * 100, 1) if total > 0 else 0,
            "by_type": type_accuracy,
            "by_difficulty": difficulty_accuracy,
        }

    def _get_study_time_stats(self, user_id: str, db: Session) -> Dict[str, Any]:
        """学习时长统计（基于答题记录 time_spent 字段）"""
        records = db.query(AnswerRecord).filter(
            AnswerRecord.user_id == user_id
        ).all()

        total_seconds = sum(r.time_spent or 0 for r in records)

        # 按天聚合
        daily_time = defaultdict(int)
        for r in records:
            if r.created_at:
                day_key = r.created_at.strftime("%Y-%m-%d")
                daily_time[day_key] += r.time_spent or 0

        return {
            "total_seconds": total_seconds,
            "total_minutes": round(total_seconds / 60, 1),
            "total_hours": round(total_seconds / 3600, 2),
            "daily_time": dict(sorted(daily_time.items(), reverse=True)[:30]),
        }

    def _get_knowledge_mastery(self, user_id: str, db: Session) -> List[Dict[str, Any]]:
        """知识点掌握度：按 knowledge_points 聚合正确率"""
        records = db.query(AnswerRecord).filter(
            AnswerRecord.user_id == user_id
        ).all()

        kp_stats = defaultdict(lambda: {"total": 0, "correct": 0})

        for r in records:
            question = db.query(Question).filter(Question.id == r.question_id).first()
            if question and question.knowledge_points:
                points = question.knowledge_points
                if isinstance(points, list):
                    for kp in points:
                        kp_stats[kp]["total"] += 1
                        if r.is_correct:
                            kp_stats[kp]["correct"] += 1
                elif isinstance(points, str):
                    kp_stats[points]["total"] += 1
                    if r.is_correct:
                        kp_stats[points]["correct"] += 1

        results = []
        for kp, stats in sorted(kp_stats.items(), key=lambda x: x[1]["total"], reverse=True):
            accuracy = round(stats["correct"] / stats["total"] * 100, 1) if stats["total"] > 0 else 0
            results.append({
                "knowledge_point": kp,
                "total": stats["total"],
                "correct": stats["correct"],
                "accuracy": accuracy,
                "mastery_level": "精通" if accuracy >= 90 else "熟练" if accuracy >= 70 else "一般" if accuracy >= 50 else "薄弱",
            })

        return results

    def _get_learning_trend(self, user_id: str, db: Session, days: int = 30) -> List[Dict[str, Any]]:
        """学习趋势：最近 N 天的每日答题数和正确率"""
        now = datetime.now(timezone.utc)
        start_date = now - timedelta(days=days)

        records = db.query(AnswerRecord).filter(
            AnswerRecord.user_id == user_id,
            AnswerRecord.created_at >= start_date,
        ).all()

        daily_data = defaultdict(lambda: {"total": 0, "correct": 0})
        for r in records:
            if r.created_at:
                day_key = r.created_at.strftime("%Y-%m-%d")
                daily_data[day_key]["total"] += 1
                if r.is_correct:
                    daily_data[day_key]["correct"] += 1

        trend = []
        for i in range(days):
            day = (now - timedelta(days=days - 1 - i)).strftime("%Y-%m-%d")
            data = daily_data.get(day, {"total": 0, "correct": 0})
            trend.append({
                "date": day,
                "total": data["total"],
                "correct": data["correct"],
                "accuracy": round(data["correct"] / data["total"] * 100, 1) if data["total"] > 0 else 0,
            })

        return trend

    def _get_weak_dimensions(self, user_id: str, db: Session) -> List[Dict[str, Any]]:
        """薄弱维度：从 StudentProfile 的 profile_data 中提取低分维度"""
        profile = db.query(StudentProfile).filter(
            StudentProfile.user_id == user_id
        ).first()

        if not profile or not profile.profile_data:
            return []

        dimensions = profile.profile_data.get("dimensions", [])
        if not dimensions:
            return []

        # 按分数升序排列，返回较低的维度
        sorted_dims = sorted(dimensions, key=lambda d: d.get("value", 0))
        weak = []
        for dim in sorted_dims[:5]:
            weak.append({
                "name": dim.get("name", "未知"),
                "value": dim.get("value", 0),
                "max": dim.get("max", 100),
                "level": "薄弱" if dim.get("value", 0) < 40 else "一般" if dim.get("value", 0) < 70 else "良好",
            })

        return weak

    def _get_path_progress(self, user_id: str, db: Session) -> List[Dict[str, Any]]:
        """学习路径进度"""
        paths = db.query(LearningPath).filter(
            LearningPath.user_id == user_id
        ).all()

        results = []
        for path in paths:
            total_stages = path.total_stages or 1
            current_stage = path.current_stage or 1
            progress_pct = round(current_stage / total_stages * 100, 1) if total_stages > 0 else 0

            results.append({
                "path_id": path.id,
                "title": path.title,
                "subject": path.subject,
                "status": path.status,
                "total_stages": total_stages,
                "current_stage": current_stage,
                "progress_percent": progress_pct,
            })

        return results

    def _get_chat_stats(self, user_id: str, db: Session) -> Dict[str, Any]:
        """对话统计"""
        total_messages = db.query(Conversation).filter(
            Conversation.user_id == user_id
        ).count()

        user_messages = db.query(Conversation).filter(
            Conversation.user_id == user_id,
            Conversation.role == "user",
        ).count()

        return {
            "total_messages": total_messages,
            "user_messages": user_messages,
            "assistant_messages": total_messages - user_messages,
        }

    async def get_trend(self, user_id: str, db: Session, days: int = 30) -> Dict[str, Any]:
        """获取学习趋势数据"""
        trend = self._get_learning_trend(user_id, db, days)
        return {
            "days": days,
            "trend": trend,
            "generated_at": datetime.now(timezone.utc).isoformat(),
        }

    async def get_knowledge_mastery(self, user_id: str, db: Session) -> Dict[str, Any]:
        """获取知识点掌握热力图数据"""
        mastery = self._get_knowledge_mastery(user_id, db)

        # 构建热力图数据结构
        heatmap = []
        for item in mastery:
            heatmap.append({
                "knowledge_point": item["knowledge_point"],
                "accuracy": item["accuracy"],
                "total": item["total"],
                "mastery_level": item["mastery_level"],
                # 用于热力图渲染的权重值
                "intensity": item["accuracy"] / 100.0,
            })

        return {
            "heatmap": heatmap,
            "total_knowledge_points": len(heatmap),
            "generated_at": datetime.now(timezone.utc).isoformat(),
        }


# 全局单例
learning_analytics_service = LearningAnalyticsService()
