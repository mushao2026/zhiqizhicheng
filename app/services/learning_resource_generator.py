"""
多类型学习资源生成服务
支持：课程文档、思维导图、练习题、拓展阅读、代码实操案例、学习评估报告、QQ邮箱发送
"""
import json
import httpx
from typing import List, Dict, Any, Optional
from app.core.config import settings


class LearningResourceGenerator:
    def __init__(self):
        # 优先使用 DeepSeek API（更稳定）
        self.use_deepseek = True
        self.deepseek_api_key = settings.DEEPSEEK_API_KEY
        self.deepseek_base_url = settings.DEEPSEEK_BASE_URL
        self.deepseek_model = settings.DEEPSEEK_MODEL

        # 讯飞 API 作为备用
        self.xfyun_api_password = settings.XFYUN_API_PASSWORD
        self.xfyun_base_url = settings.XFYUN_BASE_URL
        self.xfyun_model = settings.XFYUN_MODEL

    async def _call_llm(self, system_prompt: str, user_prompt: str) -> str:
        """调用 LLM（优先 DeepSeek，失败则尝试讯飞）"""
        # 先尝试 DeepSeek
        if self.use_deepseek:
            try:
                return await self._call_deepseek(system_prompt, user_prompt)
            except Exception as e:
                print(f"DeepSeek API 调用失败: {e}，尝试讯飞 API")

        # DeepSeek 失败，尝试讯飞
        try:
            return await self._call_xfyun(system_prompt, user_prompt)
        except Exception as e:
            raise Exception(f"所有 LLM API 调用失败: {str(e)}")

    async def _call_deepseek(self, system_prompt: str, user_prompt: str) -> str:
        """调用 DeepSeek API"""
        payload = {
            "model": self.deepseek_model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            "stream": False,
            "max_tokens": 4096,
            "temperature": 0.7
        }
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {self.deepseek_api_key}"
        }
        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(
                f"{self.deepseek_base_url}/chat/completions",
                json=payload,
                headers=headers
            )
            response.raise_for_status()
            result = response.json()
            return result["choices"][0]["message"]["content"]

    async def _call_xfyun(self, system_prompt: str, user_prompt: str) -> str:
        """调用讯飞星火大模型"""
        payload = {
            "model": self.xfyun_model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            "stream": False,
            "max_tokens": 4096,
            "temperature": 0.7
        }
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {self.xfyun_api_password}"
        }
        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(
                f"{self.xfyun_base_url}/chat/completions",
                json=payload,
                headers=headers
            )
            response.raise_for_status()
            result = response.json()
            return result["choices"][0]["message"]["content"]

    def _parse_json_response(self, text: str) -> dict:
        """从LLM响应中提取JSON，多重策略容错"""
        import re

        def _repair_json(s: str) -> str:
            # LLM 经常在 JSON 字符串值内放字面换行/制表符，导致 json.loads 失败
            # 逐字符遍历，在字符串内把控制字符转成转义序列
            result = []
            in_string = False
            escape_next = False
            for ch in s:
                if escape_next:
                    result.append(ch)
                    escape_next = False
                    continue
                if ch == '\\':
                    result.append(ch)
                    escape_next = True
                    continue
                if ch == '"':
                    result.append(ch)
                    in_string = not in_string
                    continue
                if in_string:
                    if ch == '\n':
                        result.append('\\n')
                    elif ch == '\r':
                        result.append('\\r')
                    elif ch == '\t':
                        result.append('\\t')
                    else:
                        result.append(ch)
                else:
                    result.append(ch)
            return ''.join(result)

        def _try_parse(s: str):
            try:
                return json.loads(s)
            except Exception:
                pass
            try:
                return json.loads(_repair_json(s))
            except Exception:
                pass
            return None

        # 策略0：直接解析（新 prompt 返回纯 JSON 时直接命中）
        stripped = text.strip()
        parsed = _try_parse(stripped)
        if parsed is not None:
            return parsed

        # 策略1：用正则提取 ```json ... ``` 块（贪婪匹配，避免内嵌 ``` 干扰）
        m = re.search(r'```json\s*([\s\S]*?)```', text)
        if m:
            parsed = _try_parse(m.group(1).strip())
            if parsed is not None:
                return parsed

        # 策略2：提取任意 ``` ... ``` 块
        m = re.search(r'```\w*\s*([\s\S]*?)```', text)
        if m:
            parsed = _try_parse(m.group(1).strip())
            if parsed is not None:
                return parsed

        # 策略3：找最外层 { ... }
        start = text.find('{')
        end = text.rfind('}')
        if start != -1 and end != -1 and end > start:
            parsed = _try_parse(text[start:end + 1])
            if parsed is not None:
                return parsed

        # 策略4：正则匹配最大 JSON 对象
        matches = re.findall(r'\{[\s\S]*\}', text)
        if matches:
            parsed = _try_parse(max(matches, key=len))
            if parsed is not None:
                return parsed

        return {"raw_content": text}

    # ============ 1. 课程讲解文档生成 ============
    async def generate_course_document(
        self,
        topic: str,
        knowledge_level: int = 5,
        learning_style: str = "综合"
    ) -> Dict[str, Any]:
        """生成专业课程讲解文档"""
        system_prompt = "你是一位资深的课程设计师和教育专家，擅长撰写结构清晰、内容详实的专业课程文档。"

        user_prompt = f"""请为主题「{topic}」生成一份专业的课程讲解文档。
学生的知识水平：{knowledge_level}/10
学习风格偏好：{learning_style}

请按以下结构生成完整的Markdown格式文档：

# {topic} - 课程讲解

## 一、课程概述
- 学习目标
- 前置知识要求
- 预计学习时长

## 二、核心概念讲解
（详细解释核心概念，配合示例说明）

## 三、知识体系结构
（展示知识点的层级关系和逻辑连接）

## 四、重点难点剖析
（深入分析关键知识点和常见误区）

## 五、实践应用场景
（结合实际案例说明知识应用）

## 六、知识总结与回顾
（归纳要点，形成知识网络）

## 七、课后思考题
（3-5道思考题，检验理解程度）

要求：
1. 内容深度适配知识水平{knowledge_level}/10
2. 使用图表、对比表格等丰富表达
3. 关键概念用粗体标注
4. 总字数不少于2000字
5. 直接输出Markdown格式"""

        content = await self._call_llm(system_prompt, user_prompt)
        return {
            "type": "course_document",
            "topic": topic,
            "format": "markdown",
            "content": content,
            "metadata": {
                "knowledge_level": knowledge_level,
                "learning_style": learning_style
            }
        }

    # ============ 2. 知识思维导图生成 ============
    async def generate_mindmap(
        self,
        topic: str,
        depth: int = 3
    ) -> Dict[str, Any]:
        """生成知识思维导图（Markmap兼容格式）"""
        system_prompt = "你是一位知识管理专家，擅长将复杂知识组织成层次清晰的思维导图结构。"

        user_prompt = f"""请为主题「{topic}」生成一个Markdown格式的思维导图。
要求：
1. 使用多级标题（# ## ### ####）表示层级关系
2. 深度控制在{depth}层
3. 每个节点简洁明了（不超过15字）
4. 覆盖该主题的所有核心知识点
5. 逻辑层次清晰，从总到分
6. 叶子节点可以包含具体的关键词或概念
7. 直接输出Markdown格式的层级结构

示例格式：
# {topic}
## 基础知识
### 概念定义
#### 核心要素1
#### 核心要素2
### 基本原理
## 进阶内容
### 技术方法1
#### 步骤一
#### 步骤二
### 技术方法2
## 实践应用
### 场景A
### 场景B
## 前沿发展"""

        try:
            content = await self._call_llm(system_prompt, user_prompt)
        except Exception as e:
            # LLM 调用失败时，生成一个基础的思维导图模板
            content = self._generate_fallback_mindmap(topic, depth)
            return {
                "type": "mindmap",
                "topic": topic,
                "format": "markdown",
                "content": content,
                "depth": depth,
                "warning": f"LLM 调用失败，使用本地模板: {str(e)}"
            }

        return {
            "type": "mindmap",
            "topic": topic,
            "format": "markdown",
            "content": content,
            "depth": depth
        }

    @staticmethod
    def _generate_fallback_mindmap(topic: str, depth: int = 3) -> str:
        """生成备用的思维导图 Markdown 内容"""
        mindmap = f"""# {topic}

## 基础概念
### 定义与意义
- 核心概念解释
- 重要性分析
- 应用价值

### 核心术语
- 关键术语1
- 关键术语2
- 关键术语3

### 发展历史
- 起源与背景
- 重要里程碑
- 当前状态

## 理论基础
### 基本原理
- 原理1：核心机制
- 原理2：运作方式
- 原理3：关键特性

### 理论框架
- 框架结构
- 组成要素
- 相互关系

### 数学基础
- 基础公式
- 计算方法
- 推导过程

## 实践应用
### 应用场景
- 场景1：实际案例
- 场景2：典型应用
- 场景3：创新用法

### 实施步骤
- 步骤1：准备阶段
- 步骤2：执行阶段
- 步骤3：验证阶段

### 工具与技术
- 常用工具
- 技术栈
- 最佳实践

## 进阶内容
### 高级技巧
- 技巧1：优化方法
- 技巧2：性能提升
- 技巧3：问题解决

### 常见问题
- 问题1及解决方案
- 问题2及解决方案
- 问题3及解决方案

### 注意事项
- 关键要点
- 常见误区
- 避坑指南

## 学习路径
### 入门阶段
- 基础知识学习
- 简单实践练习
- 理解核心概念

### 进阶阶段
- 深入理论研究
- 复杂项目实践
- 技能综合运用

### 精通阶段
- 前沿技术探索
- 创新应用开发
- 知识体系构建

## 相关资源
### 学习资料
- 经典教材
- 在线课程
- 技术文档

### 实践项目
- 入门项目
- 进阶项目
- 综合项目

### 社区与交流
- 技术社区
- 开源项目
- 学习小组
"""
        return mindmap

    # ============ 2.1 KityMinder 思维导图（结构化 JSON） ============
    async def generate_kity_mindmap(
        self,
        topic: str,
        depth: int = 3,
    ) -> Dict[str, Any]:
        """
        生成 KityMinder 兼容的嵌套 JSON 思维导图。
        返回数据结构：
        {
            "type": "kity_mindmap",
            "topic": "...",
            "depth": 3,
            "data": {
                "root": {
                    "data": {"text": "..."},
                    "children": [
                        {"data": {"text": "..."}, "children": [...]},
                        ...
                    ]
                },
                "template": "default",
                "theme": "fresh-blue",
                "version": "1.4.43"
            }
        }
        """
        system_prompt = (
            "你是一位知识管理专家，擅长把复杂主题拆解成结构清晰的思维导图。"
            "你的输出必须是严格合法的 JSON，不包含任何注释、解释或代码块标记。"
        )

        user_prompt = f"""请为主题「{topic}」生成一份用于 KityMinder 思维导图渲染的 JSON。
要求：
1. 整体层级深度为 {depth} 层（包含根节点）
2. 每个节点必须是这种结构：{{"data": {{"text": "节点文字"}}, "children": [子节点列表]}}
3. 叶子节点不写 children 字段或写为空数组
4. 节点文字简洁（不超过 18 个字），覆盖主题核心知识点，从总到分
5. 二级节点（核心分支）至少 4 个，每个二级节点下要有 2~5 个子节点
6. 直接输出 JSON 对象，不要包裹 ```json``` 也不要任何解释文字

输出严格按以下格式：
{{
  "data": {{"text": "{topic}"}},
  "children": [
    {{
      "data": {{"text": "核心分支1"}},
      "children": [
        {{"data": {{"text": "子知识点A"}}}},
        {{"data": {{"text": "子知识点B"}}}}
      ]
    }},
    {{
      "data": {{"text": "核心分支2"}},
      "children": [
        {{"data": {{"text": "子知识点C"}}}},
        {{"data": {{"text": "子知识点D"}}}}
      ]
    }}
  ]
}}"""

        try:
            raw = await self._call_llm(system_prompt, user_prompt)
            parsed = self._parse_json_response(raw)
        except Exception as e:
            # LLM 不可用时给一个友好的占位树，避免前端"网络问题"假象
            return {
                "type": "kity_mindmap",
                "topic": topic,
                "depth": depth,
                "warning": f"LLM 调用失败，使用本地占位结构: {e}",
                "data": {
                    "root": self._fallback_demo_tree(topic),
                    "template": "default",
                    "theme": "fresh-blue",
                    "version": "1.4.43",
                },
            }

        if "raw_content" in parsed or "data" not in parsed:
            tree = self._fallback_tree_from_text(topic, raw if isinstance(raw, str) else "")
        else:
            tree = self._normalize_kity_node(parsed, default_text=topic)

        return {
            "type": "kity_mindmap",
            "topic": topic,
            "depth": depth,
            "data": {
                "root": tree,
                "template": "default",
                "theme": "fresh-blue",
                "version": "1.4.43",
            },
        }

    @staticmethod
    def _normalize_kity_node(node: Any, default_text: str = "节点") -> Dict[str, Any]:
        """把 LLM 返回的节点统一成 KityMinder 期望的 {data:{text}, children:[]} 形式。"""
        if not isinstance(node, dict):
            return {"data": {"text": str(node) if node is not None else default_text}, "children": []}
        data = node.get("data") if isinstance(node.get("data"), dict) else {}
        text = data.get("text") or node.get("text") or node.get("topic") or default_text
        text = str(text).strip()[:60] or default_text
        normalized: Dict[str, Any] = {"data": {"text": text}}
        children = node.get("children") or []
        if isinstance(children, list) and children:
            normalized["children"] = [
                LearningResourceGenerator._normalize_kity_node(c, default_text=text)
                for c in children
            ]
        return normalized

    @staticmethod
    def _fallback_tree_from_text(topic: str, text: str) -> Dict[str, Any]:
        """如果 LLM 没返回合法 JSON，从 markdown 标题或纯文本构造一个简单树。"""
        children = []
        if text:
            for line in text.splitlines():
                line = line.strip()
                if not line:
                    continue
                stripped = line.lstrip("-*•").lstrip("# ").strip()
                if stripped and stripped != topic and len(children) < 8:
                    children.append({"data": {"text": stripped[:30]}})
        if not children:
            children = [{"data": {"text": "暂无子节点，请重试生成"}}]
        return {"data": {"text": topic}, "children": children}

    @staticmethod
    def _fallback_demo_tree(topic: str) -> Dict[str, Any]:
        """LLM 不可用时使用的演示树，让前端能正常渲染。"""
        return {
            "data": {"text": topic},
            "children": [
                {
                    "data": {"text": "基础概念"},
                    "children": [
                        {"data": {"text": "定义与意义"}},
                        {"data": {"text": "核心术语"}},
                        {"data": {"text": "应用场景"}},
                    ],
                },
                {
                    "data": {"text": "学习路径"},
                    "children": [
                        {"data": {"text": "前置知识"}},
                        {"data": {"text": "进阶方向"}},
                        {"data": {"text": "实战项目"}},
                    ],
                },
                {
                    "data": {"text": "关键技能"},
                    "children": [
                        {"data": {"text": "理论理解"}},
                        {"data": {"text": "动手实践"}},
                        {"data": {"text": "总结复盘"}},
                    ],
                },
                {
                    "data": {"text": "常见误区"},
                    "children": [
                        {"data": {"text": "盲目刷题"}},
                        {"data": {"text": "缺乏体系"}},
                    ],
                },
            ],
        }

    # ============ 3. 练习题生成（多种类型）============
    async def generate_questions(
        self,
        topic: str,
        difficulty: int = 3,
        count: int = 10,
        question_types: List[str] = None
    ) -> Dict[str, Any]:
        """生成多种类型的练习题"""
        if question_types is None:
            question_types = ["choice", "fill", "essay", "true_false", "programming"]

        type_desc = {
            "choice": "选择题（4个选项的单选题，标注正确答案和解析）",
            "fill": "填空题（留空让学员填写关键内容）",
            "essay": "简答题（需要学员用文字回答的问题）",
            "true_false": "判断题（判断陈述是否正确，并说明理由）",
            "programming": "编程题（需要编写代码解决的问题）"
        }

        types_str = "\n".join([f"- {type_desc.get(t, t)}" for t in question_types])

        difficulty_map = {1: "入门", 2: "初级", 3: "中级", 4: "高级", 5: "专家"}
        diff_name = difficulty_map.get(difficulty, "中级")

        system_prompt = "你是一位资深的出题专家，擅长设计各种类型的优质练习题。"

        user_prompt = f"""请为主题「{topic}」生成共{count}道练习题。
难度等级：{diff_name} ({difficulty}/5)
题型要求（混合出题）：
{types_str}

请以JSON格式返回：
```json
{{
    "questions": [
        {{
            "id": 题号,
            "question_type": "题型(choice/fill/essay/true_false/programming)",
            "question_text": "题目内容",
            "options": {{"A": "选项A", "B": "选项B", "C": "选项C", "D": "选项D"}},
            "correct_answer": "正确答案",
            "explanation": "详细解析",
            "knowledge_points": ["相关知识点"],
            "difficulty": {difficulty},
            "score": 分值(5-20)
        }}
    ]
}}
```

要求：
1. 题目数量分配均匀覆盖各题型
2. 题目难度与标注等级一致
3. 答案解析详细清晰
4. 编程题需包含输入输出示例
5. 直接输出JSON格式"""

        content = await self._call_llm(system_prompt, user_prompt)
        result = self._parse_json_response(content)
        questions = result.get("questions", [])
        if not questions and "raw_content" in result:
            questions = [{"question_text": result["raw_content"], "question_type": "essay"}]

        return {
            "type": "questions",
            "topic": topic,
            "difficulty": difficulty,
            "difficulty_name": diff_name,
            "total_count": len(questions),
            "questions": questions
        }

    # ============ 4. 拓展阅读材料生成 ============
    async def generate_extended_reading(
        self,
        topic: str,
        count: int = 5
    ) -> Dict[str, Any]:
        """生成拓展阅读材料"""
        system_prompt = "你是一位学术研究者和教育专家，擅长推荐和组织高质量的拓展阅读材料。"

        user_prompt = f"""请为主题「{topic}」推荐{count}篇拓展阅读材料。

请以JSON格式返回：
```json
{{
    "readings": [
        {{
            "id": 序号,
            "title": "阅读材料标题",
            "category": "分类（经典理论/前沿研究/实践案例/工具教程/学术论文）",
            "difficulty": "难度（入门/中级/高级）",
            "summary": "内容摘要（100字左右）",
            "key_points": ["关键要点1", "关键要点2", "关键要点3"],
            "suggested_time": "建议阅读时长",
            "related_concepts": ["关联概念1", "关联概念2"],
            "discussion_questions": ["思考问题1", "思考问题2"]
        }}
    ]
}}
```

要求：
1. 覆盖不同难度和类别
2. 内容摘要准确精炼
3. 思考问题有深度
4. 直接输出JSON格式"""

        content = await self._call_llm(system_prompt, user_prompt)
        result = self._parse_json_response(content)
        readings = result.get("readings", [])
        if not readings and "raw_content" in result:
            readings = [{"title": "拓展阅读", "summary": result["raw_content"]}]

        return {
            "type": "extended_reading",
            "topic": topic,
            "total_count": len(readings),
            "readings": readings
        }

    # ============ 5. 代码实操案例生成 ============
    async def generate_code_cases(
        self,
        topic: str,
        language: str = "python",
        count: int = 5,
        case_types: List[str] = None
    ) -> Dict[str, Any]:
        """生成代码实操案例（至少5种类型）"""
        if case_types is None:
            case_types = ["basic_syntax", "algorithm", "project", "debugging", "optimization", "integration"]

        type_desc_map = {
            "basic_syntax": "基础语法示例（核心语法和常用模式的演示）",
            "algorithm": "算法实现（经典算法和数据结构实现）",
            "project": "小型项目（完整可运行的小项目）",
            "debugging": "调试案例（包含常见bug和修复过程）",
            "optimization": "性能优化（代码优化前后对比）",
            "integration": "系统集成（API调用、数据库操作、第三方库使用）"
        }

        types_str = "\n".join([f"- {k}: {v}" for k, v in type_desc_map.items() if k in case_types])

        system_prompt = (
            f"你是一位{language}编程教师，擅长写简洁易懂的教学代码。"
            "你只能输出合法的JSON对象，不加任何markdown代码块标记、不加任何解释文字。"
        )

        user_prompt = f"""为主题「{topic}」生成{count}个简易{language}代码案例，案例类型：{', '.join(case_types)}。

代码约束（在沙箱中运行）：
- 只用内置语法和 math/random/datetime/collections/itertools/functools 等纯计算库
- 禁止 subprocess/os.system/os.popen/ctypes/signal/multiprocessing/__import__/compile
- 每段代码15-25行，只做计算和打印，必须10秒内完成
- 代码字段内不能出现反引号字符

直接输出JSON对象（不要任何包裹，不要```标记）：
{{"cases":[{{"id":1,"title":"标题","case_type":"basic_syntax","difficulty":"入门","description":"简短描述","learning_objectives":["目标1"],"code":"完整可运行的Python代码，用\\n表示换行","expected_output":"运行后的输出","common_mistakes":["常见错误"],"extensions":["扩展练习"]}}]}}

注意：code字段的值是单行JSON字符串，换行用\\n，缩进用\\t，不能有字面换行符。"""

        content = await self._call_llm(system_prompt, user_prompt)
        result = self._parse_json_response(content)
        cases = result.get("cases", [])
        if not cases and "raw_content" in result:
            # 回退：把原始内容按代码块分割，尝试提取可运行代码片段
            import re as _re
            code_blocks = _re.findall(r'```(?:python)?\s*([\s\S]*?)```', result["raw_content"])
            if code_blocks:
                cases = [{"title": f"{topic} 示例 {i+1}", "code": blk.strip(),
                          "case_type": "basic_syntax", "difficulty": "入门",
                          "description": "", "expected_output": "", "common_mistakes": [], "extensions": []}
                         for i, blk in enumerate(code_blocks[:count])]
            else:
                cases = [{"title": "代码案例", "code": "print('生成失败，请重试')",
                          "case_type": "basic_syntax", "difficulty": "入门",
                          "description": result["raw_content"][:200], "expected_output": "", "common_mistakes": [], "extensions": []}]

        return {
            "type": "code_cases",
            "topic": topic,
            "language": language,
            "total_count": len(cases),
            "cases": cases
        }

    # ============ 6. 学习评估与提升报告 ============
    async def generate_assessment_report(
        self,
        user_answers: List[Dict[str, Any]],
        topic: str,
        student_profile: Dict[str, Any] = None
    ) -> Dict[str, Any]:
        """生成学习评估与提升报告"""
        # 计算基本统计
        total = len(user_answers)
        correct = sum(1 for a in user_answers if a.get("is_correct", False))
        accuracy = round(correct / total * 100, 1) if total > 0 else 0

        # 按题型统计
        type_stats = {}
        for a in user_answers:
            qtype = a.get("question_type", "unknown")
            if qtype not in type_stats:
                type_stats[qtype] = {"total": 0, "correct": 0}
            type_stats[qtype]["total"] += 1
            if a.get("is_correct"):
                type_stats[qtype]["correct"] += 1

        system_prompt = "你是一位教育评估专家，擅长分析学习数据并生成专业的提升报告。"

        answers_json = json.dumps(user_answers, ensure_ascii=False, indent=2)
        profile_json = json.dumps(student_profile or {}, ensure_ascii=False)

        user_prompt = f"""请基于以下学习数据生成一份学习评估与提升报告：

主题：{topic}
总题数：{total}
正确数：{correct}
正确率：{accuracy}%
各题型统计：{json.dumps(type_stats, ensure_ascii=False)}

学生画像：{profile_json}

答题详情：{answers_json}

请以JSON格式返回完整的评估报告：
```json
{{
    "report_summary": {{
        "overall_score": 综合评分(0-100),
        "accuracy": {accuracy},
        "rank": "等级（优秀/良好/一般/需加强）",
        "strengths": ["优势1", "优势2"],
        "weaknesses": ["薄弱点1", "薄弱点2"]
    }},
    "dimension_analysis": {{
        "知识掌握": {{"score": 分数(0-100), "comment": "评语"}},
        "理解深度": {{"score": 分数(0-100), "comment": "评语"}},
        "应用能力": {{"score": 分数(0-100), "comment": "评语"}},
        "分析思维": {{"score": 分数(0-100), "comment": "评语"}},
        "创新意识": {{"score": 分数(0-100), "comment": "评语"}},
        "综合素养": {{"score": 分数(0-100), "comment": "评语"}}
    }},
    "improvement_plan": {{
        "short_term": ["短期目标1(1-2周)", "短期目标2"],
        "medium_term": ["中期目标1(1-2月)", "中期目标2"],
        "long_term": ["长期目标1(3-6月)", "长期目标2"]
    }},
    "recommended_resources": [
        {{"type": "资源类型", "title": "推荐资源标题", "reason": "推荐理由"}}
    ],
    "study_suggestions": [
        {{"aspect": "方面", "suggestion": "具体建议", "priority": "优先级(高/中/低)"}}
    ],
    "next_steps": ["下一步行动1", "下一步行动2", "下一步行动3"]
}}
```

直接输出JSON格式。"""

        content = await self._call_llm(system_prompt, user_prompt)
        result = self._parse_json_response(content)

        # 确保基本统计数据准确
        if "report_summary" in result:
            result["report_summary"]["accuracy"] = accuracy
        else:
            result["report_summary"] = {"overall_score": accuracy, "accuracy": accuracy}

        return {
            "type": "assessment_report",
            "topic": topic,
            "total_questions": total,
            "correct_count": correct,
            "accuracy": accuracy,
            **result
        }

    # ============ 7. 批量资源生成（一键生成所有资源）============
    async def generate_all_resources(
        self,
        topic: str,
        knowledge_level: int = 5,
        learning_style: str = "综合",
        question_count: int = 10,
        code_language: str = "python"
    ) -> Dict[str, Any]:
        """一键生成所有类型的学习资源"""
        results = {}

        try:
            results["course_document"] = await self.generate_course_document(
                topic, knowledge_level, learning_style
            )
        except Exception as e:
            results["course_document"] = {"error": str(e)}

        try:
            results["mindmap"] = await self.generate_kity_mindmap(topic)
        except Exception as e:
            results["mindmap"] = {"error": str(e)}

        try:
            results["questions"] = await self.generate_questions(topic, knowledge_level, question_count)
        except Exception as e:
            results["questions"] = {"error": str(e)}

        try:
            results["extended_reading"] = await self.generate_extended_reading(topic)
        except Exception as e:
            results["extended_reading"] = {"error": str(e)}

        try:
            results["code_cases"] = await self.generate_code_cases(topic, code_language)
        except Exception as e:
            results["code_cases"] = {"error": str(e)}

        return {
            "type": "all_resources",
            "topic": topic,
            "generated_at": None,
            "resources": results
        }


# 全局实例
resource_generator = LearningResourceGenerator()
