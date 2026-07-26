"""
JobGraph 演示PPT生成脚本
基于 docs/PPT_SCRIPT.md 内容，使用 python-pptx 生成专业演示PPT
主题：多源异构数据驱动岗位和能力图谱构建与动态演化分析
"""

from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
import os

# ── 配色方案 ──────────────────────────────────────────────
BLUE_PRIMARY   = RGBColor(0x1A, 0x73, 0xE8)
BLUE_DARK      = RGBColor(0x0D, 0x47, 0xA1)
BLUE_LIGHT     = RGBColor(0xE8, 0xF0, 0xFE)
WHITE          = RGBColor(0xFF, 0xFF, 0xFF)
DARK_GRAY      = RGBColor(0x33, 0x33, 0x33)
MEDIUM_GRAY    = RGBColor(0x5F, 0x63, 0x68)
LIGHT_GRAY     = RGBColor(0xF1, 0xF3, 0xF4)
ACCENT_GREEN   = RGBColor(0x34, 0xA8, 0x53)
ACCENT_ORANGE  = RGBColor(0xF9, 0xAB, 0x00)
ACCENT_RED     = RGBColor(0xEA, 0x43, 0x35)
ACCENT_TEAL    = RGBColor(0x00, 0x96, 0x88)

SLIDE_WIDTH  = Inches(13.333)
SLIDE_HEIGHT = Inches(7.5)
BAR_WIDTH    = Inches(0.15)

prs = Presentation()
prs.slide_width  = SLIDE_WIDTH
prs.slide_height = SLIDE_HEIGHT


# ══════════════════════════════════════════════════════════
#  工具函数
# ══════════════════════════════════════════════════════════

def add_blank_slide():
    layout = prs.slide_layouts[6]
    return prs.slides.add_slide(layout)

def set_slide_bg(slide, color):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = color

def add_textbox(slide, left, top, width, height, text, font_size=18,
                color=DARK_GRAY, bold=False, alignment=PP_ALIGN.LEFT,
                font_name="Microsoft YaHei"):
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
    txBox = slide.shapes.add_textbox(left, top, width, height)
    tf = txBox.text_frame
    tf.word_wrap = True
    return tf

def add_paragraph(tf, text, font_size=16, color=DARK_GRAY, bold=False,
                  alignment=PP_ALIGN.LEFT, space_before=Pt(6),
                  space_after=Pt(4), bullet=False, level=0,
                  font_name="Microsoft YaHei"):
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
    shape = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.4), top, BAR_WIDTH, height)
    shape.fill.solid()
    shape.fill.fore_color.rgb = BLUE_PRIMARY
    shape.line.fill.background()
    return shape

def add_rect(slide, left, top, width, height, fill_color):
    shape = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, left, top, width, height)
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill_color
    shape.line.fill.background()
    return shape

def add_rounded_rect(slide, left, top, width, height, fill_color):
    shape = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill_color
    shape.line.fill.background()
    return shape

def add_content_slide(title, bullets, subtitle=None, section_tag=None):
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
    bullet_start = Inches(1.9)
    if subtitle:
        add_textbox(slide, Inches(0.8), Inches(1.7), Inches(11), Inches(0.4),
                    subtitle, font_size=16, color=MEDIUM_GRAY)
        bullet_start = Inches(2.3)
    tf = add_rich_textbox(slide, Inches(0.8), bullet_start, Inches(11.5), Inches(4.8))
    for item in bullets:
        if isinstance(item, dict):
            add_paragraph(tf, item["title"], font_size=17, color=DARK_GRAY, bold=True,
                          space_before=Pt(10), space_after=Pt(2), bullet=True)
            if "desc" in item:
                add_paragraph(tf, item["desc"], font_size=14, color=MEDIUM_GRAY,
                              space_before=Pt(0), space_after=Pt(6), level=1)
        else:
            add_paragraph(tf, item, font_size=17, color=DARK_GRAY,
                          space_before=Pt(8), space_after=Pt(4), bullet=True)
    return slide

def add_table_slide(title, headers, rows, section_tag=None):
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
    n_rows = len(rows) + 1
    n_cols = len(headers)
    tbl_width = Inches(11.5)
    tbl_height = Inches(0.45) * n_rows
    table_shape = slide.shapes.add_table(n_rows, n_cols, Inches(0.8), Inches(1.8), tbl_width, tbl_height)
    table = table_shape.table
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

def add_two_column_slide(title, left_items, right_items, section_tag=None):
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
    add_rounded_rect(slide, Inches(0.8), Inches(1.8), Inches(5.5), Inches(5.0), LIGHT_GRAY)
    tf_left = add_rich_textbox(slide, Inches(1.0), Inches(1.9), Inches(5.1), Inches(4.8))
    for item in left_items:
        if isinstance(item, dict):
            add_paragraph(tf_left, item["title"], font_size=16, color=BLUE_DARK, bold=True,
                          space_before=Pt(8), space_after=Pt(2), bullet=True)
        else:
            add_paragraph(tf_left, item, font_size=15, color=DARK_GRAY, bullet=True,
                          space_before=Pt(6), space_after=Pt(3))
    add_rounded_rect(slide, Inches(6.6), Inches(1.8), Inches(6.0), Inches(5.0), LIGHT_GRAY)
    tf_right = add_rich_textbox(slide, Inches(6.8), Inches(1.9), Inches(5.6), Inches(4.8))
    for item in right_items:
        if isinstance(item, dict):
            add_paragraph(tf_right, item["title"], font_size=16, color=BLUE_DARK, bold=True,
                          space_before=Pt(8), space_after=Pt(2), bullet=True)
        else:
            add_paragraph(tf_right, item, font_size=15, color=DARK_GRAY, bullet=True,
                          space_before=Pt(6), space_after=Pt(3))
    return slide


# ══════════════════════════════════════════════════════════
#  各页幻灯片
# ══════════════════════════════════════════════════════════

def make_slide_cover():
    slide = add_blank_slide()
    add_rect(slide, Inches(0), Inches(0), SLIDE_WIDTH, Inches(0.25), BLUE_PRIMARY)
    add_rect(slide, Inches(0), Inches(7.25), SLIDE_WIDTH, Inches(0.25), BLUE_PRIMARY)
    set_slide_bg(slide, WHITE)
    add_rect(slide, Inches(1.2), Inches(1.8), Inches(0.12), Inches(2.8), BLUE_PRIMARY)
    add_textbox(slide, Inches(1.6), Inches(1.5), Inches(10), Inches(0.8),
                "JobGraph", font_size=52, color=BLUE_DARK, bold=True)
    add_textbox(slide, Inches(1.6), Inches(2.3), Inches(10), Inches(0.7),
                "多源异构数据驱动岗位和能力图谱构建与动态演化分析", font_size=26, color=DARK_GRAY, bold=True)
    add_textbox(slide, Inches(1.6), Inches(3.2), Inches(10), Inches(0.5),
                "基于多智能体协同架构的就业市场智能分析平台",
                font_size=18, color=MEDIUM_GRAY)
    add_textbox(slide, Inches(0), Inches(6.5), SLIDE_WIDTH, Inches(0.5),
                "岗位能力图谱赛题参赛作品", font_size=16, color=MEDIUM_GRAY, alignment=PP_ALIGN.CENTER)
    add_rounded_rect(slide, Inches(10.5), Inches(2.0), Inches(2.2), Inches(2.2), BLUE_LIGHT)
    add_textbox(slide, Inches(10.6), Inches(2.5), Inches(2.0), Inches(1.2),
                "Multi-Agent\nGraph System", font_size=16, color=BLUE_PRIMARY, bold=True,
                alignment=PP_ALIGN.CENTER)

def make_slide_pain_points():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_blue_bar(slide)
    add_textbox(slide, Inches(0.8), Inches(0.9), Inches(11), Inches(0.6),
                "就业市场分析的痛点", font_size=30, color=BLUE_DARK, bold=True)
    add_rect(slide, Inches(0.8), Inches(1.55), Inches(2), Pt(3), BLUE_PRIMARY)
    pains = [
        ("数据分散", "岗位信息散落在多个招聘平台、\n行业报告中，缺乏统一视图", ACCENT_RED),
        ("分析滞后", "依赖人工统计，无法实时\n反映市场变化", ACCENT_ORANGE),
        ("能力脱节", "企业需求与求职者能力之间\n存在信息不对称", ACCENT_ORANGE),
        ("趋势不明", "新兴技能和消退技能难以\n及时识别", ACCENT_RED),
    ]
    card_w = Inches(2.7)
    card_h = Inches(3.8)
    start_x = Inches(0.8)
    gap = Inches(0.25)
    for i, (title, desc, accent) in enumerate(pains):
        x = start_x + i * (card_w + gap)
        y = Inches(2.2)
        add_rounded_rect(slide, x, y, card_w, card_h, LIGHT_GRAY)
        add_rect(slide, x, y, card_w, Pt(5), accent)
        add_textbox(slide, x + Inches(0.2), y + Inches(0.3), Inches(1), Inches(0.5),
                    f"0{i+1}", font_size=28, color=accent, bold=True)
        add_textbox(slide, x + Inches(0.2), y + Inches(1.0), card_w - Inches(0.4), Inches(0.5),
                    title, font_size=18, color=DARK_GRAY, bold=True)
        add_textbox(slide, x + Inches(0.2), y + Inches(1.7), card_w - Inches(0.4), Inches(1.8),
                    desc, font_size=14, color=MEDIUM_GRAY)

def make_slide_overview():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_blue_bar(slide)
    add_textbox(slide, Inches(0.8), Inches(0.9), Inches(11), Inches(0.6),
                "JobGraph 系统概览", font_size=30, color=BLUE_DARK, bold=True)
    add_rect(slide, Inches(0.8), Inches(1.55), Inches(2), Pt(3), BLUE_PRIMARY)
    add_textbox(slide, Inches(0.8), Inches(1.85), Inches(11), Inches(0.45),
                "多源异构数据驱动的岗位和能力图谱构建与动态演化分析平台",
                font_size=18, color=BLUE_PRIMARY, bold=True)
    agents = [
        ("DataCollector", "数据采集", "多源异构\n数据采集", BLUE_PRIMARY),
        ("JobAnalysis", "岗位分析", "需求分析\n结构化提取", ACCENT_GREEN),
        ("SkillExtract", "能力抽取", "技能标准化\n层级划分", ACCENT_GREEN),
        ("GraphBuild", "图谱构建", "DAG图谱\n自动构建", ACCENT_ORANGE),
        ("Evolution", "演化分析", "时序分析\n趋势预测", ACCENT_ORANGE),
        ("Match", "匹配推荐", "多维匹配\n差距分析", BLUE_DARK),
        ("Report", "报告生成", "RAG增强\n自动报告", BLUE_DARK),
    ]
    card_w = Inches(1.55)
    card_h = Inches(3.6)
    start_x = Inches(0.8)
    gap = Inches(0.18)
    y = Inches(2.7)
    for i, (name, role, desc, color) in enumerate(agents):
        x = start_x + i * (card_w + gap)
        add_rounded_rect(slide, x, y, card_w, card_h, LIGHT_GRAY)
        add_rect(slide, x, y, card_w, Pt(4), color)
        add_textbox(slide, x + Inches(0.08), y + Inches(0.2), card_w - Inches(0.16), Inches(0.4),
                    name, font_size=11, color=color, bold=True, alignment=PP_ALIGN.CENTER)
        add_textbox(slide, x + Inches(0.08), y + Inches(0.7), card_w - Inches(0.16), Inches(0.4),
                    role, font_size=12, color=DARK_GRAY, bold=True, alignment=PP_ALIGN.CENTER)
        add_textbox(slide, x + Inches(0.08), y + Inches(1.4), card_w - Inches(0.16), Inches(1.5),
                    desc, font_size=10, color=MEDIUM_GRAY, alignment=PP_ALIGN.CENTER)
    add_textbox(slide, Inches(0.8), Inches(6.6), Inches(11), Inches(0.4),
                "核心能力：7 Agent 协同  |  多源异构数据融合  |  图谱自动构建  |  动态演化分析  |  智能匹配推荐",
                font_size=13, color=MEDIUM_GRAY)

def make_slide_architecture():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_blue_bar(slide)
    add_textbox(slide, Inches(0.8), Inches(0.9), Inches(11), Inches(0.6),
                "技术架构总览", font_size=30, color=BLUE_DARK, bold=True)
    add_rect(slide, Inches(0.8), Inches(1.55), Inches(2), Pt(3), BLUE_PRIMARY)
    layers = [
        ("接入层", "React 18 + TypeScript + Vite + TailwindCSS + D3.js + ECharts", BLUE_LIGHT, BLUE_PRIMARY),
        ("编排层", "Orchestrator + 7 个专职 Agent（数据采集/岗位分析/能力抽取/图谱构建/演化/匹配/报告）", RGBColor(0xE8, 0xF5, 0xE9), ACCENT_GREEN),
        ("能力层", "LLM 双通道 + RAG 检索 + 图谱服务 + 演化分析 + 匹配推荐", RGBColor(0xFE, 0xF7, 0xE0), ACCENT_ORANGE),
        ("数据层", "SQLite + Neo4j 图数据库 + Redis 缓存", RGBColor(0xFC, 0xE4, 0xEC), ACCENT_RED),
    ]
    box_w = Inches(11.5)
    box_h = Inches(1.1)
    start_y = Inches(2.0)
    gap = Inches(0.2)
    for i, (name, techs, bg_color, text_color) in enumerate(layers):
        y = start_y + i * (box_h + gap)
        add_rounded_rect(slide, Inches(0.8), y, box_w, box_h, bg_color)
        add_rounded_rect(slide, Inches(0.8), y, Inches(1.8), box_h, text_color)
        add_textbox(slide, Inches(0.9), y + Inches(0.2), Inches(1.6), Inches(0.6),
                    name, font_size=20, color=WHITE, bold=True, alignment=PP_ALIGN.CENTER)
        add_textbox(slide, Inches(2.9), y + Inches(0.25), Inches(9), Inches(0.6),
                    techs, font_size=15, color=DARK_GRAY)
    add_textbox(slide, Inches(0.8), Inches(6.8), Inches(11), Inches(0.4),
                "Orchestrator 作为核心编排器，统一调度 7 个 Agent 完成从数据采集到图谱构建的全流程",
                font_size=14, color=MEDIUM_GRAY, alignment=PP_ALIGN.CENTER)

def make_slide_agents_table():
    headers = ["Agent", "职责", "亮点"]
    rows = [
        ["DataCollectorAgent", "多源异构数据采集", "不调用 LLM，纯数据工程"],
        ["JobAnalysisAgent", "岗位需求分析", "结构化提取核心职责和要求"],
        ["SkillExtractAgent", "能力要素抽取", "标准化分类 + 层级划分"],
        ["GraphBuildAgent", "图谱自动构建", "DAG 结构 + 社区发现"],
        ["EvolutionAgent", "演化趋势分析", "时序分析 + 趋势预测"],
        ["MatchAgent", "匹配推荐", "多维度匹配 + 差距分析"],
        ["ReportAgent", "报告生成", "RAG 增强 + 自动报告"],
    ]
    add_table_slide("7 个 Agent 职责一览", headers, rows, section_tag="MULTI-AGENT ARCHITECTURE")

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
        ("单 Agent 模式", "run_single", "独立任务，直接调用单个 Agent", "场景：仅数据采集、仅生成报告", BLUE_PRIMARY),
        ("并行模式", "run_parallel", "多 Agent 同时执行，结果并行输出", "场景：同时进行岗位分析和能力抽取\n技术：asyncio.Queue 汇合事件流", ACCENT_GREEN),
        ("串行模式", "run_sequential", "按顺序执行，后续 Agent 可读取前序结果", "场景：先采集数据 -> 再分析 -> 最后构建图谱", ACCENT_ORANGE),
    ]
    card_w = Inches(3.7)
    card_h = Inches(4.5)
    start_x = Inches(0.8)
    gap = Inches(0.3)
    y = Inches(2.0)
    for i, (title, func, desc, scene, color) in enumerate(modes):
        x = start_x + i * (card_w + gap)
        add_rounded_rect(slide, x, y, card_w, card_h, LIGHT_GRAY)
        add_rect(slide, x, y, card_w, Pt(5), color)
        add_textbox(slide, x + Inches(0.2), y + Inches(0.3), card_w - Inches(0.4), Inches(0.45),
                    title, font_size=20, color=color, bold=True, alignment=PP_ALIGN.CENTER)
        add_textbox(slide, x + Inches(0.2), y + Inches(0.85), card_w - Inches(0.4), Inches(0.35),
                    func, font_size=12, color=MEDIUM_GRAY, alignment=PP_ALIGN.CENTER)
        add_textbox(slide, x + Inches(0.25), y + Inches(1.5), card_w - Inches(0.5), Inches(1.0),
                    desc, font_size=14, color=DARK_GRAY)
        add_textbox(slide, x + Inches(0.25), y + Inches(2.8), card_w - Inches(0.5), Inches(1.5),
                    scene, font_size=12, color=MEDIUM_GRAY)

def make_slide_multi_source_data():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_blue_bar(slide)
    add_textbox(slide, Inches(0.8), Inches(0.5), Inches(10), Inches(0.35),
                "MULTI-SOURCE DATA FUSION", font_size=11, color=MEDIUM_GRAY)
    add_textbox(slide, Inches(0.8), Inches(0.7), Inches(11), Inches(0.6),
                "多源异构数据采集与融合", font_size=30, color=BLUE_DARK, bold=True)
    add_rect(slide, Inches(0.8), Inches(1.45), Inches(2), Pt(3), BLUE_PRIMARY)
    sources = [
        ("招聘网站", "51job / BOSS / 智联", "HTML/API数据", BLUE_PRIMARY),
        ("行业报告", "人力资源研究报告", "PDF解析", ACCENT_GREEN),
        ("技能标准", "国家职业标准", "结构化数据", ACCENT_ORANGE),
        ("企业官网", "组织架构/岗位体系", "HTML解析", BLUE_DARK),
    ]
    card_w = Inches(2.7)
    card_h = Inches(3.5)
    start_x = Inches(0.8)
    gap = Inches(0.25)
    y = Inches(2.0)
    for i, (name, desc, dtype, color) in enumerate(sources):
        x = start_x + i * (card_w + gap)
        add_rounded_rect(slide, x, y, card_w, card_h, LIGHT_GRAY)
        add_rect(slide, x, y, card_w, Inches(0.55), color)
        add_textbox(slide, x, y + Inches(0.08), card_w, Inches(0.4),
                    name, font_size=18, color=WHITE, bold=True, alignment=PP_ALIGN.CENTER)
        add_textbox(slide, x + Inches(0.15), y + Inches(0.8), card_w - Inches(0.3), Inches(0.4),
                    desc, font_size=14, color=DARK_GRAY, bold=True, alignment=PP_ALIGN.CENTER)
        add_textbox(slide, x + Inches(0.15), y + Inches(1.5), card_w - Inches(0.3), Inches(0.4),
                    f"数据类型：{dtype}", font_size=12, color=MEDIUM_GRAY, alignment=PP_ALIGN.CENTER)
    add_textbox(slide, Inches(0.8), Inches(5.8), Inches(11.5), Inches(1.0),
                "数据融合流程：采集 -> 清洗 -> 去重 -> 标准化 -> 入库\n"
                "不同来源的异构数据经过统一处理后，为图谱构建提供高质量数据支撑",
                font_size=14, color=MEDIUM_GRAY)

def make_slide_graph_construction():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_blue_bar(slide)
    add_textbox(slide, Inches(0.8), Inches(0.5), Inches(10), Inches(0.35),
                "COMPETENCY GRAPH", font_size=11, color=MEDIUM_GRAY)
    add_textbox(slide, Inches(0.8), Inches(0.7), Inches(11), Inches(0.6),
                "岗位-能力图谱构建", font_size=30, color=BLUE_DARK, bold=True)
    add_rect(slide, Inches(0.8), Inches(1.45), Inches(2), Pt(3), BLUE_PRIMARY)
    node_types = [
        ("岗位节点", "Job", "Java后端工程师\n数据分析师", BLUE_PRIMARY),
        ("技能节点", "Skill", "Java / Python\nSpring Boot / MySQL", ACCENT_GREEN),
        ("行业节点", "Industry", "互联网 / 金融\n制造 / 医疗", ACCENT_ORANGE),
        ("认证节点", "Certification", "PMP / AWS\nOracle认证", BLUE_DARK),
    ]
    card_w = Inches(2.7)
    card_h = Inches(2.5)
    start_x = Inches(0.8)
    gap = Inches(0.25)
    y = Inches(2.0)
    for i, (name, ntype, examples, color) in enumerate(node_types):
        x = start_x + i * (card_w + gap)
        add_rounded_rect(slide, x, y, card_w, card_h, LIGHT_GRAY)
        add_rect(slide, x, y, card_w, Pt(5), color)
        add_textbox(slide, x + Inches(0.15), y + Inches(0.2), card_w - Inches(0.3), Inches(0.35),
                    f"{name} ({ntype})", font_size=14, color=color, bold=True, alignment=PP_ALIGN.CENTER)
        add_textbox(slide, x + Inches(0.15), y + Inches(0.8), card_w - Inches(0.3), Inches(1.2),
                    examples, font_size=12, color=MEDIUM_GRAY, alignment=PP_ALIGN.CENTER)
    add_textbox(slide, Inches(0.8), Inches(4.8), Inches(11.5), Inches(0.5),
                "边类型：requires（要求）| belongs_to（属于）| prerequisite（前置）| related（关联）| evolves_to（演进）",
                font_size=14, color=DARK_GRAY, bold=True)
    add_textbox(slide, Inches(0.8), Inches(5.5), Inches(11.5), Inches(1.0),
                "图谱特性：DAG有向无环图 + 拓扑排序 + 社区发现 + 路径查询\n"
                "构建流程：数据采集 -> 岗位分析 -> 能力抽取 -> 图谱写入 -> 版本化存储",
                font_size=14, color=MEDIUM_GRAY)

def make_slide_evolution():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_blue_bar(slide)
    add_textbox(slide, Inches(0.8), Inches(0.5), Inches(10), Inches(0.35),
                "DYNAMIC EVOLUTION ANALYSIS", font_size=11, color=MEDIUM_GRAY)
    add_textbox(slide, Inches(0.8), Inches(0.7), Inches(11), Inches(0.6),
                "动态演化分析（核心创新）", font_size=30, color=BLUE_DARK, bold=True)
    add_rect(slide, Inches(0.8), Inches(1.45), Inches(2), Pt(3), BLUE_PRIMARY)
    dims = [
        ("技能热度趋势", "热门技能的兴起与衰退\n快速上升/稳定/快速下降", ACCENT_RED),
        ("岗位需求变化", "新兴岗位识别、消退预警\n需求量变化趋势", ACCENT_ORANGE),
        ("薪资水平走势", "不同技能的薪资变化\n高薪技能排行", ACCENT_GREEN),
        ("能力要求升级", "技能等级要求的变化\n新兴技能学习建议", BLUE_DARK),
    ]
    card_w = Inches(2.7)
    card_h = Inches(3.2)
    start_x = Inches(0.8)
    gap = Inches(0.25)
    y = Inches(2.0)
    for i, (name, desc, color) in enumerate(dims):
        x = start_x + i * (card_w + gap)
        add_rounded_rect(slide, x, y, card_w, card_h, LIGHT_GRAY)
        add_rect(slide, x, y, Pt(5), card_h, color)
        add_textbox(slide, x + Inches(0.25), y + Inches(0.25), card_w - Inches(0.4), Inches(0.45),
                    name, font_size=18, color=color, bold=True)
        add_textbox(slide, x + Inches(0.25), y + Inches(0.9), card_w - Inches(0.4), Inches(1.8),
                    desc, font_size=13, color=MEDIUM_GRAY)
    add_textbox(slide, Inches(0.8), Inches(5.5), Inches(11.5), Inches(1.4),
                "分析方法：图谱快照对比 + 时序趋势分析 + 趋势预测\n"
                "可视化：趋势折线图 + 热力图 + 桑基图\n"
                '"我们不只是构建一个静态的图谱，而是追踪图谱随时间的动态变化"',
                font_size=14, color=MEDIUM_GRAY)

def make_slide_match():
    add_content_slide(
        title="智能匹配推荐",
        subtitle="基于图谱的岗位-能力匹配分析",
        bullets=[
            {"title": "技能匹配度", "desc": "求职者现有技能与岗位要求的匹配分析"},
            {"title": "经验匹配度", "desc": "工作年限和项目经验的匹配评估"},
            {"title": "差距分析", "desc": "缺失技能、需要提升的技能、优势技能一目了然"},
            {"title": "推荐策略", "desc": "个性化学习路径推荐、技能提升建议、岗位推荐列表"},
            {"title": "综合匹配分", "desc": "0-100分综合匹配度评分，直观展示匹配程度"},
        ],
        section_tag="INTELLIGENT MATCHING"
    )

def make_slide_rag_kg():
    add_two_column_slide(
        title="RAG 检索增强 & 知识图谱",
        section_tag="TECHNICAL DEEP DIVE",
        left_items=[
            {"title": "RAG 检索增强生成", "desc": ""},
            "ReportAgent 生成报告时先检索行业报告和学术文献",
            "将检索结果注入 LLM 上下文",
            "提高分析的专业性和准确性",
            "减少 LLM 幻觉，增强领域专业性",
        ],
        right_items=[
            {"title": "知识图谱辅助分析", "desc": ""},
            "利用图谱拓扑结构理解技能间的前置依赖关系",
            "例如：学 Spring Boot 前需先掌握 Java 基础",
            "生成有先后顺序的技能提升路径",
            "拓扑排序确保学习顺序合理",
        ],
    )

def make_slide_sse():
    add_content_slide(
        title="流式体验 -- SSE 实时推送",
        subtitle="全链路 Server-Sent Events 流式架构",
        bullets=[
            {"title": "后端 -> 前端：逐字推送", "desc": "FastAPI StreamingResponse + async generator 逐 token 推送"},
            {"title": "前端打字机效果", "desc": "fetch + ReadableStream / EventSource 实时渲染"},
            {"title": "实时 Agent 状态面板", "desc": "每个 Agent 状态实时更新（等待/执行中/完成）"},
            {"title": "事件时间线", "desc": "清晰记录执行过程，用户看到 AI 边分析边输出"},
        ],
        section_tag="STREAMING EXPERIENCE"
    )

def make_slide_llm_fallback():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_blue_bar(slide)
    add_textbox(slide, Inches(0.8), Inches(0.5), Inches(10), Inches(0.35),
                "TECHNICAL DEEP DIVE", font_size=11, color=MEDIUM_GRAY)
    add_textbox(slide, Inches(0.8), Inches(0.7), Inches(11), Inches(0.6),
                "LLM 双通道降级策略", font_size=30, color=BLUE_DARK, bold=True)
    add_rect(slide, Inches(0.8), Inches(1.45), Inches(2), Pt(3), BLUE_PRIMARY)
    add_rounded_rect(slide, Inches(0.8), Inches(2.0), Inches(5.5), Inches(3.5), BLUE_LIGHT)
    add_rect(slide, Inches(0.8), Inches(2.0), Inches(5.5), Inches(0.6), BLUE_PRIMARY)
    add_textbox(slide, Inches(0.8), Inches(2.08), Inches(5.5), Inches(0.45),
                "主通道：DeepSeek API", font_size=18, color=WHITE, bold=True, alignment=PP_ALIGN.CENTER)
    tf_main = add_rich_textbox(slide, Inches(1.0), Inches(2.8), Inches(5.1), Inches(2.5))
    add_paragraph(tf_main, "响应速度快、生成质量高", font_size=15, color=DARK_GRAY, bullet=True, space_before=Pt(8))
    add_paragraph(tf_main, "支持流式和非流式两种调用", font_size=15, color=DARK_GRAY, bullet=True, space_before=Pt(8))
    add_paragraph(tf_main, "主力模型，承载主要请求", font_size=15, color=DARK_GRAY, bullet=True, space_before=Pt(8))
    add_rounded_rect(slide, Inches(6.6), Inches(2.0), Inches(6.0), Inches(3.5), RGBColor(0xFE, 0xF7, 0xE0))
    add_rect(slide, Inches(6.6), Inches(2.0), Inches(6.0), Inches(0.6), ACCENT_ORANGE)
    add_textbox(slide, Inches(6.6), Inches(2.08), Inches(6.0), Inches(0.45),
                "备通道：讯飞星火 API", font_size=18, color=WHITE, bold=True, alignment=PP_ALIGN.CENTER)
    tf_bak = add_rich_textbox(slide, Inches(6.8), Inches(2.8), Inches(5.6), Inches(2.5))
    add_paragraph(tf_bak, "国内稳定、有免费额度", font_size=15, color=DARK_GRAY, bullet=True, space_before=Pt(8))
    add_paragraph(tf_bak, "DeepSeek 超时/失败时自动切换", font_size=15, color=DARK_GRAY, bullet=True, space_before=Pt(8))
    add_paragraph(tf_bak, "对用户完全透明、无感知", font_size=15, color=DARK_GRAY, bullet=True, space_before=Pt(8))
    add_rounded_rect(slide, Inches(0.8), Inches(5.8), Inches(11.8), Inches(1.0), LIGHT_GRAY)
    add_textbox(slide, Inches(1.0), Inches(5.95), Inches(11.4), Inches(0.6),
                "LLMClient 统一封装双通道  |  日志记录降级事件  |  7x24 高可用保障",
                font_size=15, color=DARK_GRAY, alignment=PP_ALIGN.CENTER)

def make_slide_demo():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_blue_bar(slide)
    add_textbox(slide, Inches(0.8), Inches(0.5), Inches(10), Inches(0.35),
                "DEMO FLOW", font_size=11, color=MEDIUM_GRAY)
    add_textbox(slide, Inches(0.8), Inches(0.7), Inches(11), Inches(0.6),
                "演示流程", font_size=30, color=BLUE_DARK, bold=True)
    add_rect(slide, Inches(0.8), Inches(1.45), Inches(2), Pt(3), BLUE_PRIMARY)
    steps = [
        ("Step 1", "登录系统 + 配置数据源", "配置目标岗位和数据源\n启动多源数据采集", BLUE_PRIMARY),
        ("Step 2", "多Agent协作构建图谱", "观察7个Agent并行工作\n实时查看图谱构建进度", ACCENT_GREEN),
        ("Step 3", "查看图谱 + 演化趋势", "交互式图谱可视化\n技能热度变化趋势图", ACCENT_ORANGE),
        ("Step 4", "匹配分析 + 报告生成", "能力差距分析\n自动生成完整分析报告", BLUE_DARK),
    ]
    card_w = Inches(2.7)
    card_h = Inches(4.2)
    start_x = Inches(0.8)
    gap = Inches(0.25)
    y = Inches(2.0)
    for i, (step, title, desc, color) in enumerate(steps):
        x = start_x + i * (card_w + gap)
        add_rounded_rect(slide, x, y, card_w, card_h, LIGHT_GRAY)
        add_rect(slide, x, y, card_w, Inches(0.55), color)
        add_textbox(slide, x, y + Inches(0.08), card_w, Inches(0.4),
                    step, font_size=14, color=WHITE, bold=True, alignment=PP_ALIGN.CENTER)
        add_textbox(slide, x + Inches(0.15), y + Inches(0.8), card_w - Inches(0.3), Inches(0.4),
                    title, font_size=16, color=DARK_GRAY, bold=True, alignment=PP_ALIGN.CENTER)
        add_textbox(slide, x + Inches(0.15), y + Inches(1.5), card_w - Inches(0.3), Inches(2.0),
                    desc, font_size=13, color=MEDIUM_GRAY, alignment=PP_ALIGN.CENTER)
        if i < len(steps) - 1:
            add_textbox(slide, x + card_w + Inches(0.03), y + Inches(1.8), Inches(0.25), Inches(0.4),
                        ">>>", font_size=14, color=BLUE_PRIMARY, bold=True, alignment=PP_ALIGN.CENTER)

def make_slide_summary():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_rect(slide, Inches(0), Inches(0), SLIDE_WIDTH, Inches(0.25), BLUE_PRIMARY)
    add_rect(slide, Inches(0), Inches(7.25), SLIDE_WIDTH, Inches(0.25), BLUE_PRIMARY)
    add_textbox(slide, Inches(0), Inches(0.6), SLIDE_WIDTH, Inches(0.7),
                "总结 -- 技术栈与创新点", font_size=32, color=BLUE_DARK, bold=True,
                alignment=PP_ALIGN.CENTER)
    headers = ["层级", "技术栈"]
    rows = [
        ["前端", "React 18 + TypeScript + Vite + TailwindCSS + D3.js + ECharts"],
        ["后端", "FastAPI + Uvicorn + SQLAlchemy"],
        ["AI", "DeepSeek + 讯飞星火 + RAG 检索增强"],
        ["数据", "SQLite + Neo4j 图数据库 + Redis"],
        ["可视化", "D3.js + ECharts + Cytoscape.js + Recharts"],
    ]
    n_rows = len(rows) + 1
    table_shape = slide.shapes.add_table(n_rows, 2, Inches(1.5), Inches(1.5), Inches(10), Inches(0.4) * n_rows)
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
    innovations = [
        ("1", "多源异构数据融合", "从招聘网站、行业报告、技能标准等多源异构数据自动采集与融合"),
        ("2", "多智能体协同架构", "7 个专职 Agent 由 Orchestrator 统一编排，支持并行/串行灵活调度"),
        ("3", "动态演化分析", "基于图谱快照对比和时序分析，追踪岗位需求和能力要求的演化趋势"),
        ("4", "智能匹配推荐", "基于图谱的多维度匹配算法，生成差距分析和个性化提升建议"),
        ("5", "全链路流式体验", "SSE 实时推送 + 打字机效果 + Agent 状态面板"),
    ]
    y_start = Inches(4.2)
    for i, (num, title, desc) in enumerate(innovations):
        y = y_start + i * Inches(0.6)
        circle = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(1.5), y, Inches(0.35), Inches(0.35))
        circle.fill.solid()
        circle.fill.fore_color.rgb = BLUE_PRIMARY
        circle.line.fill.background()
        tf_c = circle.text_frame
        tf_c.paragraphs[0].text = num
        tf_c.paragraphs[0].font.size = Pt(12)
        tf_c.paragraphs[0].font.color.rgb = WHITE
        tf_c.paragraphs[0].font.bold = True
        tf_c.paragraphs[0].font.name = "Microsoft YaHei"
        tf_c.paragraphs[0].alignment = PP_ALIGN.CENTER
        add_textbox(slide, Inches(2.0), y - Inches(0.02), Inches(3.0), Inches(0.35),
                    title, font_size=14, color=BLUE_DARK, bold=True)
        add_textbox(slide, Inches(5.0), y - Inches(0.02), Inches(6.5), Inches(0.35),
                    desc, font_size=12, color=MEDIUM_GRAY)

def make_slide_future():
    slide = add_blank_slide()
    set_slide_bg(slide, WHITE)
    add_rect(slide, Inches(0), Inches(0), SLIDE_WIDTH, Inches(0.25), BLUE_PRIMARY)
    add_rect(slide, Inches(0), Inches(7.25), SLIDE_WIDTH, Inches(0.25), BLUE_PRIMARY)
    add_textbox(slide, Inches(0), Inches(0.6), SLIDE_WIDTH, Inches(0.7),
                "未来展望", font_size=32, color=BLUE_DARK, bold=True, alignment=PP_ALIGN.CENTER)
    periods = [
        ("短期（3 个月）", [
            "接入更多数据源（LinkedIn、拉勾网）",
            "增强图谱推理能力（基于GNN）",
            "移动端适配",
        ], BLUE_PRIMARY),
        ("中期（6 个月）", [
            "引入大语言模型微调提升精度",
            "多行业、多地区对比分析",
            "构建实时数据流处理管道",
        ], ACCENT_GREEN),
        ("长期愿景", [
            "打造全国最大的岗位-能力图谱平台",
            "为高校人才培养方案提供数据支撑",
            "构建开放的就业市场智能分析生态",
        ], ACCENT_ORANGE),
    ]
    card_w = Inches(3.7)
    card_h = Inches(4.5)
    start_x = Inches(0.8)
    gap = Inches(0.3)
    y = Inches(1.8)
    for i, (period, items, color) in enumerate(periods):
        x = start_x + i * (card_w + gap)
        add_rounded_rect(slide, x, y, card_w, card_h, LIGHT_GRAY)
        add_rect(slide, x, y, card_w, Inches(0.65), color)
        add_textbox(slide, x, y + Inches(0.1), card_w, Inches(0.45),
                    period, font_size=19, color=WHITE, bold=True, alignment=PP_ALIGN.CENTER)
        tf = add_rich_textbox(slide, x + Inches(0.25), y + Inches(0.9), card_w - Inches(0.5), Inches(3.2))
        for item in items:
            add_paragraph(tf, item, font_size=14, color=DARK_GRAY, bullet=True,
                          space_before=Pt(10), space_after=Pt(5))
    add_textbox(slide, Inches(0), Inches(6.7), SLIDE_WIDTH, Inches(0.4),
                "感谢评审老师  |  JobGraph Team",
                font_size=16, color=MEDIUM_GRAY, alignment=PP_ALIGN.CENTER)


# ══════════════════════════════════════════════════════════
#  主流程
# ══════════════════════════════════════════════════════════
def main():
    print("正在生成 JobGraph 演示 PPT ...")

    make_slide_cover()                # Slide 1 - 封面
    make_slide_pain_points()          # Slide 2 - 痛点
    make_slide_overview()             # Slide 3 - 系统概览
    make_slide_architecture()         # Slide 4 - 技术架构
    make_slide_agents_table()         # Slide 5 - Agent职责表
    make_slide_orchestration()        # Slide 6 - 编排模式
    make_slide_multi_source_data()    # Slide 7 - 多源数据采集
    make_slide_graph_construction()   # Slide 8 - 图谱构建
    make_slide_evolution()            # Slide 9 - 演化分析
    make_slide_match()                # Slide 10 - 匹配推荐
    make_slide_rag_kg()               # Slide 11 - RAG+知识图谱
    make_slide_sse()                  # Slide 12 - SSE流式
    make_slide_llm_fallback()         # Slide 13 - LLM双通道
    make_slide_demo()                 # Slide 14 - 演示流程
    make_slide_summary()              # Slide 15 - 总结
    make_slide_future()               # Slide 16 - 未来展望

    output_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "介绍")
    os.makedirs(output_dir, exist_ok=True)
    output_path = os.path.join(output_dir, "JobGraph_多源异构数据驱动岗位和能力图谱构建与动态演化分析.pptx")
    prs.save(output_path)
    print(f"PPT 已成功生成：{output_path}")
    print(f"共 {len(prs.slides)} 页幻灯片")

if __name__ == "__main__":
    main()
