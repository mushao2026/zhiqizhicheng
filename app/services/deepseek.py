import json
from collections import Counter
import httpx
from typing import List, Dict, Any, Optional
from app.core.config import settings


class DeepSeekService:
    def __init__(self):
        self.api_key = settings.DEEPSEEK_API_KEY
        self.base_url = settings.DEEPSEEK_BASE_URL
        self.model = settings.DEEPSEEK_MODEL

    async def chat_completion(
        self,
        messages: List[Dict[str, str]],
        temperature: float = 0.7,
        max_tokens: int = 2000
    ) -> str:
        """调用DeepSeek聊天完成API"""
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

        payload = {
            "model": self.model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens
        }

        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                f"{self.base_url}/chat/completions",
                headers=headers,
                json=payload
            )
            response.raise_for_status()
            result = response.json()
            return result["choices"][0]["message"]["content"]

    def _parse_json_response(self, text: str) -> Dict[str, Any]:
        """从模型响应中提取 JSON 结果。"""
        stripped = text.strip()

        candidates = [stripped]
        if "```json" in stripped:
            candidates.append(stripped.split("```json", 1)[1].split("```", 1)[0].strip())
        if "```" in stripped:
            candidates.append(stripped.split("```", 1)[1].split("```", 1)[0].strip())

        start = stripped.find("{")
        end = stripped.rfind("}")
        if start != -1 and end != -1 and end > start:
            candidates.append(stripped[start:end + 1])

        for candidate in candidates:
            try:
                return json.loads(candidate)
            except Exception:
                continue

        return {"raw_content": text}

    async def generate_learning_path(
        self,
        learning_goal: str,
        current_level: int,
        learning_style: Optional[str] = None
    ) -> Dict[str, Any]:
        """生成学习路线"""
        prompt = f"""你是一个专业的学习规划师。根据学生的以下信息，生成一个详细的学习路线：
- 学习目标：{learning_goal}
- 当前水平：{current_level}/10
- 学习风格：{learning_style or '未指定'}

请生成包含5-10个阶段的学习路线，以JSON格式返回，格式如下：
{{
    "title": "学习路线标题",
    "description": "路线描述",
    "subject": "学科",
    "difficulty": "难度等级",
    "total_stages": 阶段数量,
    "stages": [
        {{
            "stage_number": 1,
            "stage_name": "阶段名称",
            "learning_content": "学习内容描述",
            "estimated_time": "预计时间",
            "learning_resources": ["资源1", "资源2"],
            "assessment_method": "评估方式"
        }}
    ]
}}

只返回JSON，不要其他说明文字。"""

        messages = [{"role": "user", "content": prompt}]
        response = await self.chat_completion(messages, temperature=0.3)

        # 解析JSON响应
        import json
        try:
            # 尝试提取JSON部分
            if "```json" in response:
                json_str = response.split("```json")[1].split("```")[0].strip()
            elif "```" in response:
                json_str = response.split("```")[1].split("```")[0].strip()
            else:
                json_str = response.strip()

            return json.loads(json_str)
        except:
            # 如果解析失败，返回基础结构
            return {
                "title": f"{learning_goal}学习路线",
                "description": response,
                "subject": learning_goal,
                "difficulty": "中级",
                "total_stages": 5,
                "stages": []
            }

    async def generate_questions(
        self,
        knowledge_point: str,
        difficulty: int,
        count: int = 5
    ) -> List[Dict[str, Any]]:
        """生成练习题"""
        difficulty_map = {1: "入门", 2: "初级", 3: "中级", 4: "高级", 5: "专家"}

        prompt = f"""根据以下知识点，生成{count}道练习题：
- 知识点：{knowledge_point}
- 难度：{difficulty_map.get(difficulty, '中级')}
- 题型：选择题、填空题、简答题混合

以JSON格式返回，格式如下：
{{
    "questions": [
        {{
            "question_text": "题目内容",
            "question_type": "choice/fill/essay",
            "options": {{"A": "选项A", "B": "选项B", "C": "选项C", "D": "选项D"}},
            "correct_answer": "正确答案",
            "explanation": "详细解析",
            "knowledge_points": ["知识点1", "知识点2"],
            "difficulty": {difficulty}
        }}
    ]
}}

只返回JSON，不要其他说明文字。"""

        messages = [{"role": "user", "content": prompt}]
        response = await self.chat_completion(messages, temperature=0.5)

        import json
        try:
            if "```json" in response:
                json_str = response.split("```json")[1].split("```")[0].strip()
            elif "```" in response:
                json_str = response.split("```")[1].split("```")[0].strip()
            else:
                json_str = response.strip()

            data = json.loads(json_str)
            return data.get("questions", [])
        except:
            return []

    async def generate_ppt_outline(
        self,
        topic: str,
        stage: int
    ) -> Dict[str, Any]:
        """生成PPT大纲"""
        prompt = f"""为以下主题生成一个PPT大纲：
- 主题：{topic}
- 阶段：第{stage}阶段

以JSON格式返回，格式如下：
{{
    "title": "PPT标题",
    "slides": [
        {{
            "slide_number": 1,
            "title": "幻灯片标题",
            "content": ["要点1", "要点2", "要点3"],
            "notes": "演讲备注"
        }}
    ]
}}

只返回JSON，不要其他说明文字。"""

        messages = [{"role": "user", "content": prompt}]
        response = await self.chat_completion(messages, temperature=0.4)

        import json
        try:
            if "```json" in response:
                json_str = response.split("```json")[1].split("```")[0].strip()
            elif "```" in response:
                json_str = response.split("```")[1].split("```")[0].strip()
            else:
                json_str = response.strip()

            return json.loads(json_str)
        except:
            return {"title": topic, "slides": []}

    async def analyze_wrong_answer(
        self,
        question: str,
        correct_answer: str,
        user_answer: str
    ) -> str:
        """分析错题"""
        prompt = f"""分析学生的错题：
题目：{question}
正确答案：{correct_answer}
学生答案：{user_answer}

请分析：
1. 错误原因
2. 知识点薄弱环节
3. 改进建议
4. 相关知识点复习要点"""

        messages = [{"role": "user", "content": prompt}]
        return await self.chat_completion(messages, temperature=0.3)

    async def generate_wrong_question_summary(
        self,
        topic: str,
        wrong_questions: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """生成整份错题学习总结。"""

        # 序列化时处理datetime
        def _json_default(obj):
            if hasattr(obj, 'isoformat'):
                return obj.isoformat()
            return str(obj)

        prompt = f"""你是一位专业的学习诊断老师。请基于下面的错题记录，输出一份结构化错题学习总结。

主题：{topic}
错题数量：{len(wrong_questions)}
错题数据：
{json.dumps(wrong_questions, ensure_ascii=False, indent=2, default=_json_default)}

请严格返回 JSON，对象格式如下：
{{
  "report_summary": {{
    "core_issue": "一句话总结当前最核心的问题",
    "accuracy_risk": "高/中/低",
    "top_weak_points": ["薄弱点1", "薄弱点2", "薄弱点3"],
    "top_mistake_patterns": ["错误模式1", "错误模式2", "错误模式3"]
  }},
  "knowledge_breakdown": [
    {{
      "knowledge_point": "知识点名称",
      "count": 2,
      "reason": "为什么这里容易错"
    }}
  ],
  "question_reviews": [
    {{
      "question_id": "题目ID",
      "question_text": "题目内容",
      "user_answer": "学生答案",
      "correct_answer": "正确答案",
      "mistake_reason": "错因分析",
      "review_focus": "复习重点"
    }}
  ],
  "study_plan": {{
    "today": ["今天立刻完成的动作"],
    "this_week": ["本周复习安排"],
    "next_week": ["下周巩固安排"]
  }},
  "recommended_actions": ["下一步行动1", "下一步行动2", "下一步行动3"]
}}

要求：
1. 结合具体错题，不要空泛
2. knowledge_breakdown 最多 5 条，按重要性排序
3. question_reviews 最多 5 条，优先挑最典型的错题
4. study_plan 要具体到可执行动作
5. 只返回 JSON，不要解释文字"""

        messages = [{"role": "user", "content": prompt}]
        response = await self.chat_completion(messages, temperature=0.3, max_tokens=2500)
        parsed = self._parse_json_response(response)
        if "raw_content" in parsed:
            return self._build_wrong_question_summary_fallback(topic, wrong_questions)
        return parsed

    def _build_wrong_question_summary_fallback(
        self,
        topic: str,
        wrong_questions: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """当模型 JSON 解析失败时，基于错题数据生成一个可用的本地总结。"""
        knowledge_counter: Counter[str] = Counter()
        type_counter: Counter[str] = Counter()

        for item in wrong_questions:
            knowledge_points = item.get("knowledge_points") or []
            if isinstance(knowledge_points, list):
                knowledge_counter.update(str(point) for point in knowledge_points if point)
            elif knowledge_points:
                knowledge_counter.update([str(knowledge_points)])

            qtype = item.get("question_type") or "unknown"
            type_counter.update([qtype])

        top_weak_points = [name for name, _ in knowledge_counter.most_common(3)]
        if not top_weak_points:
            top_weak_points = ["基础概念理解不稳", "答题时关键信息提取不足", "复盘和巩固不够"]

        top_patterns = []
        for qtype, count in type_counter.most_common(3):
            label = {
                "choice": "选择题判断不够稳，容易被干扰项带偏",
                "fill": "填空题关键概念记忆不牢",
                "essay": "简答题表达与逻辑组织不够清晰",
                "true_false": "判断题对概念边界把握不清",
                "programming": "编程题解题步骤和实现细节不够扎实",
            }.get(qtype, f"{qtype} 题型错误较多")
            top_patterns.append(f"{label}（{count}次）")

        knowledge_breakdown = []
        for name, count in knowledge_counter.most_common(5):
            knowledge_breakdown.append({
                "knowledge_point": name,
                "count": count,
                "reason": "该知识点重复出错，说明概念理解和题型迁移能力还不稳定。"
            })

        question_reviews = []
        for item in wrong_questions[:5]:
            question_reviews.append({
                "question_id": item.get("question_id", ""),
                "question_text": item.get("question_text", ""),
                "user_answer": item.get("user_answer", ""),
                "correct_answer": item.get("correct_answer", ""),
                "mistake_reason": "对题干关键信息和相关知识点的匹配不够准确。",
                "review_focus": item.get("explanation") or "先回到基础概念，再用同类型题做二次练习。"
            })

        return {
            "report_summary": {
                "core_issue": f"{topic}相关错题显示当前主要问题集中在高频知识点反复出错和复盘闭环不足。",
                "accuracy_risk": "高" if len(wrong_questions) >= 8 else "中" if len(wrong_questions) >= 4 else "低",
                "top_weak_points": top_weak_points,
                "top_mistake_patterns": top_patterns or ["错题分布较散，需要逐题复盘建立稳定解题步骤。"],
            },
            "knowledge_breakdown": knowledge_breakdown,
            "question_reviews": question_reviews,
            "study_plan": {
                "today": [
                    "先复盘本次总结中的重点错题，重新写出正确解题步骤。",
                    "把最高频的 1-2 个薄弱知识点整理成自己的笔记。"
                ],
                "this_week": [
                    "围绕高频薄弱知识点完成一轮同类型练习。",
                    "每天抽 15-20 分钟回看错题，记录再次出错原因。"
                ],
                "next_week": [
                    "用新的综合题验证是否真正掌握薄弱点。",
                    "将本轮错题总结更新为新的复盘清单，形成稳定闭环。"
                ]
            },
            "recommended_actions": [
                "优先处理重复出现的薄弱知识点，而不是平均分配精力。",
                "每道错题至少补一题同类型变式题，确认不是偶然做对。",
                "一周后回测本次错题，验证复习是否真正生效。"
            ]
        }

    async def chat(
        self,
        user_message: str,
        history: List[Dict[str, str]] = None
    ) -> str:
        """智能对话"""
        messages = history or []
        messages.append({"role": "user", "content": user_message})

        return await self.chat_completion(messages, temperature=0.7)


deepseek_service = DeepSeekService()
