"""
数据库初始化脚本
创建数据库表并添加测试数据
"""
import sys
from pathlib import Path

# 添加项目根目录到Python路径
sys.path.insert(0, str(Path(__file__).parent))

from app.core.database import Base, engine
from app.models import User, StudentProfile, LearningPath, Question, AnswerRecord, LearningResource, Conversation
from app.core.security import get_password_hash
from sqlalchemy.orm import Session
import uuid


def init_database():
    """初始化数据库"""
    print("正在创建数据库表...")

    # 创建所有表
    Base.metadata.create_all(bind=engine)

    print("[OK] 数据库表创建成功")


def create_test_data():
    """创建测试数据"""
    print("\n正在创建测试数据...")

    from app.core.database import SessionLocal
    db = SessionLocal()

    try:
        # 检查是否已有数据
        existing_user = db.query(User).first()
        if existing_user:
            print("[WARNING] 数据库已有数据，跳过测试数据创建")
            return

        # 创建测试学生用户
        student_id = str(uuid.uuid4())
        test_student = User(
            id=student_id,
            username="student001",
            password_hash=get_password_hash("123456"),
            role="student",
            email="student001@example.com"
        )
        db.add(test_student)

        # 创建测试管理员用户
        admin_id = str(uuid.uuid4())
        test_admin = User(
            id=admin_id,
            username="admin",
            password_hash=get_password_hash("admin123"),
            role="admin",
            email="admin@example.com"
        )
        db.add(test_admin)

        # 创建学生画像
        profile_data = {
            "dimensions": [
                {"name": "学习能力", "value": 75},
                {"name": "知识掌握", "value": 60},
                {"name": "学习动力", "value": 80},
                {"name": "时间管理", "value": 65},
                {"name": "问题解决", "value": 70},
                {"name": "创新思维", "value": 55},
                {"name": "团队协作", "value": 85},
                {"name": "自主学习", "value": 72}
            ]
        }

        test_profile = StudentProfile(
            id=str(uuid.uuid4()),
            user_id=student_id,
            name="张三",
            age=20,
            grade="大二",
            school="某某大学",
            major="计算机科学与技术",
            learning_style="visual",
            knowledge_level=6,
            learning_goal="掌握机器学习基础知识，为研究生学习做准备",
            profile_data=profile_data
        )
        db.add(test_profile)

        # 创建测试学习路径
        path_data = {
            "stages": [
                {
                    "stage": 1,
                    "title": "Python基础",
                    "description": "学习Python基本语法和数据结构",
                    "duration": "2周",
                    "topics": ["变量与数据类型", "控制流", "函数", "面向对象"]
                },
                {
                    "stage": 2,
                    "title": "数据分析基础",
                    "description": "学习NumPy和Pandas库",
                    "duration": "2周",
                    "topics": ["NumPy数组", "Pandas DataFrame", "数据清洗", "数据可视化"]
                },
                {
                    "stage": 3,
                    "title": "机器学习入门",
                    "description": "学习基本的机器学习算法",
                    "duration": "3周",
                    "topics": ["线性回归", "逻辑回归", "决策树", "模型评估"]
                }
            ]
        }

        path_id = str(uuid.uuid4())
        test_path = LearningPath(
            id=path_id,
            user_id=student_id,
            title="机器学习入门路径",
            description="从Python基础到机器学习的完整学习路径",
            subject="机器学习",
            difficulty="intermediate",
            total_stages=3,
            current_stage=1,
            status="active",
            path_data=path_data
        )
        db.add(test_path)

        # 创建测试题目
        test_question = Question(
            id=str(uuid.uuid4()),
            path_id=path_id,
            stage=1,
            question_text="Python中哪个数据类型是可变的？",
            question_type="choice",
            options={
                "A": "tuple",
                "B": "list",
                "C": "str",
                "D": "int"
            },
            correct_answer="B",
            explanation="list是可变数据类型，可以修改其元素；而tuple、str和int都是不可变类型。",
            knowledge_points=["Python数据类型", "可变与不可变"],
            difficulty=2
        )
        db.add(test_question)

        db.commit()

        print("[OK] 测试数据创建成功")
        print("\n测试账号信息：")
        print("=" * 50)
        print("学生账号：")
        print(f"  用户名: student001")
        print(f"  密码: 123456")
        print("\n管理员账号：")
        print(f"  用户名: admin")
        print(f"  密码: admin123")
        print("=" * 50)

    except Exception as e:
        print(f"[ERROR] 创建测试数据失败: {e}")
        db.rollback()
    finally:
        db.close()


if __name__ == "__main__":
    print("=" * 50)
    print("AutoLearning V2 数据库初始化")
    print("=" * 50)

    init_database()

    # 询问是否创建测试数据
    create_test = input("\n是否创建测试数据？(y/n): ").lower().strip()
    if create_test == 'y':
        create_test_data()

    print("\n[OK] 数据库初始化完成！")
