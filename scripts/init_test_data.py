# -*- coding: utf-8 -*-
"""
批量插入20个测试岗位画像 + 管理员账号到数据库
用法: python init_test_data.py
"""

import sys
import os
import uuid
import random

# 确保从项目根目录导入
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.core.database import SessionLocal, engine
from app.core.security import get_password_hash
from app.models import User, StudentProfile


# ============================================================
# 20个岗位画像数据定义
# ============================================================

STUDENTS = [
    {
        "username": "zhangwei",
        "name": "张伟",
        "email": "zhangwei@test.com",
        "age": 20,
        "grade": "大二",
        "school": "中国科学技术大学",
        "major": "计算机科学与技术",
        "learning_style": "visual",
        "knowledge_level": 7,
        "learning_goal": "掌握深度学习框架，完成图像识别项目",
        "dimensions": {"知识掌握": 7, "学习态度": 8, "实践能力": 6, "理解深度": 7, "学习效率": 6, "进步速度": 7},
    },
    {
        "username": "liuna",
        "name": "刘娜",
        "email": "liuna@test.com",
        "age": 19,
        "grade": "大一",
        "school": "浙江大学",
        "major": "软件工程",
        "learning_style": "reading",
        "knowledge_level": 3,
        "learning_goal": "打好编程基础，熟悉至少一门编程语言",
        "dimensions": {"知识掌握": 3, "学习态度": 9, "实践能力": 2, "理解深度": 4, "学习效率": 5, "进步速度": 6},
    },
    {
        "username": "wangqiang",
        "name": "王强",
        "email": "wangqiang@test.com",
        "age": 22,
        "grade": "大四",
        "school": "北京大学",
        "major": "数据科学",
        "learning_style": "kinesthetic",
        "knowledge_level": 9,
        "learning_goal": "完成毕业设计，研究大语言模型微调技术",
        "dimensions": {"知识掌握": 9, "学习态度": 7, "实践能力": 9, "理解深度": 8, "学习效率": 8, "进步速度": 6},
    },
    {
        "username": "chenxiaoyu",
        "name": "陈晓宇",
        "email": "chenxiaoyu@test.com",
        "age": 21,
        "grade": "大三",
        "school": "上海交通大学",
        "major": "人工智能",
        "learning_style": "visual",
        "knowledge_level": 6,
        "learning_goal": "理解机器学习原理，能独立构建推荐系统",
        "dimensions": {"知识掌握": 6, "学习态度": 7, "实践能力": 5, "理解深度": 6, "学习效率": 7, "进步速度": 8},
    },
    {
        "username": "zhaolei",
        "name": "赵磊",
        "email": "zhaolei@test.com",
        "age": 23,
        "grade": "研一",
        "school": "华中科技大学",
        "major": "信息安全",
        "learning_style": "auditory",
        "knowledge_level": 8,
        "learning_goal": "深入研究网络安全攻防技术，发表学术论文",
        "dimensions": {"知识掌握": 8, "学习态度": 6, "实践能力": 8, "理解深度": 9, "学习效率": 5, "进步速度": 5},
    },
    {
        "username": "sunmei",
        "name": "孙美",
        "email": "sunmei@test.com",
        "age": 18,
        "grade": "大一",
        "school": "南京大学",
        "major": "电子信息工程",
        "learning_style": "综合",
        "knowledge_level": 2,
        "learning_goal": "了解电子电路基础，学会C语言编程",
        "dimensions": {"知识掌握": 2, "学习态度": 8, "实践能力": 3, "理解深度": 2, "学习效率": 4, "进步速度": 7},
    },
    {
        "username": "huangpeng",
        "name": "黄鹏",
        "email": "huangpeng@test.com",
        "age": 24,
        "grade": "研二",
        "school": "清华大学",
        "major": "计算机科学与技术",
        "learning_style": "kinesthetic",
        "knowledge_level": 10,
        "learning_goal": "研究分布式系统架构，推动开源项目",
        "dimensions": {"知识掌握": 10, "学习态度": 9, "实践能力": 10, "理解深度": 9, "学习效率": 9, "进步速度": 4},
    },
    {
        "username": "zhoujing",
        "name": "周静",
        "email": "zhoujing@test.com",
        "age": 20,
        "grade": "大二",
        "school": "武汉大学",
        "major": "数学与应用数学",
        "learning_style": "reading",
        "knowledge_level": 5,
        "learning_goal": "强化数学分析能力，为转专业AI做准备",
        "dimensions": {"知识掌握": 5, "学习态度": 9, "实践能力": 3, "理解深度": 7, "学习效率": 6, "进步速度": 7},
    },
    {
        "username": "wugang",
        "name": "吴刚",
        "email": "wugang@test.com",
        "age": 21,
        "grade": "大三",
        "school": "哈尔滨工业大学",
        "major": "自动化",
        "learning_style": "visual",
        "knowledge_level": 6,
        "learning_goal": "掌握嵌入式开发和ROS机器人系统",
        "dimensions": {"知识掌握": 6, "学习态度": 6, "实践能力": 7, "理解深度": 5, "学习效率": 6, "进步速度": 6},
    },
    {
        "username": "huangli",
        "name": "黄丽",
        "email": "huangli@test.com",
        "age": 22,
        "grade": "大四",
        "school": "西安电子科技大学",
        "major": "软件工程",
        "learning_style": "auditory",
        "knowledge_level": 7,
        "learning_goal": "备战秋招，提升系统设计能力",
        "dimensions": {"知识掌握": 7, "学习态度": 8, "实践能力": 6, "理解深度": 6, "学习效率": 8, "进步速度": 7},
    },
    {
        "username": "xujun",
        "name": "徐俊",
        "email": "xujun@test.com",
        "age": 19,
        "grade": "大一",
        "school": "同济大学",
        "major": "计算机科学与技术",
        "learning_style": "kinesthetic",
        "knowledge_level": 1,
        "learning_goal": "零基础入门编程，学会Web开发",
        "dimensions": {"知识掌握": 1, "学习态度": 10, "实践能力": 1, "理解深度": 1, "学习效率": 3, "进步速度": 8},
    },
    {
        "username": "linfang",
        "name": "林芳",
        "email": "linfang@test.com",
        "age": 23,
        "grade": "研一",
        "school": "中山大学",
        "major": "数据科学",
        "learning_style": "综合",
        "knowledge_level": 8,
        "learning_goal": "掌握大数据处理技术栈，完成用户行为分析项目",
        "dimensions": {"知识掌握": 8, "学习态度": 7, "实践能力": 8, "理解深度": 7, "学习效率": 7, "进步速度": 6},
    },
    {
        "username": "yangfei",
        "name": "杨飞",
        "email": "yangfei@test.com",
        "age": 20,
        "grade": "大二",
        "school": "电子科技大学",
        "major": "人工智能",
        "learning_style": "visual",
        "knowledge_level": 4,
        "learning_goal": "学习Python数据处理和基本机器学习算法",
        "dimensions": {"知识掌握": 4, "学习态度": 7, "实践能力": 5, "理解深度": 3, "学习效率": 6, "进步速度": 8},
    },
    {
        "username": "hechao",
        "name": "何超",
        "email": "hechao@test.com",
        "age": 21,
        "grade": "大三",
        "school": "北京航空航天大学",
        "major": "信息安全",
        "learning_style": "auditory",
        "knowledge_level": 5,
        "learning_goal": "考取CISP证书，掌握渗透测试基础",
        "dimensions": {"知识掌握": 5, "学习态度": 6, "实践能力": 6, "理解深度": 4, "学习效率": 5, "进步速度": 5},
    },
    {
        "username": "gaoyue",
        "name": "高悦",
        "email": "gaoyue@test.com",
        "age": 24,
        "grade": "研二",
        "school": "复旦大学",
        "major": "软件工程",
        "learning_style": "reading",
        "knowledge_level": 9,
        "learning_goal": "研究微服务架构设计，撰写技术博客",
        "dimensions": {"知识掌握": 9, "学习态度": 8, "实践能力": 8, "理解深度": 9, "学习效率": 7, "进步速度": 3},
    },
    {
        "username": "tangbo",
        "name": "唐博",
        "email": "tangbo@test.com",
        "age": 19,
        "grade": "大一",
        "school": "天津大学",
        "major": "电子信息工程",
        "learning_style": "kinesthetic",
        "knowledge_level": 2,
        "learning_goal": "了解信号处理基础，学会使用Arduino开发板",
        "dimensions": {"知识掌握": 2, "学习态度": 7, "实践能力": 4, "理解深度": 2, "学习效率": 5, "进步速度": 6},
    },
    {
        "username": "songya",
        "name": "宋雅",
        "email": "songya@test.com",
        "age": 22,
        "grade": "大四",
        "school": "东南大学",
        "major": "自动化",
        "learning_style": "综合",
        "knowledge_level": 7,
        "learning_goal": "完成智能控制系统毕业设计，掌握PLC编程",
        "dimensions": {"知识掌握": 7, "学习态度": 8, "实践能力": 7, "理解深度": 6, "学习效率": 7, "进步速度": 6},
    },
    {
        "username": "guorui",
        "name": "郭锐",
        "email": "guorui@test.com",
        "age": 20,
        "grade": "大二",
        "school": "中南大学",
        "major": "数学与应用数学",
        "learning_style": "visual",
        "knowledge_level": 3,
        "learning_goal": "学好概率统计和线性代数，打好数学基础",
        "dimensions": {"知识掌握": 3, "学习态度": 8, "实践能力": 2, "理解深度": 4, "学习效率": 4, "进步_speed": 5},
    },
    {
        "username": "panlu",
        "name": "潘露",
        "email": "panlu@test.com",
        "age": 21,
        "grade": "大三",
        "school": "华南理工大学",
        "major": "计算机科学与技术",
        "learning_style": "auditory",
        "knowledge_level": 6,
        "learning_goal": "掌握Linux运维和Docker容器化技术",
        "dimensions": {"知识掌握": 6, "学习态度": 7, "实践能力": 7, "理解深度": 5, "学习效率": 7, "进步_speed": 7},
    },
    {
        "username": "luoyang",
        "name": "罗阳",
        "email": "luoyang@test.com",
        "age": 23,
        "grade": "研一",
        "school": "北京理工大学",
        "major": "人工智能",
        "learning_style": "kinesthetic",
        "knowledge_level": 8,
        "learning_goal": "研究自然语言处理，参与开源NLP工具开发",
        "dimensions": {"知识掌握": 8, "学习态度": 9, "实践能力": 9, "理解深度": 7, "学习效率": 8, "进步_speed": 7},
    },
]


def main():
    # 修复数据中可能的拼写错误：将 "进步_speed" 统一为 "进步速度"
    for s in STUDENTS:
        dims = s["dimensions"]
        if "进步_speed" in dims:
            dims["进步速度"] = dims.pop("进步_speed")

    db = SessionLocal()
    try:
        # --- 查询已存在的用户名，避免重复插入 ---
        existing_usernames = {
            u.username for u in db.query(User.username).all()
        }
        print(f"[INFO] 数据库中已有 {len(existing_usernames)} 个用户。")

        # --- 创建管理员账号（如不存在） ---
        if "admin" not in existing_usernames:
            admin_id = str(uuid.uuid4())
            admin = User(
                id=admin_id,
                username="admin",
                password_hash=get_password_hash("admin123"),
                role="admin",
                email="admin@autolearning.com",
            )
            db.add(admin)
            print(f"[OK] 管理员账号已创建: admin / admin123  (id={admin_id})")
        else:
            print("[SKIP] 管理员账号已存在，跳过。")

        # --- 批量创建学生 + 画像（跳过已存在的用户名） ---
        created = 0
        skipped = 0
        for stu in STUDENTS:
            if stu["username"] in existing_usernames:
                skipped += 1
                print(f"  [SKIP] {stu['name']} ({stu['username']}) 已存在，跳过。")
                continue

            user_id = str(uuid.uuid4())

            user = User(
                id=user_id,
                username=stu["username"],
                password_hash=get_password_hash("123456"),
                role="student",
                email=stu["email"],
            )
            db.add(user)

            profile = StudentProfile(
                id=str(uuid.uuid4()),
                user_id=user_id,
                name=stu["name"],
                age=stu["age"],
                grade=stu["grade"],
                school=stu["school"],
                major=stu["major"],
                learning_style=stu["learning_style"],
                knowledge_level=stu["knowledge_level"],
                learning_goal=stu["learning_goal"],
                profile_data={"dimensions": [
                    {"name": k, "value": v} for k, v in stu["dimensions"].items()
                ]},
            )
            db.add(profile)
            created += 1
            print(f"  [NEW {created:02d}] {stu['name']} ({stu['username']}) - {stu['major']} {stu['grade']} "
                  f"水平={stu['knowledge_level']} 风格={stu['learning_style']}")

        db.commit()
        print(f"\n[DONE] 新增 {created} 个学生，跳过 {skipped} 个已存在的学生。")
        print("所有新增学生密码统一为: 123456")

    except Exception as e:
        db.rollback()
        print(f"[ERROR] 插入失败: {e}", file=sys.stderr)
        raise
    finally:
        db.close()


if __name__ == "__main__":
    main()
