"""
AutoLearning V2 演示PPT生成脚本
基于 docs/PPT_SCRIPT.md 内容，使用 python-pptx 生成专业演示PPT
"""

from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
import os

# ── 配色方案 ──────────────────────────────────────────────
BLUE_PRIMARY   = RGBColor(0x1A, 0x73, 0xE8)   # 主蓝色
BLUE_DARK      = RGBColor(0x0D, 0x47, 0xA1)   # 深蓝色
BLUE_LIGHT     = RGBColor(0xE8, 0xF0, 0xFE)   # 浅蓝背景
WHITE          = RGBColor(0xFF, 0xFF, 0xFF)
DARK_GRAY      = RGBColor(0x33, 0x33, 0x33)   # 正文深灰
MEDIUM_GRAY    = RGBColor(0x5F, 0x63, 0x68)   # 副文字
LIGHT_GRAY     = RGBColor(0xF1, 0xF3, 0xF4)   # 背景浅灰
ACCENT_GREEN   = RGBColor(0x34, 0xA8, 0x53)   # 绿色强调
ACCENT_ORANGE  = RGBColor(0xF9, 0xAB, 0x00)   # 橙色强调
ACCENT_RED     = RGBColor(0xEA, 0x43, 0x35)   # 红色强调

# ── 尺寸常量 ──────────────────────────────────────────────
SLIDE_WIDTH  = Inches(13.333)
SLIDE_HEIGHT = Inches(7.5)
BAR_WIDTH    = Inches(0.15)
CONTENT_LEFT = Inches(1.0)
CONTENT_TOP  = Inches(1.2)

prs = Presentation()
prs.slide_width  = SLIDE_WIDTH
prs.slide_height = SLIDE_HEIGHT


# ══════════════════════════════════════════════════════════
#  工具函数
# ══════════════════════════════════════════════════════════

def add_blank_slide():
    """添加空白幻灯片（宽屏 16:9）"""
    layout = prs.slide_layouts[6]  # 空白布局
    return prs.slides.add_slide(layout)


def set_slide_bg(slide, color):
    """设置幻灯片背景色"""
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_textbox(slide, left, top, width, height, text, font_size=18,
                color=DARK_GRAY, bold=False, alignment=PP_ALIGN.LEFT,
                font_name="Microsoft YaHei"):
    """添加文本框"""
    txBox = slide.shapes.add_textbox(left, top, width, height)
    tf = txBox.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = text
    p.font.size = Pt(font_size)
    p.font.color.rgb = color
    p.font.bold = bold
    p.font.name = font_name
    p.alignment = alignment
    return txBox


def add_rich_textbox(slide, left, top, width, height):
    """添加可多段落的文本框，返回 text_frame"""
    txBox = slide.shapes.add_textbox(left, top, width, height)
    tf = txBox.text_frame
    tf.word_wrap = True
    return tf


def add_paragraph(tf, text, font_size=16, color=DARK_GRAY, bold=False,
                  alignment=PP_ALIGN.LEFT, space_before=Pt(6),
                  space_after=Pt(4), bullet=False, level=0,
                  font_name="Microsoft YaHei"):
    """在 text_frame 中追加段落"""
    if len(tf.paragraphs) == 1 and tf.paragraphs[0].text == "":
        p = tf.paragraphs[0]
    else:
        p = tf.add_paragraph()
    p.text = text
    p.font.size = Pt(font_size)
    p.font.color.rgb = color
    p.font.bold = bold
    p.font.name = font_name
    p.alignment = alignment
    p.space_before = space_before
    p.space_after = space_after
    p.level = level
    return p


def add_blue_bar(slide, top=Inches(0.8), height=Inches(5.5)):
    """添加左侧蓝色竖条装饰"""
    shape = slide.shapes.add_shape(
        MSO_SHAPE.RECTANGLE,
        Inches(0.4), top, BAR_WIDTH, height
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = BLUE_PRIMARY
    shape.line.fill.background()
    return shape


def add_rect(slide, left, top, width, height, fill_color, border=False):
    """添加矩形色块"""
    shape = slide.shapes.add_shape(
        MSO_SHAPE.RECTANGLE, left, top, width, height
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill_color
    if not border:
        shape.line.fill.background()
    return shape


def add_rounded_rect(slide, left, top, width, height, fill_color):
    """添加圆角矩形"""
    shape = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill_color
    shape.line.fill.background()
    return shape


def add_content_slide(title, bullets, subtitle=None, section_tag=None):
    """标准内容页：左侧蓝色竖条 + 标题 + bullet points"""
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)

    # 蓝色竖条
    add_blue_bar(slide)

    # 区域标签（小字灰色，标题上方）
    if section_tag:
        add_textbox(slide, Inches(0.8), Inches(0.5), Inches(10), Inches(0.35),
                    section_tag, font_size=11, color=MEDIUM_GRAY, bold=False)

    # 标题
    title_top = Inches(0.7) if section_tag else Inches(0.9)
    add_textbox(slide, Inches(0.8), title_top, Inches(11), Inches(0.6),
                title, font_size=30, color=BLUE_DARK, bold=True)

    # 分隔线
    sep_top = Inches(1.45) if section_tag else Inches(1.55)
    add_rect(slide, Inches(0.8), sep_top, Inches(2), Pt(3), BLUE_PRIMARY)

    # 副标题
    bullet_start = Inches(1.9)
    if subtitle:
        add_textbox(slide, Inches(0.8), Inches(1.7), Inches(11), Inches(0.4),
                    subtitle, font_size=16, color=MEDIUM_GRAY, bold=False)
        bullet_start = Inches(2.3)

    # Bullet points
    tf = add_rich_textbox(slide, Inches(0.8), bullet_start, Inches(11.5), Inches(4.8))
    for item in bullets:
        if isinstance(item, dict):
            # 支持 {title, desc} 形式
            add_paragraph(tf, item["title"], font_size=17, color=DARK_GRAY, bold=True,
                          space_before=Pt(10), space_after=Pt(2), bullet=True)
            if "desc" in item:
                add_paragraph(tf, item["desc"], font_size=14, color=MEDIUM_GRAY,
                              space_before=Pt(0), space_after=Pt(6), level=1)
        else:
            add_paragraph(tf, item, font_size=17, color=DARK_GRAY, bold=False,
                          space_before=Pt(8), space_after=Pt(4), bullet=True)
    return slide


def add_two_column_slide(title, left_items, right_items, section_tag=None):
    """双栏内容页"""
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_blue_bar(slide)

    if section_tag:
        add_textbox(slide, Inches(0.8), Inches(0.5), Inches(10), Inches(0.35),
                    section_tag, font_size=11, color=MEDIUM_GRAY)

    title_top = Inches(0.7) if section_tag else Inches(0.9)
    add_textbox(slide, Inches(0.8), title_top, Inches(11), Inches(0.6),
                title, font_size=30, color=BLUE_DARK, bold=True)
    sep_top = Inches(1.45) if section_tag else Inches(1.55)
    add_rect(slide, Inches(0.8), sep_top, Inches(2), Pt(3), BLUE_PRIMARY)

    # 左栏
    left_box = add_rounded_rect(slide, Inches(0.8), Inches(1.8), Inches(5.5), Inches(5.0), LIGHT_GRAY)
    tf_left = add_rich_textbox(slide, Inches(1.0), Inches(1.9), Inches(5.1), Inches(4.8))
    for item in left_items:
        if isinstance(item, dict):
            add_paragraph(tf_left, item["title"], font_size=16, color=BLUE_DARK, bold=True,
                          space_before=Pt(8), space_after=Pt(2), bullet=True)
            if "desc" in item:
                add_paragraph(tf_left, item["desc"], font_size=13, color=MEDIUM_GRAY,
                              space_before=Pt(0), space_after=Pt(4), level=1)
        else:
            add_paragraph(tf_left, item, font_size=15, color=DARK_GRAY, bullet=True,
                          space_before=Pt(6), space_after=Pt(3))

    # 右栏
    right_box = add_rounded_rect(slide, Inches(6.6), Inches(1.8), Inches(6.0), Inches(5.0), LIGHT_GRAY)
    tf_right = add_rich_textbox(slide, Inches(6.8), Inches(1.9), Inches(5.6), Inches(4.8))
    for item in right_items:
        if isinstance(item, dict):
            add_paragraph(tf_right, item["title"], font_size=16, color=BLUE_DARK, bold=True,
                          space_before=Pt(8), space_after=Pt(2), bullet=True)
            if "desc" in item:
                add_paragraph(tf_right, item["desc"], font_size=13, color=MEDIUM_GRAY,
                              space_before=Pt(0), space_after=Pt(4), level=1)
        else:
            add_paragraph(tf_right, item, font_size=15, color=DARK_GRAY, bullet=True,
                          space_before=Pt(6), space_after=Pt(3))

    return slide


def add_table_slide(title, headers, rows, section_tag=None):
    """表格页"""
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_blue_bar(slide)

    if section_tag:
        add_textbox(slide, Inches(0.8), Inches(0.5), Inches(10), Inches(0.35),
                    section_tag, font_size=11, color=MEDIUM_GRAY)

    title_top = Inches(0.7) if section_tag else Inches(0.9)
    add_textbox(slide, Inches(0.8), title_top, Inches(11), Inches(0.6),
                title, font_size=30, color=BLUE_DARK, bold=True)
    sep_top = Inches(1.45) if section_tag else Inches(1.55)
    add_rect(slide, Inches(0.8), sep_top, Inches(2), Pt(3), BLUE_PRIMARY)

    # 表格
    n_rows = len(rows) + 1
    n_cols = len(headers)
    tbl_width = Inches(11.5)
    tbl_height = Inches(0.45) * n_rows
    table_shape = slide.shapes.add_table(
        n_rows, n_cols,
        Inches(0.8), Inches(1.8),
        tbl_width, tbl_height
    )
    table = table_shape.table

    # 表头
    for i, h in enumerate(headers):
        cell = table.cell(0, i)
        cell.text = h
        cell.fill.solid()
        cell.fill.fore_color.rgb = BLUE_PRIMARY
        for paragraph in cell.text_frame.paragraphs:
            paragraph.font.size = Pt(14)
            paragraph.font.color.rgb = WHITE
            paragraph.font.bold = True
            paragraph.font.name = "Microsoft YaHei"
            paragraph.alignment = PP_ALIGN.CENTER

    # 数据行
    for r, row_data in enumerate(rows):
        for c, val in enumerate(row_data):
            cell = table.cell(r + 1, c)
            cell.text = str(val)
            cell.fill.solid()
            cell.fill.fore_color.rgb = WHITE if r % 2 == 0 else LIGHT_GRAY
            for paragraph in cell.text_frame.paragraphs:
                paragraph.font.size = Pt(13)
                paragraph.font.color.rgb = DARK_GRAY
                paragraph.font.name = "Microsoft YaHei"
                paragraph.alignment = PP_ALIGN.CENTER

    return slide


# ══════════════════════════════════════════════════════════
#  Slide 1 - 封面
# ══════════════════════════════════════════════════════════
def make_slide_cover():
    slide = add_blank_slide()
    # 顶部蓝色横条
    add_rect(slide, Inches(0), Inches(0), SLIDE_WIDTH, Inches(0.25), BLUE_PRIMARY)
    # 底部蓝色横条
    add_rect(slide, Inches(0), Inches(7.25), SLIDE_WIDTH, Inches(0.25), BLUE_PRIMARY)
    # 背景
    set_slide_bg(slide, WHITE)

    # 左侧装饰竖条
    add_rect(slide, Inches(1.2), Inches(1.8), Inches(0.12), Inches(2.8), BLUE_PRIMARY)

    # 大标题
    add_textbox(slide, Inches(1.6), Inches(1.8), Inches(10), Inches(1.0),
                "AutoLearning", font_size=52, color=BLUE_DARK, bold=True)
    add_textbox(slide, Inches(1.6), Inches(2.7), Inches(10), Inches(0.7),
                "AI 多智能体个性化学习平台", font_size=36, color=DARK_GRAY, bold=True)

    # 副标题
    add_textbox(slide, Inches(1.6), Inches(3.6), Inches(10), Inches(0.5),
                "基于大模型的个性化资源生成与学习多智能体系统",
                font_size=18, color=MEDIUM_GRAY, bold=False)

    # 底部信息
    add_textbox(slide, Inches(0), Inches(6.5), SLIDE_WIDTH, Inches(0.5),
                "第十八届中国大学生计算机设计大赛参赛作品",
                font_size=16, color=MEDIUM_GRAY, bold=False, alignment=PP_ALIGN.CENTER)

    # 右下角装饰色块
    add_rounded_rect(slide, Inches(10.5), Inches(2.0), Inches(2.2), Inches(2.2), BLUE_LIGHT)
    add_textbox(slide, Inches(10.6), Inches(2.5), Inches(2.0), Inches(1.2),
                "Multi-Agent\nSystem", font_size=18, color=BLUE_PRIMARY, bold=True,
                alignment=PP_ALIGN.CENTER)


# ══════════════════════════════════════════════════════════
#  Slide 2 - 问题引入
# ══════════════════════════════════════════════════════════
def make_slide_pain_points():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_blue_bar(slide)

    add_textbox(slide, Inches(0.8), Inches(0.9), Inches(11), Inches(0.6),
                "传统学习的痛点", font_size=30, color=BLUE_DARK, bold=True)
    add_rect(slide, Inches(0.8), Inches(1.55), Inches(2), Pt(3), BLUE_PRIMARY)

    # 四个痛点卡片
    pains = [
        ("一刀切教学", "所有学生使用相同教材、\n相同进度，无法因材施教", ACCENT_RED),
        ("缺乏个性化反馈", "做错题后不知薄弱点在哪，\n没有针对性建议", ACCENT_ORANGE),
        ("学习资源单一", "只有课本和PPT，缺少思维导图、\n代码实操、自动练习题", ACCENT_ORANGE),
        ("辅导响应慢", "课后遇到问题无人即时解答，\n答疑资源有限", ACCENT_RED),
    ]

    card_w = Inches(2.7)
    card_h = Inches(3.8)
    start_x = Inches(0.8)
    gap = Inches(0.25)

    for i, (title, desc, accent) in enumerate(pains):
        x = start_x + i * (card_w + gap)
        y = Inches(2.2)
        # 卡片背景
        card = add_rounded_rect(slide, x, y, card_w, card_h, LIGHT_GRAY)
        # 顶部色条
        add_rect(slide, x, y, card_w, Pt(5), accent)
        # 编号
        num_text = f"0{i+1}"
        add_textbox(slide, x + Inches(0.2), y + Inches(0.3), Inches(1), Inches(0.5),
                    num_text, font_size=28, color=accent, bold=True)
        # 标题
        add_textbox(slide, x + Inches(0.2), y + Inches(1.0), card_w - Inches(0.4), Inches(0.5),
                    title, font_size=18, color=DARK_GRAY, bold=True)
        # 描述
        add_textbox(slide, x + Inches(0.2), y + Inches(1.7), card_w - Inches(0.4), Inches(1.8),
                    desc, font_size=14, color=MEDIUM_GRAY, bold=False)


# ══════════════════════════════════════════════════════════
#  Slide 3 - 系统定位
# ══════════════════════════════════════════════════════════
def make_slide_overview():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_blue_bar(slide)

    add_textbox(slide, Inches(0.8), Inches(0.9), Inches(11), Inches(0.6),
                "AutoLearning 系统概览", font_size=30, color=BLUE_DARK, bold=True)
    add_rect(slide, Inches(0.8), Inches(1.55), Inches(2), Pt(3), BLUE_PRIMARY)

    # 一句话定位
    add_textbox(slide, Inches(0.8), Inches(1.85), Inches(11), Inches(0.45),
                "基于多智能体（Multi-Agent）协同的个性化学习平台",
                font_size=18, color=BLUE_PRIMARY, bold=True)

    # 七个 Agent 卡片
    agents = [
        ("ProfileAgent", "学生画像分析", "不调用LLM\n纯逻辑分析", BLUE_PRIMARY),
        ("DocAgent", "课程文档生成", "Markdown格式\n自动适配深度", ACCENT_GREEN),
        ("MindmapAgent", "思维导图生成", "markmap格式\n交互式缩放", ACCENT_GREEN),
        ("QuestionAgent", "练习题生成", "选择/填空/简答\n自动评分", ACCENT_ORANGE),
        ("CodeAgent", "代码案例生成", "可运行代码\n沙箱执行", ACCENT_ORANGE),
        ("PathAgent", "学习路径规划", "分阶段规划\n可视化进度", BLUE_DARK),
        ("TutorAgent", "实时辅导答疑", "根据画像调整\n解释深度", BLUE_DARK),
    ]

    card_w = Inches(1.55)
    card_h = Inches(3.6)
    start_x = Inches(0.8)
    gap = Inches(0.18)
    y = Inches(2.7)

    for i, (name, role, desc, color) in enumerate(agents):
        x = start_x + i * (card_w + gap)
        card = add_rounded_rect(slide, x, y, card_w, card_h, LIGHT_GRAY)
        # 顶部色条
        add_rect(slide, x, y, card_w, Pt(4), color)
        # Agent名称
        add_textbox(slide, x + Inches(0.08), y + Inches(0.2), card_w - Inches(0.16), Inches(0.4),
                    name, font_size=11, color=color, bold=True, alignment=PP_ALIGN.CENTER)
        # 角色
        add_textbox(slide, x + Inches(0.08), y + Inches(0.7), card_w - Inches(0.16), Inches(0.4),
                    role, font_size=12, color=DARK_GRAY, bold=True, alignment=PP_ALIGN.CENTER)
        # 描述
        add_textbox(slide, x + Inches(0.08), y + Inches(1.4), card_w - Inches(0.16), Inches(1.5),
                    desc, font_size=10, color=MEDIUM_GRAY, bold=False, alignment=PP_ALIGN.CENTER)

    # 底部核心能力
    add_textbox(slide, Inches(0.8), Inches(6.6), Inches(11), Inches(0.4),
                "核心能力：7 Agent 协同  |  6 维度画像驱动  |  6 种资源自动生成  |  实时辅导 + 数字人交互",
                font_size=13, color=MEDIUM_GRAY, bold=False, alignment=PP_ALIGN.LEFT)


# ══════════════════════════════════════════════════════════
#  Slide 4 - 技术架构
# ══════════════════════════════════════════════════════════
def make_slide_architecture():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_blue_bar(slide)

    add_textbox(slide, Inches(0.8), Inches(0.9), Inches(11), Inches(0.6),
                "技术架构总览", font_size=30, color=BLUE_DARK, bold=True)
    add_rect(slide, Inches(0.8), Inches(1.55), Inches(2), Pt(3), BLUE_PRIMARY)

    layers = [
        ("接入层", "React 18 + TypeScript + Vite + TailwindCSS", BLUE_LIGHT, BLUE_PRIMARY),
        ("编排层", "Orchestrator + 7 个专职 Agent（单Agent / 并行 / 串行）", RGBColor(0xE8, 0xF5, 0xE9), ACCENT_GREEN),
        ("能力层", "LLM 双通道 + RAG 检索 + 知识图谱 + 质量评估", RGBColor(0xFE, 0xF7, 0xE0), ACCENT_ORANGE),
        ("数据层", "SQLite + SQLAlchemy ORM + JWT 认证", RGBColor(0xFC, 0xE4, 0xEC), ACCENT_RED),
    ]

    box_w = Inches(11.5)
    box_h = Inches(1.1)
    start_y = Inches(2.0)
    gap = Inches(0.2)

    for i, (name, techs, bg_color, text_color) in enumerate(layers):
        y = start_y + i * (box_h + gap)
        # 背景框
        add_rounded_rect(slide, Inches(0.8), y, box_w, box_h, bg_color)
        # 左侧色块
        add_rounded_rect(slide, Inches(0.8), y, Inches(1.8), box_h, text_color)
        # 层名称
        add_textbox(slide, Inches(0.9), y + Inches(0.2), Inches(1.6), Inches(0.6),
                    name, font_size=20, color=WHITE, bold=True, alignment=PP_ALIGN.CENTER)
        # 技术栈
        add_textbox(slide, Inches(2.9), y + Inches(0.25), Inches(9), Inches(0.6),
                    techs, font_size=16, color=DARK_GRAY, bold=False)

    # 底部说明
    add_textbox(slide, Inches(0.8), Inches(6.8), Inches(11), Inches(0.4),
                "Orchestrator 作为核心编排器，统一调度 7 个 Agent 完成复杂任务",
                font_size=14, color=MEDIUM_GRAY, bold=False, alignment=PP_ALIGN.CENTER)


# ══════════════════════════════════════════════════════════
#  Slide 5 - Agent 职责表
# ══════════════════════════════════════════════════════════
def make_slide_agents_table():
    headers = ["Agent", "职责", "亮点"]
    rows = [
        ["ProfileAgent", "分析学生画像", "不调用 LLM，纯逻辑分析"],
        ["DocAgent", "生成课程文档", "Markdown 格式，自动适配深度"],
        ["MindmapAgent", "生成思维导图", "markmap 格式，可交互缩放"],
        ["QuestionAgent", "生成练习题", "选择 / 填空 / 简答三种题型"],
        ["CodeAgent", "生成代码案例", "可在沙箱中直接运行"],
        ["PathAgent", "规划学习路径", "分阶段、可视化进度"],
        ["TutorAgent", "实时辅导答疑", "根据画像调整解释深度"],
    ]
    add_table_slide("7 个 Agent 职责一览", headers, rows,
                    section_tag="MULTI-AGENT ARCHITECTURE")


# ══════════════════════════════════════════════════════════
#  Slide 6 - 编排模式
# ══════════════════════════════════════════════════════════
def make_slide_orchestration():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_blue_bar(slide)

    add_textbox(slide, Inches(0.8), Inches(0.5), Inches(10), Inches(0.35),
                "MULTI-AGENT ARCHITECTURE", font_size=11, color=MEDIUM_GRAY)
    add_textbox(slide, Inches(0.8), Inches(0.7), Inches(11), Inches(0.6),
                "Orchestrator 三种编排模式", font_size=30, color=BLUE_DARK, bold=True)
    add_rect(slide, Inches(0.8), Inches(1.45), Inches(2), Pt(3), BLUE_PRIMARY)

    modes = [
        ("单 Agent 模式", "run_single",
         "独立任务，直接调用单个 Agent", "场景：只生成思维导图、只回答一个问题",
         BLUE_PRIMARY),
        ("并行模式", "run_parallel",
         "多 Agent 同时执行，结果并行输出",
         "场景：一次性生成全部学习资源\n技术：asyncio.Queue 汇合事件流",
         ACCENT_GREEN),
        ("串行模式", "run_sequential",
         "按顺序执行，后续 Agent 可读取前序结果",
         "场景：先分析画像 -> 再生成资源 -> 最后评估质量",
         ACCENT_ORANGE),
    ]

    card_w = Inches(3.7)
    card_h = Inches(4.5)
    start_x = Inches(0.8)
    gap = Inches(0.3)
    y = Inches(2.0)

    for i, (title, func, desc, scene, color) in enumerate(modes):
        x = start_x + i * (card_w + gap)
        card = add_rounded_rect(slide, x, y, card_w, card_h, LIGHT_GRAY)
        # 顶部色条
        add_rect(slide, x, y, card_w, Pt(5), color)
        # 模式名
        add_textbox(slide, x + Inches(0.2), y + Inches(0.3), card_w - Inches(0.4), Inches(0.45),
                    title, font_size=20, color=color, bold=True, alignment=PP_ALIGN.CENTER)
        # 函数名
        add_textbox(slide, x + Inches(0.2), y + Inches(0.85), card_w - Inches(0.4), Inches(0.35),
                    func, font_size=12, color=MEDIUM_GRAY, bold=False, alignment=PP_ALIGN.CENTER)
        # 描述
        add_textbox(slide, x + Inches(0.25), y + Inches(1.5), card_w - Inches(0.5), Inches(1.0),
                    desc, font_size=14, color=DARK_GRAY, bold=False, alignment=PP_ALIGN.LEFT)
        # 场景
        add_textbox(slide, x + Inches(0.25), y + Inches(2.8), card_w - Inches(0.5), Inches(1.5),
                    scene, font_size=12, color=MEDIUM_GRAY, bold=False, alignment=PP_ALIGN.LEFT)

    # 底部提示
    add_textbox(slide, Inches(0.8), Inches(6.8), Inches(11), Inches(0.4),
                "并行模式下 4 个 Agent 同时工作，用户等待时间缩短 3-4 倍",
                font_size=13, color=MEDIUM_GRAY, bold=False, alignment=PP_ALIGN.CENTER)


# ══════════════════════════════════════════════════════════
#  Slide 7 - Agent 协作可视化
# ══════════════════════════════════════════════════════════
def make_slide_agent_panel():
    add_content_slide(
        title="Agent 协作可视化面板",
        subtitle="用户可以实时看到每个 Agent 在做什么",
        bullets=[
            {"title": "状态指示", "desc": "等待中 / 执行中 / 已完成 — 实时更新每个 Agent 状态"},
            {"title": "流式内容", "desc": "逐字显示 Agent 正在生成的内容，打字机效果"},
            {"title": "事件时间线", "desc": "记录每个 Agent 的开始 / 完成时间，执行过程清晰可追溯"},
            {"title": "透明可控", "desc": "用户不是对着黑盒等待，而是能实时看到 AI 为我做了什么"},
        ],
        section_tag="MULTI-AGENT ARCHITECTURE"
    )


# ══════════════════════════════════════════════════════════
#  Slide 8 - 6维度画像
# ══════════════════════════════════════════════════════════
def make_slide_profile_dimensions():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_blue_bar(slide)

    add_textbox(slide, Inches(0.8), Inches(0.5), Inches(10), Inches(0.35),
                "PROFILE-DRIVEN PERSONALIZATION", font_size=11, color=MEDIUM_GRAY)
    add_textbox(slide, Inches(0.8), Inches(0.7), Inches(11), Inches(0.6),
                "6 维度学生画像", font_size=30, color=BLUE_DARK, bold=True)
    add_rect(slide, Inches(0.8), Inches(1.45), Inches(2), Pt(3), BLUE_PRIMARY)

    # 六维度卡片  2行3列
    dims = [
        ("基本信息", "姓名、学校、专业", BLUE_PRIMARY),
        ("兴趣领域", "喜欢学什么、关注方向", ACCENT_GREEN),
        ("薄弱环节", "哪些知识点需要加强", ACCENT_RED),
        ("优势能力", "擅长什么、已掌握技能", ACCENT_GREEN),
        ("知识水平", "1-10 分评估等级", ACCENT_ORANGE),
        ("学习风格", "视觉型 / 听觉型 / 实践型 / 综合型", BLUE_DARK),
    ]

    card_w = Inches(3.6)
    card_h = Inches(2.2)
    start_x = Inches(0.8)
    gap_x = Inches(0.35)
    gap_y = Inches(0.3)

    for i, (dim_name, desc, color) in enumerate(dims):
        col = i % 3
        row = i // 3
        x = start_x + col * (card_w + gap_x)
        y = Inches(2.0) + row * (card_h + gap_y)

        card = add_rounded_rect(slide, x, y, card_w, card_h, LIGHT_GRAY)
        # 左侧色条
        add_rect(slide, x, y, Pt(5), card_h, color)
        # 维度名称
        add_textbox(slide, x + Inches(0.25), y + Inches(0.25), card_w - Inches(0.4), Inches(0.45),
                    dim_name, font_size=18, color=color, bold=True)
        # 描述
        add_textbox(slide, x + Inches(0.25), y + Inches(0.85), card_w - Inches(0.4), Inches(1.0),
                    desc, font_size=14, color=MEDIUM_GRAY, bold=False)

    # 底部说明
    add_textbox(slide, Inches(0.8), Inches(6.8), Inches(11), Inches(0.4),
                "前端使用 Recharts 雷达图可视化六维度分布，画像非静态，持续进化",
                font_size=13, color=MEDIUM_GRAY, bold=False, alignment=PP_ALIGN.CENTER)


# ══════════════════════════════════════════════════════════
#  Slide 9 - 对话自动提取画像
# ══════════════════════════════════════════════════════════
def make_slide_profile_auto_extract():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_blue_bar(slide)

    add_textbox(slide, Inches(0.8), Inches(0.5), Inches(10), Inches(0.35),
                "PROFILE-DRIVEN PERSONALIZATION", font_size=11, color=MEDIUM_GRAY)
    add_textbox(slide, Inches(0.8), Inches(0.7), Inches(11), Inches(0.6),
                "对话自动提取画像 & 随学随新", font_size=30, color=BLUE_DARK, bold=True)
    add_rect(slide, Inches(0.8), Inches(1.45), Inches(2), Pt(3), BLUE_PRIMARY)

    # 流程步骤卡片
    steps = [
        ("Step 1", "用户提问", '"我不太理解 Python\n的装饰器"', BLUE_PRIMARY),
        ("Step 2", "TutorAgent", "返回详细解释\n流式回答", ACCENT_GREEN),
        ("Step 3", "自动分析", "LLM 分析对话内容\n提取兴趣/薄弱点", ACCENT_ORANGE),
        ("Step 4", "画像更新", '薄弱环节追加：\n["装饰器"]', BLUE_DARK),
    ]

    card_w = Inches(2.6)
    card_h = Inches(3.2)
    start_x = Inches(0.8)
    gap = Inches(0.3)
    y = Inches(2.0)

    for i, (step, title, desc, color) in enumerate(steps):
        x = start_x + i * (card_w + gap)
        card = add_rounded_rect(slide, x, y, card_w, card_h, LIGHT_GRAY)
        # 顶部色块
        add_rect(slide, x, y, card_w, Inches(0.55), color)
        add_textbox(slide, x, y + Inches(0.08), card_w, Inches(0.4),
                    step, font_size=14, color=WHITE, bold=True, alignment=PP_ALIGN.CENTER)
        # 标题
        add_textbox(slide, x + Inches(0.15), y + Inches(0.75), card_w - Inches(0.3), Inches(0.4),
                    title, font_size=16, color=DARK_GRAY, bold=True, alignment=PP_ALIGN.CENTER)
        # 描述
        add_textbox(slide, x + Inches(0.15), y + Inches(1.4), card_w - Inches(0.3), Inches(1.5),
                    desc, font_size=13, color=MEDIUM_GRAY, bold=False, alignment=PP_ALIGN.CENTER)

        # 箭头连接（非最后一个）
        if i < len(steps) - 1:
            arrow_x = x + card_w + Inches(0.03)
            add_textbox(slide, arrow_x, y + Inches(1.2), Inches(0.25), Inches(0.4),
                        ">>>", font_size=14, color=BLUE_PRIMARY, bold=True, alignment=PP_ALIGN.CENTER)

    # 底部说明
    add_textbox(slide, Inches(0.8), Inches(5.6), Inches(11.5), Inches(1.4),
                "画像信息注入 SharedContext，所有 Agent 自动适配学生水平\n"
                "列表字段：增量合并、追加去重    标量字段：有效值覆盖\n"
                '"系统越用越懂你，不是一次性测评，而是持续的学习画像进化"',
                font_size=14, color=MEDIUM_GRAY, bold=False, alignment=PP_ALIGN.LEFT)


# ══════════════════════════════════════════════════════════
#  Slide 10 - 资源类型（上）
# ══════════════════════════════════════════════════════════
def make_slide_resources_upper():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_blue_bar(slide)

    add_textbox(slide, Inches(0.8), Inches(0.5), Inches(10), Inches(0.35),
                "MULTI-MODAL RESOURCE GENERATION", font_size=11, color=MEDIUM_GRAY)
    add_textbox(slide, Inches(0.8), Inches(0.7), Inches(11), Inches(0.6),
                "6 种资源类型展示（上）", font_size=30, color=BLUE_DARK, bold=True)
    add_rect(slide, Inches(0.8), Inches(1.45), Inches(2), Pt(3), BLUE_PRIMARY)

    resources = [
        ("课程文档", "DocAgent", [
            "Markdown 格式，层次清晰",
            "根据画像自动调整讲解深度",
            "结构化知识点组织",
        ], BLUE_PRIMARY),
        ("思维导图", "MindmapAgent", [
            "markmap 格式，交互式缩放",
            "知识点结构化呈现",
            "一图览全貌",
        ], ACCENT_GREEN),
        ("练习题", "QuestionAgent", [
            "选择题、填空题、简答题",
            "自动评分 + 详细解析",
            "难度根据画像调整",
        ], ACCENT_ORANGE),
    ]

    card_w = Inches(3.7)
    card_h = Inches(4.5)
    start_x = Inches(0.8)
    gap = Inches(0.3)
    y = Inches(2.0)

    for i, (name, agent, features, color) in enumerate(resources):
        x = start_x + i * (card_w + gap)
        card = add_rounded_rect(slide, x, y, card_w, card_h, LIGHT_GRAY)
        # 顶部色块
        add_rect(slide, x, y, card_w, Inches(0.7), color)
        add_textbox(slide, x, y + Inches(0.1), card_w, Inches(0.35),
                    name, font_size=20, color=WHITE, bold=True, alignment=PP_ALIGN.CENTER)
        add_textbox(slide, x, y + Inches(0.42), card_w, Inches(0.25),
                    agent, font_size=11, color=RGBColor(0xDD, 0xDD, 0xDD), bold=False, alignment=PP_ALIGN.CENTER)
        # 特性列表
        tf = add_rich_textbox(slide, x + Inches(0.25), y + Inches(1.0), card_w - Inches(0.5), Inches(3.0))
        for feat in features:
            add_paragraph(tf, feat, font_size=14, color=DARK_GRAY, bullet=True,
                          space_before=Pt(8), space_after=Pt(4))


# ══════════════════════════════════════════════════════════
#  Slide 11 - 资源类型（下）
# ══════════════════════════════════════════════════════════
def make_slide_resources_lower():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_blue_bar(slide)

    add_textbox(slide, Inches(0.8), Inches(0.5), Inches(10), Inches(0.35),
                "MULTI-MODAL RESOURCE GENERATION", font_size=11, color=MEDIUM_GRAY)
    add_textbox(slide, Inches(0.8), Inches(0.7), Inches(11), Inches(0.6),
                "6 种资源类型展示（下）", font_size=30, color=BLUE_DARK, bold=True)
    add_rect(slide, Inches(0.8), Inches(1.45), Inches(2), Pt(3), BLUE_PRIMARY)

    resources = [
        ("代码案例", "CodeAgent", [
            "可运行的完整代码",
            "附带注释和运行结果",
            "沙箱安全执行",
        ], BLUE_PRIMARY),
        ("学习路径", "PathAgent", [
            "分阶段规划学习",
            "可视化进度跟踪",
            "知识图谱辅助排序",
        ], ACCENT_GREEN),
        ("质量评估", "QualityAgent", [
            "自动生成后进行质量评分",
            "低质量内容自动标注",
            "反馈闭环优化策略",
        ], ACCENT_ORANGE),
    ]

    card_w = Inches(3.7)
    card_h = Inches(4.5)
    start_x = Inches(0.8)
    gap = Inches(0.3)
    y = Inches(2.0)

    for i, (name, agent, features, color) in enumerate(resources):
        x = start_x + i * (card_w + gap)
        card = add_rounded_rect(slide, x, y, card_w, card_h, LIGHT_GRAY)
        add_rect(slide, x, y, card_w, Inches(0.7), color)
        add_textbox(slide, x, y + Inches(0.1), card_w, Inches(0.35),
                    name, font_size=20, color=WHITE, bold=True, alignment=PP_ALIGN.CENTER)
        add_textbox(slide, x, y + Inches(0.42), card_w, Inches(0.25),
                    agent, font_size=11, color=RGBColor(0xDD, 0xDD, 0xDD), bold=False, alignment=PP_ALIGN.CENTER)
        tf = add_rich_textbox(slide, x + Inches(0.25), y + Inches(1.0), card_w - Inches(0.5), Inches(3.0))
        for feat in features:
            add_paragraph(tf, feat, font_size=14, color=DARK_GRAY, bullet=True,
                          space_before=Pt(8), space_after=Pt(4))


# ══════════════════════════════════════════════════════════
#  Slide 12 - 代码沙箱
# ══════════════════════════════════════════════════════════
def make_slide_code_sandbox():
    add_content_slide(
        title="代码执行沙箱演示",
        subtitle="安全隔离的在线代码执行环境",
        bullets=[
            {"title": "安全隔离执行", "desc": "Python 代码在沙箱中运行，与主系统完全隔离"},
            {"title": "超时保护", "desc": "默认 30 秒超时，防止死循环和资源占用"},
            {"title": "内存限制保护", "desc": "限制内存使用，保护服务器资源"},
            {"title": "输出实时返回", "desc": "执行结果通过 SSE 实时推送到前端"},
            {"title": "演示场景", "desc": "CodeAgent 生成代码 -> 用户点击运行 -> 沙箱执行 -> 返回结果 -> TutorAgent 解释"},
        ],
        section_tag="MULTI-MODAL RESOURCE GENERATION"
    )


# ══════════════════════════════════════════════════════════
#  Slide 13 - 质量评估
# ══════════════════════════════════════════════════════════
def make_slide_quality():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_blue_bar(slide)

    add_textbox(slide, Inches(0.8), Inches(0.5), Inches(10), Inches(0.35),
                "MULTI-MODAL RESOURCE GENERATION", font_size=11, color=MEDIUM_GRAY)
    add_textbox(slide, Inches(0.8), Inches(0.7), Inches(11), Inches(0.6),
                "质量评估系统", font_size=30, color=BLUE_DARK, bold=True)
    add_rect(slide, Inches(0.8), Inches(1.45), Inches(2), Pt(3), BLUE_PRIMARY)

    # 评估维度
    dims = [
        ("内容完整性", "是否覆盖关键知识点", BLUE_PRIMARY),
        ("准确性", "信息是否正确无误", ACCENT_GREEN),
        ("适配性", "是否匹配学生画像水平", ACCENT_ORANGE),
        ("可读性", "结构是否清晰、排版是否合理", BLUE_DARK),
    ]

    card_w = Inches(2.6)
    card_h = Inches(2.5)
    start_x = Inches(0.8)
    gap = Inches(0.28)
    y = Inches(2.0)

    for i, (name, desc, color) in enumerate(dims):
        x = start_x + i * (card_w + gap)
        card = add_rounded_rect(slide, x, y, card_w, card_h, LIGHT_GRAY)
        add_rect(slide, x, y, card_w, Pt(5), color)
        add_textbox(slide, x + Inches(0.15), y + Inches(0.3), card_w - Inches(0.3), Inches(0.4),
                    name, font_size=18, color=color, bold=True, alignment=PP_ALIGN.CENTER)
        add_textbox(slide, x + Inches(0.15), y + Inches(1.0), card_w - Inches(0.3), Inches(1.2),
                    desc, font_size=13, color=MEDIUM_GRAY, bold=False, alignment=PP_ALIGN.CENTER)

    # 评估流程
    flow_y = Inches(5.0)
    add_textbox(slide, Inches(0.8), flow_y, Inches(11.5), Inches(0.5),
                "评估流程：资源生成完成 -> 质量评估 Agent 打分 -> 低分内容标记/重新生成 -> 反馈闭环",
                font_size=16, color=DARK_GRAY, bold=False, alignment=PP_ALIGN.LEFT)

    add_textbox(slide, Inches(0.8), Inches(5.8), Inches(11.5), Inches(0.8),
                '"我们不是生成了就完事，还有质量把关"\n评估结果影响后续生成策略，形成持续优化闭环',
                font_size=14, color=MEDIUM_GRAY, bold=False, alignment=PP_ALIGN.LEFT)


# ══════════════════════════════════════════════════════════
#  Slide 14 - SSE 流式
# ══════════════════════════════════════════════════════════
def make_slide_sse():
    add_content_slide(
        title="流式体验 -- SSE 实时推送",
        subtitle="全链路 Server-Sent Events 流式架构",
        bullets=[
            {"title": "后端 -> 前端：逐字推送", "desc": "FastAPI StreamingResponse + async generator 逐 token 推送"},
            {"title": "前端打字机效果", "desc": "fetch + ReadableStream / EventSource 实时渲染"},
            {"title": "实时 Agent 状态面板", "desc": "每个 Agent 状态实时更新（等待/执行中/完成）"},
            {"title": "事件时间线", "desc": "清晰记录执行过程，用户看到 AI 边想边写"},
            {"title": "核心价值", "desc": "用户不是盯着加载圈等待，而是实时看到内容在生成"},
        ],
        section_tag="STREAMING EXPERIENCE"
    )


# ══════════════════════════════════════════════════════════
#  Slide 15 - LLM 双通道
# ══════════════════════════════════════════════════════════
def make_slide_llm_fallback():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_blue_bar(slide)

    add_textbox(slide, Inches(0.8), Inches(0.5), Inches(10), Inches(0.35),
                "TECHNICAL DEEP DIVE", font_size=11, color=MEDIUM_GRAY)
    add_textbox(slide, Inches(0.8), Inches(0.7), Inches(11), Inches(0.6),
                "LLM 双通道降级策略", font_size=30, color=BLUE_DARK, bold=True)
    add_rect(slide, Inches(0.8), Inches(1.45), Inches(2), Pt(3), BLUE_PRIMARY)

    # 主通道
    add_rounded_rect(slide, Inches(0.8), Inches(2.0), Inches(5.5), Inches(3.5), BLUE_LIGHT)
    add_rect(slide, Inches(0.8), Inches(2.0), Inches(5.5), Inches(0.6), BLUE_PRIMARY)
    add_textbox(slide, Inches(0.8), Inches(2.08), Inches(5.5), Inches(0.45),
                "主通道：DeepSeek API", font_size=18, color=WHITE, bold=True, alignment=PP_ALIGN.CENTER)
    tf_main = add_rich_textbox(slide, Inches(1.0), Inches(2.8), Inches(5.1), Inches(2.5))
    add_paragraph(tf_main, "响应速度快、生成质量高", font_size=15, color=DARK_GRAY, bullet=True,
                  space_before=Pt(8))
    add_paragraph(tf_main, "支持流式 (chat_stream) 和非流式 (chat)", font_size=15, color=DARK_GRAY, bullet=True,
                  space_before=Pt(8))
    add_paragraph(tf_main, "主力模型，承载主要请求", font_size=15, color=DARK_GRAY, bullet=True,
                  space_before=Pt(8))

    # 备通道
    add_rounded_rect(slide, Inches(6.6), Inches(2.0), Inches(6.0), Inches(3.5), RGBColor(0xFE, 0xF7, 0xE0))
    add_rect(slide, Inches(6.6), Inches(2.0), Inches(6.0), Inches(0.6), ACCENT_ORANGE)
    add_textbox(slide, Inches(6.6), Inches(2.08), Inches(6.0), Inches(0.45),
                "备通道：讯飞星火 API", font_size=18, color=WHITE, bold=True, alignment=PP_ALIGN.CENTER)
    tf_bak = add_rich_textbox(slide, Inches(6.8), Inches(2.8), Inches(5.6), Inches(2.5))
    add_paragraph(tf_bak, "国内稳定、有免费额度", font_size=15, color=DARK_GRAY, bullet=True,
                  space_before=Pt(8))
    add_paragraph(tf_bak, "DeepSeek 超时/失败时自动切换", font_size=15, color=DARK_GRAY, bullet=True,
                  space_before=Pt(8))
    add_paragraph(tf_bak, "对用户完全透明、无感知", font_size=15, color=DARK_GRAY, bullet=True,
                  space_before=Pt(8))

    # 统一接口
    add_rounded_rect(slide, Inches(0.8), Inches(5.8), Inches(11.8), Inches(1.0), LIGHT_GRAY)
    add_textbox(slide, Inches(1.0), Inches(5.95), Inches(11.4), Inches(0.6),
                "LLMClient 统一封装双通道，Agent 无需关心底层实现  |  日志记录降级事件  |  7x24 高可用保障",
                font_size=15, color=DARK_GRAY, bold=False, alignment=PP_ALIGN.CENTER)


# ══════════════════════════════════════════════════════════
#  Slide 16 - RAG + 知识图谱
# ══════════════════════════════════════════════════════════
def make_slide_rag_kg():
    add_two_column_slide(
        title="RAG 检索增强 & 知识图谱",
        section_tag="TECHNICAL DEEP DIVE",
        left_items=[
            {"title": "RAG 检索增强生成", "desc": ""},
            "TutorAgent 回答问题时先检索相关知识文档",
            "将检索结果注入 LLM 上下文",
            "提高回答准确性，减少 幻觉",
            "增强领域专业性",
        ],
        right_items=[
            {"title": "知识图谱辅助路径规划", "desc": ""},
            "PathAgent 利用知识图谱理解依赖关系",
            "例如：学 面向对象 前需先学 函数 和 类",
            "生成有先后顺序的学习路径",
            "符合认知规律，循序渐进",
        ],
    )


# ══════════════════════════════════════════════════════════
#  Slide 17 - 演示步骤 1-2
# ══════════════════════════════════════════════════════════
def make_slide_demo_1():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_blue_bar(slide)

    add_textbox(slide, Inches(0.8), Inches(0.5), Inches(10), Inches(0.35),
                "DEMO FLOW", font_size=11, color=MEDIUM_GRAY)
    add_textbox(slide, Inches(0.8), Inches(0.7), Inches(11), Inches(0.6),
                "演示流程 -- 步骤 1 & 2", font_size=30, color=BLUE_DARK, bold=True)
    add_rect(slide, Inches(0.8), Inches(1.45), Inches(2), Pt(3), BLUE_PRIMARY)

    # 步骤1
    add_rounded_rect(slide, Inches(0.8), Inches(2.0), Inches(5.5), Inches(4.8), LIGHT_GRAY)
    add_rect(slide, Inches(0.8), Inches(2.0), Inches(5.5), Inches(0.6), BLUE_PRIMARY)
    add_textbox(slide, Inches(0.8), Inches(2.08), Inches(5.5), Inches(0.45),
                "Step 1  注册 / 登录 -> 创建学生画像", font_size=17, color=WHITE, bold=True,
                alignment=PP_ALIGN.CENTER)
    tf1 = add_rich_textbox(slide, Inches(1.0), Inches(2.8), Inches(5.1), Inches(3.8))
    steps1 = [
        "打开首页，点击 开始学习",
        "注册新账号（或登录已有账号）",
        "进入学生画像页面",
        "填写基本信息：学校、专业、年级",
        "选择兴趣领域和学习目标",
        "系统自动生成初始画像和雷达图",
    ]
    for s in steps1:
        add_paragraph(tf1, s, font_size=14, color=DARK_GRAY, bullet=True,
                      space_before=Pt(6), space_after=Pt(3))

    # 步骤2
    add_rounded_rect(slide, Inches(6.6), Inches(2.0), Inches(6.0), Inches(4.8), LIGHT_GRAY)
    add_rect(slide, Inches(6.6), Inches(2.0), Inches(6.0), Inches(0.6), ACCENT_GREEN)
    add_textbox(slide, Inches(6.6), Inches(2.08), Inches(6.0), Inches(0.45),
                "Step 2  多 Agent 协作生成资源", font_size=17, color=WHITE, bold=True,
                alignment=PP_ALIGN.CENTER)
    tf2 = add_rich_textbox(slide, Inches(6.8), Inches(2.8), Inches(5.6), Inches(3.8))
    steps2 = [
        "进入学习工作台",
        '输入学习主题（如 "Python面向对象编程"）',
        "选择生成全部资源",
        "观察多个 Agent 并行工作过程",
        "实时查看各 Agent 生成的流式内容",
    ]
    for s in steps2:
        add_paragraph(tf2, s, font_size=14, color=DARK_GRAY, bullet=True,
                      space_before=Pt(6), space_after=Pt(3))

    add_textbox(slide, Inches(0.8), Inches(7.0), Inches(11), Inches(0.3),
                "核心演示环节 -- 引导观众关注「多个 Agent 同时在工作」以及「内容实时在生成」",
                font_size=12, color=MEDIUM_GRAY, bold=False, alignment=PP_ALIGN.CENTER)


# ══════════════════════════════════════════════════════════
#  Slide 18 - 演示步骤 3-4
# ══════════════════════════════════════════════════════════
def make_slide_demo_2():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_blue_bar(slide)

    add_textbox(slide, Inches(0.8), Inches(0.5), Inches(10), Inches(0.35),
                "DEMO FLOW", font_size=11, color=MEDIUM_GRAY)
    add_textbox(slide, Inches(0.8), Inches(0.7), Inches(11), Inches(0.6),
                "演示流程 -- 步骤 3 & 4", font_size=30, color=BLUE_DARK, bold=True)
    add_rect(slide, Inches(0.8), Inches(1.45), Inches(2), Pt(3), BLUE_PRIMARY)

    # 步骤3
    add_rounded_rect(slide, Inches(0.8), Inches(2.0), Inches(5.5), Inches(4.8), LIGHT_GRAY)
    add_rect(slide, Inches(0.8), Inches(2.0), Inches(5.5), Inches(0.6), ACCENT_ORANGE)
    add_textbox(slide, Inches(0.8), Inches(2.08), Inches(5.5), Inches(0.45),
                "Step 3  思维导图 + 代码沙箱", font_size=17, color=WHITE, bold=True,
                alignment=PP_ALIGN.CENTER)
    tf3 = add_rich_textbox(slide, Inches(1.0), Inches(2.8), Inches(5.1), Inches(3.8))
    steps3 = [
        "切换到思维导图 Tab，展示交互式导图",
        "切换到代码 Tab，查看代码案例",
        '点击 "运行" 按钮，在沙箱中执行代码',
        "查看运行输出结果",
    ]
    for s in steps3:
        add_paragraph(tf3, s, font_size=14, color=DARK_GRAY, bullet=True,
                      space_before=Pt(8), space_after=Pt(4))

    # 步骤4
    add_rounded_rect(slide, Inches(6.6), Inches(2.0), Inches(6.0), Inches(4.8), LIGHT_GRAY)
    add_rect(slide, Inches(6.6), Inches(2.0), Inches(6.0), Inches(0.6), BLUE_DARK)
    add_textbox(slide, Inches(6.6), Inches(2.08), Inches(6.0), Inches(0.45),
                "Step 4  对话互动 + 画像更新", font_size=17, color=WHITE, bold=True,
                alignment=PP_ALIGN.CENTER)
    tf4 = add_rich_textbox(slide, Inches(6.8), Inches(2.8), Inches(5.6), Inches(3.8))
    steps4 = [
        "进入智能辅导页面",
        '提问具体问题（如 "装饰器是什么？"）',
        "TutorAgent 流式回答",
        "对话结束后画像自动更新",
    ]
    for s in steps4:
        add_paragraph(tf4, s, font_size=14, color=DARK_GRAY, bullet=True,
                      space_before=Pt(8), space_after=Pt(4))

    add_textbox(slide, Inches(0.8), Inches(7.0), Inches(11), Inches(0.3),
                "重点展示「画像随对话自动进化」的过程，体现个性化闭环",
                font_size=12, color=MEDIUM_GRAY, bold=False, alignment=PP_ALIGN.CENTER)


# ══════════════════════════════════════════════════════════
#  Slide 19 - 演示步骤 5
# ══════════════════════════════════════════════════════════
def make_slide_demo_3():
    add_content_slide(
        title="演示流程 -- 管理后台",
        subtitle="完整的运营管理能力",
        bullets=[
            {"title": "以管理员身份登录管理后台", "desc": ""},
            {"title": "用户统计", "desc": "注册用户数、活跃用户数、用户增长趋势"},
            {"title": "资源统计", "desc": "各类资源生成数量、资源使用率"},
            {"title": "对话统计", "desc": "对话次数、平均评分、高频问题分析"},
            {"title": "数据驱动运营", "desc": "面向教育机构，系统具备完整的运营管理能力"},
        ],
        section_tag="DEMO FLOW"
    )


# ══════════════════════════════════════════════════════════
#  Slide 20 - 总结
# ══════════════════════════════════════════════════════════
def make_slide_summary():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)

    # 顶部蓝色全宽横条
    add_rect(slide, Inches(0), Inches(0), SLIDE_WIDTH, Inches(0.25), BLUE_PRIMARY)
    add_rect(slide, Inches(0), Inches(7.25), SLIDE_WIDTH, Inches(0.25), BLUE_PRIMARY)

    # 标题居中
    add_textbox(slide, Inches(0), Inches(0.6), SLIDE_WIDTH, Inches(0.7),
                "总结 -- 技术栈与创新点", font_size=32, color=BLUE_DARK, bold=True,
                alignment=PP_ALIGN.CENTER)

    # 技术栈表格
    headers = ["层级", "技术栈"]
    rows = [
        ["前端", "React 18 + TypeScript + Vite + TailwindCSS"],
        ["后端", "FastAPI + Uvicorn + SQLAlchemy"],
        ["AI", "DeepSeek + 讯飞星火 + RAG"],
        ["数据", "SQLite + JWT 认证"],
        ["可视化", "Recharts + markmap + KityMinder"],
    ]
    n_rows = len(rows) + 1
    table_shape = slide.shapes.add_table(
        n_rows, 2,
        Inches(1.5), Inches(1.5),
        Inches(10), Inches(0.4) * n_rows
    )
    table = table_shape.table

    for i, h in enumerate(headers):
        cell = table.cell(0, i)
        cell.text = h
        cell.fill.solid()
        cell.fill.fore_color.rgb = BLUE_PRIMARY
        for p in cell.text_frame.paragraphs:
            p.font.size = Pt(13)
            p.font.color.rgb = WHITE
            p.font.bold = True
            p.font.name = "Microsoft YaHei"
            p.alignment = PP_ALIGN.CENTER

    for r, row_data in enumerate(rows):
        for c, val in enumerate(row_data):
            cell = table.cell(r + 1, c)
            cell.text = val
            cell.fill.solid()
            cell.fill.fore_color.rgb = WHITE if r % 2 == 0 else LIGHT_GRAY
            for p in cell.text_frame.paragraphs:
                p.font.size = Pt(12)
                p.font.color.rgb = DARK_GRAY
                p.font.name = "Microsoft YaHei"
                p.alignment = PP_ALIGN.CENTER if c == 0 else PP_ALIGN.LEFT

    # 核心创新点
    innovations = [
        ("1", "多智能体协同架构", "7 个专职 Agent 由 Orchestrator 统一编排，支持并行/串行灵活调度"),
        ("2", "画像驱动个性化", "6 维度画像 + 对话自动提取 + 随学随新，越用越懂学生"),
        ("3", "多模态资源生成", "6 种资源类型一站式生成，覆盖文档、导图、题目、代码、路径、评估"),
        ("4", "全链路流式体验", "SSE 实时推送 + 打字机效果 + Agent 状态面板"),
        ("5", "双通道 LLM 降级", "DeepSeek + 讽飞星火自动切换，保障服务高可用"),
    ]

    y_start = Inches(4.2)
    for i, (num, title, desc) in enumerate(innovations):
        y = y_start + i * Inches(0.6)
        # 编号圆圈
        circle = slide.shapes.add_shape(
            MSO_SHAPE.OVAL, Inches(1.5), y, Inches(0.35), Inches(0.35)
        )
        circle.fill.solid()
        circle.fill.fore_color.rgb = BLUE_PRIMARY
        circle.line.fill.background()
        # 编号文字
        tf_c = circle.text_frame
        tf_c.paragraphs[0].text = num
        tf_c.paragraphs[0].font.size = Pt(12)
        tf_c.paragraphs[0].font.color.rgb = WHITE
        tf_c.paragraphs[0].font.bold = True
        tf_c.paragraphs[0].font.name = "Microsoft YaHei"
        tf_c.paragraphs[0].alignment = PP_ALIGN.CENTER
        tf_c.word_wrap = False

        add_textbox(slide, Inches(2.0), y - Inches(0.02), Inches(3.0), Inches(0.35),
                    title, font_size=14, color=BLUE_DARK, bold=True)
        add_textbox(slide, Inches(5.0), y - Inches(0.02), Inches(6.5), Inches(0.35),
                    desc, font_size=12, color=MEDIUM_GRAY, bold=False)


# ══════════════════════════════════════════════════════════
#  Slide 21 - 未来展望
# ══════════════════════════════════════════════════════════
def make_slide_future():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)

    add_rect(slide, Inches(0), Inches(0), SLIDE_WIDTH, Inches(0.25), BLUE_PRIMARY)
    add_rect(slide, Inches(0), Inches(7.25), SLIDE_WIDTH, Inches(0.25), BLUE_PRIMARY)

    add_textbox(slide, Inches(0), Inches(0.6), SLIDE_WIDTH, Inches(0.7),
                "未来展望", font_size=32, color=BLUE_DARK, bold=True,
                alignment=PP_ALIGN.CENTER)

    periods = [
        ("短期（3 个月）", [
            "接入更多 LLM 通道（GPT-4、文心一言）",
            "丰富题库类型（编程填空、拖拽排序）",
            "移动端适配",
        ], BLUE_PRIMARY),
        ("中期（6 个月）", [
            "学习效果评估 + 遗忘曲线复习提醒",
            "多人协作学习模式",
            "数字人实时辅导深度集成",
        ], ACCENT_GREEN),
        ("长期愿景", [
            "构建开放的学习资源生态",
            "接入高校教学系统",
            "打造 AI 驱动的自适应学习平台",
        ], ACCENT_ORANGE),
    ]

    card_w = Inches(3.7)
    card_h = Inches(4.5)
    start_x = Inches(0.8)
    gap = Inches(0.3)
    y = Inches(1.8)

    for i, (period, items, color) in enumerate(periods):
        x = start_x + i * (card_w + gap)
        card = add_rounded_rect(slide, x, y, card_w, card_h, LIGHT_GRAY)
        # 顶部色块
        add_rect(slide, x, y, card_w, Inches(0.65), color)
        add_textbox(slide, x, y + Inches(0.1), card_w, Inches(0.45),
                    period, font_size=19, color=WHITE, bold=True, alignment=PP_ALIGN.CENTER)
        # 内容
        tf = add_rich_textbox(slide, x + Inches(0.25), y + Inches(0.9), card_w - Inches(0.5), Inches(3.2))
        for item in items:
            add_paragraph(tf, item, font_size=14, color=DARK_GRAY, bullet=True,
                          space_before=Pt(10), space_after=Pt(5))

    # 底部
    add_textbox(slide, Inches(0), Inches(6.7), SLIDE_WIDTH, Inches(0.4),
                "感谢评审老师  |  AutoLearning Team",
                font_size=16, color=MEDIUM_GRAY, bold=False, alignment=PP_ALIGN.CENTER)


# ══════════════════════════════════════════════════════════
#  主流程：生成所有幻灯片
# ══════════════════════════════════════════════════════════
def main():
    print("正在生成 AutoLearning 演示 PPT ...")

    make_slide_cover()             # Slide 1
    make_slide_pain_points()       # Slide 2
    make_slide_overview()          # Slide 3
    make_slide_architecture()      # Slide 4
    make_slide_agents_table()      # Slide 5
    make_slide_orchestration()     # Slide 6
    make_slide_agent_panel()       # Slide 7
    make_slide_profile_dimensions() # Slide 8
    make_slide_profile_auto_extract() # Slide 9
    make_slide_resources_upper()   # Slide 10
    make_slide_resources_lower()   # Slide 11
    make_slide_code_sandbox()      # Slide 12
    make_slide_quality()           # Slide 13
    make_slide_sse()               # Slide 14
    make_slide_llm_fallback()      # Slide 15
    make_slide_rag_kg()            # Slide 16
    make_slide_demo_1()            # Slide 17
    make_slide_demo_2()            # Slide 18
    make_slide_demo_3()            # Slide 19
    make_slide_summary()           # Slide 20
    make_slide_future()            # Slide 21

    output_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "docs")
    os.makedirs(output_dir, exist_ok=True)
    output_path = os.path.join(output_dir, "AutoLearning_演示.pptx")
    prs.save(output_path)
    print(f"PPT 已成功生成：{output_path}")
    print(f"共 {len(prs.slides)} 页幻灯片")


if __name__ == "__main__":
    main()
