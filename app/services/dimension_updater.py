"""
学习维度自动更新器
根据答题结果、学习行为自动调整6维度分数
"""

import math
from typing import List, Dict, Optional
from sqlalchemy.orm import Session
from app.models import StudentProfile, AnswerRecord, Question
from app.services.memory_service import memory_service


class DimensionUpdater:
    """学习维度自动更新器"""

    DIMENSIONS = ["知识掌握", "学习态度", "实践能力", "理解深度", "学习效率", "进步速度"]

    # 默认维度初始值
    DEFAULT_VALUE = 50

    # 各维度的调整幅度配置
    CONFIG = {
        "知识掌握": {
            "correct_base": 2.0,      # 答对基础加分
            "correct_difficulty_mul": 0.8,  # 每级难度额外加成
            "wrong_penalty": -1.5,     # 答错扣分
            "max": 100, "min": 0,
        },
        "理解深度": {
            "correct_base": 0.5,
            "correct_difficulty_mul": 1.0,  # 高难度对理解深度影响更大
            "wrong_penalty": -0.3,
            "consecutive_bonus": 1.5,  # 连续答对额外奖励
            "max": 100, "min": 0,
        },
        "学习效率": {
            # 基于用时的效率评估
            "fast_bonus": 2.0,       # 用时短于阈值时的奖励
            "slow_penalty": -0.5,    # 用时过长的惩罚
            "ideal_time": 60,        # 理想用时（秒）
            "max": 100, "min": 0,
        },
        "进步速度": {
            # 基于近期趋势
            "trend_weight": 0.5,
            "max": 100, "min": 0,
        },
        "学习态度": {
            "duration_base": 0.1,    # 每分钟学习时间的加分
            "max_bonus_per_session": 3.0,
            "max": 100, "min": 0,
        },
        "实践能力": {
            "practice_bonus": 1.5,   # 实践型学习的加分
            "study_base": 0.3,       # 一般学习的基础加分
            "max": 100, "min": 0,
        },
    }

    async def update_after_answer(
        self,
        user_id: str,
        is_correct: bool,
        difficulty: int,
        time_spent: int,
        db: Session,
    ):
        """
        答题后更新维度
        - 知识掌握：答对+分（按难度加权），答错-分
        - 理解深度：连续答对高难度题则提升
        - 学习效率：用时越短效率越高
        - 进步速度：对比近期正确率趋势
        """
        profile = db.query(StudentProfile).filter(
            StudentProfile.user_id == user_id
        ).first()

        if not profile:
            return

        dimensions = self._get_current_dimensions(profile)

        # --- 知识掌握 ---
        kc_cfg = self.CONFIG["知识掌握"]
        kc = self._find_dim(dimensions, "知识掌握")
        if is_correct:
            delta = kc_cfg["correct_base"] + kc_cfg["correct_difficulty_mul"] * max(0, difficulty - 1)
            kc["value"] = self._clamp(kc["value"] + delta, kc_cfg["min"], kc_cfg["max"])
        else:
            kc["value"] = self._clamp(kc["value"] + kc_cfg["wrong_penalty"], kc_cfg["min"], kc_cfg["max"])

        # --- 理解深度 ---
        ud_cfg = self.CONFIG["理解深度"]
        ud = self._find_dim(dimensions, "理解深度")
        if is_correct:
            delta = ud_cfg["correct_base"] + ud_cfg["correct_difficulty_mul"] * max(0, difficulty - 1)
            # 检查连续答对
            consecutive = self._get_consecutive_correct(user_id, db)
            if consecutive >= 3:
                delta += ud_cfg["consecutive_bonus"]
            ud["value"] = self._clamp(ud["value"] + delta, ud_cfg["min"], ud_cfg["max"])
        else:
            ud["value"] = self._clamp(ud["value"] + ud_cfg["wrong_penalty"], ud_cfg["min"], ud_cfg["max"])

        # --- 学习效率 ---
        eff_cfg = self.CONFIG["学习效率"]
        eff = self._find_dim(dimensions, "学习效率")
        if time_spent and time_spent > 0:
            ratio = eff_cfg["ideal_time"] / max(time_spent, 1)
            if ratio >= 1:
                delta = min(eff_cfg["fast_bonus"], eff_cfg["fast_bonus"] * ratio * 0.5)
            else:
                delta = max(eff_cfg["slow_penalty"], eff_cfg["slow_penalty"] * (1 / max(ratio, 0.1)))
            if is_correct:
                eff["value"] = self._clamp(eff["value"] + delta, eff_cfg["min"], eff_cfg["max"])
            else:
                eff["value"] = self._clamp(eff["value"] + delta * 0.3, eff_cfg["min"], eff_cfg["max"])

        # --- 进步速度 ---
        prog_cfg = self.CONFIG["进步速度"]
        prog = self._find_dim(dimensions, "进步速度")
        trend = self._calculate_trend(user_id, db)
        delta = trend * prog_cfg["trend_weight"]
        prog["value"] = self._clamp(prog["value"] + delta, prog_cfg["min"], prog_cfg["max"])

        self._save_dimensions(profile, dimensions, db)

        # 记忆：记录答题结果
        if is_correct:
            memory_service.add_memory(str(user_id), "achievement", f"答对了难度{difficulty}的题目")
        else:
            memory_service.add_memory(str(user_id), "weakness", f"答错了难度{difficulty}的题目，需加强")

    async def update_after_study(
        self,
        user_id: str,
        study_duration: int,
        resource_type: str,
        db: Session,
    ):
        """
        学习后更新维度
        - 学习态度：持续学习时间越长态度越好
        - 实践能力：练习代码/题目则提升
        """
        profile = db.query(StudentProfile).filter(
            StudentProfile.user_id == user_id
        ).first()

        if not profile:
            return

        dimensions = self._get_current_dimensions(profile)
        duration_min = study_duration / 60.0  # 转换为分钟

        # --- 学习态度 ---
        att_cfg = self.CONFIG["学习态度"]
        att = self._find_dim(dimensions, "学习态度")
        delta = min(
            att_cfg["max_bonus_per_session"],
            duration_min * att_cfg["duration_base"],
        )
        att["value"] = self._clamp(att["value"] + delta, att_cfg["min"], att_cfg["max"])

        # --- 实践能力 ---
        pra_cfg = self.CONFIG["实践能力"]
        pra = self._find_dim(dimensions, "实践能力")
        practice_types = {"code", "exercise", "coding", "questions", "project"}
        if resource_type and resource_type.lower() in practice_types:
            pra["value"] = self._clamp(
                pra["value"] + pra_cfg["practice_bonus"],
                pra_cfg["min"],
                pra_cfg["max"],
            )
        else:
            pra["value"] = self._clamp(
                pra["value"] + pra_cfg["study_base"],
                pra_cfg["min"],
                pra_cfg["max"],
            )

        self._save_dimensions(profile, dimensions, db)

    # ------------------------------------------------------------------
    # 内部辅助方法
    # ------------------------------------------------------------------

    def _get_current_dimensions(self, profile) -> List[Dict]:
        """获取当前6维度数据，缺失的维度自动补齐"""
        if not profile.profile_data:
            profile.profile_data = {}

        dims = profile.profile_data.get("dimensions", [])

        # 保证所有维度都存在
        existing_names = {d["name"] for d in dims}
        for name in self.DIMENSIONS:
            if name not in existing_names:
                dims.append({"name": name, "value": self.DEFAULT_VALUE})

        # 按固定顺序排列
        order = {name: i for i, name in enumerate(self.DIMENSIONS)}
        dims.sort(key=lambda d: order.get(d["name"], 99))

        return dims

    def _save_dimensions(self, profile, dimensions: List[Dict], db: Session):
        """保存更新后的维度数据"""
        # 取整保留一位小数
        for d in dimensions:
            d["value"] = round(d["value"], 1)

        if profile.profile_data is None:
            profile.profile_data = {}
        profile.profile_data["dimensions"] = dimensions
        db.commit()

    def _find_dim(self, dimensions: List[Dict], name: str) -> Dict:
        """在维度列表中查找指定维度，找不到则创建"""
        for d in dimensions:
            if d["name"] == name:
                return d
        new_dim = {"name": name, "value": self.DEFAULT_VALUE}
        dimensions.append(new_dim)
        return new_dim

    @staticmethod
    def _clamp(value: float, min_val: float, max_val: float) -> float:
        return max(min_val, min(max_val, value))

    @staticmethod
    def _get_consecutive_correct(user_id: str, db: Session) -> int:
        """获取用户最近连续答对次数"""
        recent = (
            db.query(AnswerRecord)
            .filter(AnswerRecord.user_id == user_id)
            .order_by(AnswerRecord.created_at.desc())
            .limit(20)
            .all()
        )
        count = 0
        for record in recent:
            if record.is_correct:
                count += 1
            else:
                break
        return count

    @staticmethod
    def _calculate_trend(user_id: str, db: Session) -> float:
        """
        计算近期正确率趋势
        正值 = 进步，负值 = 退步
        将最近20题分为前后两组，比较正确率差异
        """
        recent = (
            db.query(AnswerRecord)
            .filter(AnswerRecord.user_id == user_id)
            .order_by(AnswerRecord.created_at.desc())
            .limit(20)
            .all()
        )

        if len(recent) < 4:
            return 0.0

        mid = len(recent) // 2
        # recent[0] 是最新，所以前半段 = 近期，后半段 = 之前
        recent_half = recent[:mid]
        older_half = recent[mid:]

        recent_rate = sum(1 for r in recent_half if r.is_correct) / len(recent_half)
        older_rate = sum(1 for r in older_half if r.is_correct) / len(older_half)

        # 差值乘以缩放系数（每10%进步给1分）
        return (recent_rate - older_rate) * 10


# 全局单例
dimension_updater = DimensionUpdater()
