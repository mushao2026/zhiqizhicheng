"""
自适应难度引擎服务
根据用户历史表现动态计算最优题目难度
"""
import logging
from datetime import datetime, timedelta, timezone
from typing import Dict, Any, List, Optional

from sqlalchemy.orm import Session

from app.models import AnswerRecord, Question

logger = logging.getLogger(__name__)


class AdaptiveDifficultyService:
    """自适应难度引擎 -- 根据用户历史表现推荐最优难度"""

    # 最近答题窗口
    RECENT_WINDOW = 20
    # 快速答题阈值（秒）
    FAST_THRESHOLD = 30
    # 超时阈值（秒）
    SLOW_THRESHOLD = 180

    def calculate_optimal_difficulty(
        self,
        user_id: str,
        knowledge_point: str,
        db: Session,
    ) -> Dict[str, Any]:
        """
        根据用户历史表现计算最优难度(1-5)

        Args:
            user_id: 用户ID
            knowledge_point: 知识点
            db: 数据库会话

        Returns:
            推荐难度及相关分析数据
        """
        # 获取该用户在此知识点上的所有答题记录
        records = self._get_records_by_knowledge(user_id, knowledge_point, db)

        if not records:
            return {
                "recommended_difficulty": 2,
                "confidence": "low",
                "reason": "暂无该知识点的答题记录，建议从初级难度开始",
                "stats": {"total": 0, "accuracy": 0, "avg_time": 0},
            }

        # 取最近 N 条记录
        recent = records[-self.RECENT_WINDOW:]

        # 计算正确率
        correct_count = sum(1 for r, q in recent if r.is_correct)
        total_count = len(recent)
        accuracy = correct_count / total_count if total_count > 0 else 0

        # 计算平均答题时间
        times = [r.time_spent for r, q in recent if r.time_spent and r.time_spent > 0]
        avg_time = sum(times) / len(times) if times else 0

        # 计算当前难度级别（取最近题目的平均难度）
        difficulties = [q.difficulty or 3 for r, q in recent]
        current_difficulty = round(sum(difficulties) / len(difficulties)) if difficulties else 3

        # 自适应难度计算
        recommended = current_difficulty
        reason_parts = []

        # 规则1：正确率 > 80% → 提升难度
        if accuracy > 0.8:
            recommended = min(5, current_difficulty + 1)
            reason_parts.append(f"近期正确率 {accuracy:.0%} 较高，建议提升难度")

            # 规则1a：快速正确 → 可再提升一级
            if avg_time > 0 and avg_time < self.FAST_THRESHOLD:
                recommended = min(5, recommended + 1)
                reason_parts.append(f"平均答题时间 {avg_time:.0f}s 较快，可以挑战更高难度")

        # 规则2：正确率 < 40% → 降低难度
        elif accuracy < 0.4:
            recommended = max(1, current_difficulty - 1)
            reason_parts.append(f"近期正确率 {accuracy:.0%} 较低，建议降低难度巩固基础")

        # 规则3：正确率在 40%-80% → 保持
        else:
            reason_parts.append(f"近期正确率 {accuracy:.0%} 处于适中范围，建议保持当前难度")

            # 规则3a：超时正确 → 保持难度但提示加强练习
            if avg_time > self.SLOW_THRESHOLD:
                reason_parts.append(f"平均答题时间 {avg_time:.0f}s 较长，建议加强基础练习提升速度")

        # 置信度
        if total_count >= 15:
            confidence = "high"
        elif total_count >= 5:
            confidence = "medium"
        else:
            confidence = "low"
            reason_parts.append("答题样本较少，建议积累更多数据后再次评估")

        return {
            "recommended_difficulty": recommended,
            "current_difficulty": current_difficulty,
            "confidence": confidence,
            "reason": "；".join(reason_parts),
            "stats": {
                "total": total_count,
                "correct": correct_count,
                "accuracy": round(accuracy * 100, 1),
                "avg_time": round(avg_time, 1),
            },
        }

    def get_difficulty_adjustment_reason(
        self,
        user_id: str,
        db: Session,
    ) -> Dict[str, Any]:
        """
        生成各知识点的难度调整说明

        Returns:
            包含所有知识点难度建议的汇总
        """
        # 获取用户所有答题记录
        records = db.query(AnswerRecord, Question).join(
            Question, Question.id == AnswerRecord.question_id
        ).filter(
            AnswerRecord.user_id == user_id
        ).all()

        if not records:
            return {
                "summary": "暂无答题记录",
                "recommendations": [],
            }

        # 按知识点分组
        kp_records = {}
        for record, question in records:
            if question.knowledge_points:
                points = question.knowledge_points
                if isinstance(points, list):
                    for kp in points:
                        if kp not in kp_records:
                            kp_records[kp] = []
                        kp_records[kp].append((record, question))
                elif isinstance(points, str):
                    if points not in kp_records:
                        kp_records[points] = []
                    kp_records[points].append((record, question))

        # 对每个知识点计算推荐难度
        recommendations = []
        for kp, kp_pairs in kp_records.items():
            result = self.calculate_optimal_difficulty(user_id, kp, db)
            recommendations.append({
                "knowledge_point": kp,
                **result,
            })

        # 按置信度和题目数排序
        confidence_order = {"high": 0, "medium": 1, "low": 2}
        recommendations.sort(key=lambda x: confidence_order.get(x["confidence"], 99))

        return {
            "summary": f"共分析 {len(recommendations)} 个知识点",
            "recommendations": recommendations,
        }

    def _get_records_by_knowledge(
        self,
        user_id: str,
        knowledge_point: str,
        db: Session,
    ) -> List:
        """获取指定知识点的答题记录（按时间排序）"""
        # 查询关联了该知识点的所有题目的答题记录
        question_ids = []
        questions = db.query(Question).all()
        for q in questions:
            if q.knowledge_points:
                points = q.knowledge_points
                if isinstance(points, list) and knowledge_point in points:
                    question_ids.append(q.id)
                elif isinstance(points, str) and points == knowledge_point:
                    question_ids.append(q.id)

        if not question_ids:
            return []

        records = db.query(AnswerRecord, Question).join(
            Question, Question.id == AnswerRecord.question_id
        ).filter(
            AnswerRecord.user_id == user_id,
            AnswerRecord.question_id.in_(question_ids),
        ).order_by(AnswerRecord.created_at.asc()).all()

        return records


# 全局单例
adaptive_difficulty_service = AdaptiveDifficultyService()
