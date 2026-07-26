"""
资源质量评估服务 - 纯规则引擎
基于内容长度、结构、关键词等规则评估生成资源的质量。
"""
import re
import json
import logging
from typing import Dict, List

logger = logging.getLogger(__name__)


class QualityService:
    """纯规则引擎质量评估服务 —— 多维度打分（完整性/结构/可读性/题型/难度等），自动生成改进建议"""

    async def evaluate_resource(
        self, resource_type: str, content: str, topic: str
    ) -> Dict:
        """评估入口：根据资源类型分派不同评估维度，返回综合评分和改进建议"""
        scores: Dict[str, float] = {}

        if resource_type == "course_document":
            scores["completeness"] = self._check_completeness(content, topic)
            scores["structure"] = self._check_structure(content)
            scores["readability"] = self._check_readability(content)
        elif resource_type == "questions":
            scores["variety"] = self._check_question_variety(content)
            scores["difficulty_range"] = self._check_difficulty_range(content)
            scores["explanation_quality"] = self._check_explanation(content)
        elif resource_type == "code_cases":
            scores["runnability"] = self._check_code_quality(content)
            scores["comment_quality"] = self._check_comments(content)
        elif resource_type == "mindmap":
            scores["hierarchy"] = self._check_mindmap_hierarchy(content)
            scores["coverage"] = self._check_mindmap_coverage(content, topic)
        else:
            # 通用评估
            scores["completeness"] = self._check_completeness(content, topic)
            scores["structure"] = self._check_structure(content)

        overall = sum(scores.values()) / len(scores) if scores else 0

        return {
            "overall_score": round(overall, 1),
            "dimension_scores": {k: round(v, 1) for k, v in scores.items()},
            "suggestions": self._generate_suggestions(scores, resource_type),
        }

    # ====================================================================
    # 课程文档评估
    # ====================================================================

    @staticmethod
    def _check_completeness(content: str, topic: str) -> float:
        """检查内容完整性：长度、主题覆盖、关键词出现"""
        score = 0.0
        length = len(content)

        # 长度评分 (0-30)
        if length >= 3000:
            score += 30
        elif length >= 1500:
            score += 20
        elif length >= 500:
            score += 10

        # 主题关键词覆盖 (0-40)
        topic_chars = set(re.findall(r"[一-鿿]", topic))
        if topic_chars:
            covered = sum(1 for c in topic_chars if c in content)
            score += 40 * (covered / len(topic_chars))

        # 必备章节检查 (0-30)
        required_sections = ["目标", "概述", "总结", "小结", "要点"]
        found = sum(1 for s in required_sections if s in content)
        score += 30 * (found / len(required_sections))

        return min(score, 100)

    @staticmethod
    def _check_structure(content: str) -> float:
        """检查文档结构：标题层级、列表、格式"""
        score = 0.0

        # 标题层级检查 (0-40)
        h1_count = len(re.findall(r"^# ", content, re.MULTILINE))
        h2_count = len(re.findall(r"^## ", content, re.MULTILINE))
        h3_count = len(re.findall(r"^### ", content, re.MULTILINE))

        if h1_count >= 1:
            score += 10
        if h2_count >= 3:
            score += 15
        elif h2_count >= 1:
            score += 8
        if h3_count >= 2:
            score += 15
        elif h3_count >= 1:
            score += 8

        # 列表使用 (0-20)
        list_count = len(re.findall(r"^[\s]*[-*\d]+[.)] ", content, re.MULTILINE))
        if list_count >= 5:
            score += 20
        elif list_count >= 2:
            score += 12

        # 代码块/高亮 (0-20)
        code_blocks = len(re.findall(r"```", content))
        bold_count = len(re.findall(r"\*\*[^*]+\*\*", content))
        if code_blocks >= 2:
            score += 10
        if bold_count >= 3:
            score += 10
        elif bold_count >= 1:
            score += 5

        # 段落分布 (0-20)
        paragraphs = [p for p in content.split("\n\n") if p.strip()]
        if len(paragraphs) >= 5:
            score += 20
        elif len(paragraphs) >= 3:
            score += 12

        return min(score, 100)

    @staticmethod
    def _check_readability(content: str) -> float:
        """检查可读性：段落长度、句式变化"""
        score = 0.0
        paragraphs = [p.strip() for p in content.split("\n\n") if p.strip()]

        if not paragraphs:
            return 0.0

        # 段落长度适中 (0-40)
        avg_len = sum(len(p) for p in paragraphs) / len(paragraphs)
        if 100 <= avg_len <= 500:
            score += 40
        elif 50 <= avg_len <= 800:
            score += 25
        else:
            score += 10

        # 句子数量 (0-30)
        sentences = re.split(r"[。！？.!?\n]", content)
        sentences = [s for s in sentences if s.strip()]
        if len(sentences) >= 20:
            score += 30
        elif len(sentences) >= 10:
            score += 20
        elif len(sentences) >= 5:
            score += 10

        # 标点使用合理 (0-30)
        punctuation_count = len(re.findall(r"[，。！？、；：,.:;!?]", content))
        punctuation_ratio = punctuation_count / max(len(content), 1)
        if 0.02 <= punctuation_ratio <= 0.15:
            score += 30
        elif 0.01 <= punctuation_ratio <= 0.2:
            score += 20

        return min(score, 100)

    # ====================================================================
    # 题库评估
    # ====================================================================

    @staticmethod
    def _check_question_variety(content: str) -> float:
        """检查题型多样性"""
        score = 0.0

        # 尝试解析 JSON
        parsed = None
        if isinstance(content, dict):
            parsed = content
        elif isinstance(content, str):
            try:
                parsed = json.loads(content)
            except (json.JSONDecodeError, TypeError):
                # 尝试提取 JSON
                try:
                    start = content.index("{")
                    end = content.rindex("}") + 1
                    parsed = json.loads(content[start:end])
                except (ValueError, json.JSONDecodeError):
                    pass

        if not parsed or not isinstance(parsed, dict):
            return 30.0  # 无法解析时给基础分

        questions = parsed.get("questions", [])
        if not questions:
            return 0.0

        # 题型分布 (0-50)
        types = set()
        for q in questions:
            q_type = q.get("question_type", "")
            types.add(q_type)

        if len(types) >= 3:
            score += 50
        elif len(types) >= 2:
            score += 35
        elif len(types) >= 1:
            score += 20

        # 题目数量 (0-50)
        q_count = len(questions)
        if 5 <= q_count <= 10:
            score += 50
        elif 3 <= q_count <= 15:
            score += 35
        elif q_count >= 1:
            score += 20

        return min(score, 100)

    @staticmethod
    def _check_difficulty_range(content: str) -> float:
        """检查难度梯度覆盖"""
        score = 0.0

        parsed = None
        if isinstance(content, dict):
            parsed = content
        elif isinstance(content, str):
            try:
                parsed = json.loads(content)
            except (json.JSONDecodeError, TypeError):
                try:
                    start = content.index("{")
                    end = content.rindex("}") + 1
                    parsed = json.loads(content[start:end])
                except (ValueError, json.JSONDecodeError):
                    pass

        if not parsed or not isinstance(parsed, dict):
            return 30.0

        questions = parsed.get("questions", [])
        difficulties = [
            q.get("difficulty", 5) for q in questions if q.get("difficulty")
        ]

        if not difficulties:
            return 20.0

        # 难度范围 (0-60)
        diff_range = max(difficulties) - min(difficulties)
        if diff_range >= 5:
            score += 60
        elif diff_range >= 3:
            score += 40
        elif diff_range >= 1:
            score += 20

        # 中等难度题目存在 (0-40)
        mid_count = sum(1 for d in difficulties if 3 <= d <= 7)
        if mid_count >= len(difficulties) * 0.3:
            score += 40
        elif mid_count >= 1:
            score += 20

        return min(score, 100)

    @staticmethod
    def _check_explanation(content: str) -> float:
        """检查解析质量"""
        score = 0.0

        parsed = None
        if isinstance(content, dict):
            parsed = content
        elif isinstance(content, str):
            try:
                parsed = json.loads(content)
            except (json.JSONDecodeError, TypeError):
                try:
                    start = content.index("{")
                    end = content.rindex("}") + 1
                    parsed = json.loads(content[start:end])
                except (ValueError, json.JSONDecodeError):
                    pass

        if not parsed or not isinstance(parsed, dict):
            return 30.0

        questions = parsed.get("questions", [])
        if not questions:
            return 0.0

        # 解析覆盖率 (0-50)
        with_explanation = sum(
            1 for q in questions if q.get("explanation") and len(q["explanation"]) > 5
        )
        score += 50 * (with_explanation / len(questions))

        # 解析平均长度 (0-50)
        explanations = [
            q["explanation"] for q in questions if q.get("explanation")
        ]
        if explanations:
            avg_len = sum(len(e) for e in explanations) / len(explanations)
            if avg_len >= 30:
                score += 50
            elif avg_len >= 15:
                score += 30
            elif avg_len >= 5:
                score += 15

        return min(score, 100)

    # ====================================================================
    # 代码案例评估
    # ====================================================================

    @staticmethod
    def _check_code_quality(content: str) -> float:
        """检查代码质量：代码块存在、完整性"""
        score = 0.0

        # 代码块数量 (0-40)
        code_blocks = re.findall(r"```[\w]*\n(.*?)```", content, re.DOTALL)
        if len(code_blocks) >= 3:
            score += 40
        elif len(code_blocks) >= 2:
            score += 30
        elif len(code_blocks) >= 1:
            score += 15

        # 代码行数 (0-30)
        total_code_lines = sum(
            len(cb.strip().split("\n")) for cb in code_blocks
        )
        if total_code_lines >= 30:
            score += 30
        elif total_code_lines >= 15:
            score += 20
        elif total_code_lines >= 5:
            score += 10

        # 运行结果/输出说明 (0-30)
        output_indicators = ["输出", "运行结果", "结果", "output", "预期"]
        found = sum(1 for ind in output_indicators if ind.lower() in content.lower())
        score += 30 * (found / len(output_indicators))

        return min(score, 100)

    @staticmethod
    def _check_comments(content: str) -> float:
        """检查注释质量"""
        score = 0.0

        code_blocks = re.findall(r"```[\w]*\n(.*?)```", content, re.DOTALL)
        if not code_blocks:
            return 20.0

        total_lines = 0
        comment_lines = 0
        for block in code_blocks:
            lines = block.strip().split("\n")
            total_lines += len(lines)
            for line in lines:
                stripped = line.strip()
                if any(
                    stripped.startswith(p)
                    for p in ["#", "//", "/*", "*", "<!--", "'''", '"""']
                ):
                    comment_lines += 1

        # 注释比例 (0-60)
        if total_lines > 0:
            ratio = comment_lines / total_lines
            if 0.15 <= ratio <= 0.5:
                score += 60
            elif 0.08 <= ratio <= 0.6:
                score += 40
            elif ratio > 0:
                score += 20

        # 详细说明段落 (0-40)
        explanation_keywords = ["解析", "说明", "解释", "知识点", "注意", "说明"]
        found = sum(1 for kw in explanation_keywords if kw in content)
        score += 40 * (found / len(explanation_keywords))

        return min(score, 100)

    # ====================================================================
    # 思维导图评估
    # ====================================================================

    @staticmethod
    def _check_mindmap_hierarchy(content: str) -> float:
        """检查思维导图层级结构"""
        score = 0.0

        # 检查是否有 Markdown 列表或缩进结构
        list_items = re.findall(r"^(\s*)[-*+] ", content, re.MULTILINE)
        numbered_items = re.findall(r"^(\s*)\d+[.)] ", content, re.MULTILINE)
        all_items = list_items + numbered_items

        if len(all_items) >= 10:
            score += 40
        elif len(all_items) >= 5:
            score += 25

        # 层级深度
        indent_levels = set()
        for indent in all_items:
            level = len(indent) // 2
            indent_levels.add(level)

        if len(indent_levels) >= 3:
            score += 30
        elif len(indent_levels) >= 2:
            score += 20

        # 标题结构
        headings = re.findall(r"^#{1,4} ", content, re.MULTILINE)
        if len(headings) >= 3:
            score += 30
        elif len(headings) >= 1:
            score += 15

        return min(score, 100)

    @staticmethod
    def _check_mindmap_coverage(content: str, topic: str) -> float:
        """检查思维导图对主题的覆盖"""
        score = 0.0
        topic_chars = set(re.findall(r"[一-鿿]", topic))

        if topic_chars:
            covered = sum(1 for c in topic_chars if c in content)
            score += 60 * (covered / len(topic_chars))

        # 内容丰富度
        length = len(content)
        if length >= 500:
            score += 40
        elif length >= 200:
            score += 25
        elif length >= 50:
            score += 10

        return min(score, 100)

    # ====================================================================
    # 建议生成
    # ====================================================================

    @staticmethod
    def _generate_suggestions(scores: Dict[str, float], resource_type: str) -> List[str]:
        """低分维度自动映射改进建议，阈值60分以下触发"""
        suggestions: List[str] = []
        threshold = 60

        suggestion_map = {
            "completeness": "建议补充更多与主题相关的知识点，增加内容篇幅和覆盖范围。",
            "structure": "建议优化文档结构，增加标题层级（#/##/###）、列表和格式化元素。",
            "readability": "建议优化段落长度和句式，适当增加标点符号，使内容更易阅读。",
            "variety": "建议增加更多题型（选择题、填空题、简答题混合出题）。",
            "difficulty_range": "建议覆盖更广的难度范围，从基础到进阶循序渐进。",
            "explanation_quality": "建议为每道题增加详细的解析说明，帮助学生理解错误原因。",
            "runnability": "建议增加完整的可运行代码块，并附上运行结果说明。",
            "comment_quality": "建议增加代码注释，解释关键逻辑和知识点。",
            "hierarchy": "建议优化思维导图的层级结构，增加更多分支和子节点。",
            "coverage": "建议补充更多与主题相关的内容节点。",
        }

        for dim, score in scores.items():
            if score < threshold and dim in suggestion_map:
                suggestions.append(suggestion_map[dim])

        if not suggestions:
            suggestions.append("资源质量良好，继续保持！")

        return suggestions


# 全局单例
quality_service = QualityService()
