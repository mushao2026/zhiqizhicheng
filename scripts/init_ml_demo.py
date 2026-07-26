"""
IT行业岗位能力图谱深度演示数据初始化脚本

为 demo_ml 用户预置完整的IT行业岗位-能力图谱、演化记录、匹配结果和对话记录。
运行方式: python init_ml_demo.py
"""

import sys
import os
import uuid
import json
import random
from datetime import datetime, timedelta

# 将项目根目录加入 sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bcrypt
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.database import Base
from app.models import (
    User, StudentProfile, LearningPath,
    Question, AnswerRecord, LearningResource,
    Conversation,
)

# ---------------------------------------------------------------------------
# 数据库初始化
# ---------------------------------------------------------------------------
DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "autolearning.db")
DATABASE_URL = f"sqlite:///{DB_PATH}"
engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# ---------------------------------------------------------------------------
# 辅助函数
# ---------------------------------------------------------------------------

def uid() -> str:
    return str(uuid.uuid4())


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


# ---------------------------------------------------------------------------
# 1. 创建 demo_ml 用户
# ---------------------------------------------------------------------------

def create_user(session):
    """创建 demo_ml 用户，如果已存在则跳过并返回 user_id。"""
    existing = session.query(User).filter(User.username == "demo_ml").first()
    if existing:
        print(f"[INFO] 用户 demo_ml 已存在 (id={existing.id})，跳过创建用户。")
        return existing.id

    user_id = uid()
    user = User(
        id=user_id,
        username="demo_ml",
        password_hash=hash_password("123456"),
        role="student",
        email="demo_ml@example.com",
    )
    session.add(user)
    session.flush()
    print(f"[OK] 创建用户 demo_ml (id={user_id})")
    return user_id


# ---------------------------------------------------------------------------
# 2. 创建学生画像
# ---------------------------------------------------------------------------

def create_profile(session, user_id: str):
    """为 demo_ml 创建学生画像。"""
    existing = session.query(StudentProfile).filter(
        StudentProfile.user_id == user_id
    ).first()
    if existing:
        print(f"[INFO] 画像已存在 (id={existing.id})，跳过。")
        return existing.id

    profile_id = uid()
    profile = StudentProfile(
        id=profile_id,
        user_id=user_id,
        name="张明",
        age=21,
        grade="大三",
        school="北京大学",
        major="计算机科学与技术",
        learning_style="visual",
        knowledge_level=6,
        learning_goal="系统掌握机器学习核心算法，能够独立完成从数据处理到模型部署的全流程项目。",
        profile_data={
            "dimensions": [
                {"name": "知识掌握", "value": 65},
                {"name": "学习态度", "value": 85},
                {"name": "实践能力", "value": 55},
                {"name": "理解深度", "value": 60},
                {"name": "学习效率", "value": 70},
                {"name": "进步速度", "value": 75},
            ],
            "strengths": ["编程基础扎实", "数学功底较好", "自学能力强"],
            "weaknesses": ["缺乏实战经验", "对深度学习了解不多"],
            "interests": ["计算机视觉", "自然语言处理", "推荐系统"],
            "skill_radar": {
                "编程能力": 7,
                "数学基础": 6,
                "数据分析": 5,
                "机器学习": 3,
                "深度学习": 2,
                "工程能力": 4,
            },
        },
    )
    session.add(profile)
    session.flush()
    print(f"[OK] 创建学生画像: 张明 (id={profile_id})")
    return profile_id


# ---------------------------------------------------------------------------
# 3. 创建学习路径
# ---------------------------------------------------------------------------

PATH_DATA = {
    "stages": [
        {
            "stage": 1,
            "title": "数学基础与Python环境",
            "description": "夯实机器学习必备的数学基础，搭建Python数据科学开发环境。",
            "topics": [
                "线性代数基础（向量、矩阵运算、特征值分解）",
                "概率统计（贝叶斯定理、常见分布、假设检验）",
                "Python数据科学工具链（NumPy、Pandas、Matplotlib）",
            ],
            "duration_weeks": 2,
        },
        {
            "stage": 2,
            "title": "监督学习算法",
            "description": "系统学习主流监督学习算法，理解模型原理与调参技巧。",
            "topics": [
                "线性回归与正则化（Ridge / Lasso）",
                "逻辑回归与最大熵模型",
                "决策树与集成方法（随机森林、GBDT）",
                "支持向量机（SVM）与核函数",
                "模型评估与交叉验证",
            ],
            "duration_weeks": 3,
        },
        {
            "stage": 3,
            "title": "无监督学习与降维",
            "description": "掌握聚类和降维技术，为高维数据分析打下基础。",
            "topics": [
                "K-Means 聚类及其变体",
                "PCA 主成分分析与降维",
                "DBSCAN 密度聚类",
            ],
            "duration_weeks": 2,
        },
        {
            "stage": 4,
            "title": "深度学习入门",
            "description": "从感知机到深度神经网络，使用PyTorch构建和训练模型。",
            "topics": [
                "神经网络基础（前馈、反向传播）",
                "卷积神经网络（CNN）",
                "循环神经网络（RNN / LSTM）",
                "PyTorch 实战：图像分类与文本分类",
            ],
            "duration_weeks": 3,
        },
        {
            "stage": 5,
            "title": "综合项目实战",
            "description": "通过竞赛和部署实践，将所学知识转化为可交付的工程项目。",
            "topics": [
                "Kaggle 竞赛实战（Titanic / House Prices）",
                "模型导出与服务化部署（Flask / FastAPI）",
                "MLOps 基础（MLflow、DVC、CI/CD）",
            ],
            "duration_weeks": 2,
        },
    ],
    "total_duration_weeks": 12,
    "prerequisites": ["Python基础", "高等数学"],
}


def create_learning_path(session, user_id: str):
    """创建机器学习学习路径。"""
    existing = session.query(LearningPath).filter(
        LearningPath.user_id == user_id,
        LearningPath.subject == "机器学习",
    ).first()
    if existing:
        # 幂等：更新 current_stage 为 2（已开始第二阶段）
        if existing.current_stage < 2:
            existing.current_stage = 2
            session.flush()
            print(f"[OK] 更新学习路径 current_stage -> 2")
        else:
            print(f"[INFO] 学习路径已存在 (id={existing.id}, current_stage={existing.current_stage})，跳过。")
        return existing.id

    path_id = uid()
    lp = LearningPath(
        id=path_id,
        user_id=user_id,
        title="机器学习从入门到精通",
        description="系统学习机器学习核心算法与实战应用",
        subject="机器学习",
        difficulty="中级",
        total_stages=5,
        current_stage=2,  # 已开始第二阶段
        status="active",
        path_data=PATH_DATA,
    )
    session.add(lp)
    session.flush()
    print(f"[OK] 创建学习路径: 机器学习从入门到精通 (id={path_id}), current_stage=2")
    return path_id


# ---------------------------------------------------------------------------
# 4. 创建学习资源
# ---------------------------------------------------------------------------

RESOURCES = [
    # ── 阶段1: 数学基础与Python环境 ──
    {
        "stage": 1,
        "resource_type": "course_document",
        "title": "线性代数与概率统计速查手册",
        "content": {
            "sections": [
                {
                    "heading": "向量与矩阵基础",
                    "body": "向量是机器学习中最基本的数据表示形式。一个n维向量可以表示为v=[v1,v2,...,vn]。"
                            "矩阵乘法是线性模型的核心运算，理解矩阵的秩、行列式和逆矩阵对后续学习至关重要。",
                },
                {
                    "heading": "概率论核心概念",
                    "body": "条件概率P(A|B)和贝叶斯定理是分类算法的理论基础。"
                            "常见概率分布包括正态分布、伯努利分布和多项式分布，它们分别对应不同的数据生成假设。",
                },
                {
                    "heading": "统计推断",
                    "body": "最大似然估计(MLE)和最大后验估计(MAP)是模型参数学习的两种经典方法。"
                            "理解偏差-方差权衡(bias-variance tradeoff)有助于选择合适的模型复杂度。",
                },
            ],
            "key_formulas": [
                "矩阵乘法: (AB)ij = Σk Aik * Bkj",
                "贝叶斯定理: P(A|B) = P(B|A)*P(A) / P(B)",
                "MLE: θ* = argmax θ ∏ P(xi|θ)",
            ],
        },
    },
    {
        "stage": 1,
        "resource_type": "mindmap",
        "title": "机器学习数学基础思维导图",
        "content": {
            "root": "机器学习数学基础",
            "children": [
                {
                    "name": "线性代数",
                    "children": [
                        {"name": "向量空间"},
                        {"name": "矩阵分解（SVD/特征值）"},
                        {"name": "正交性与投影"},
                    ],
                },
                {
                    "name": "概率统计",
                    "children": [
                        {"name": "概率分布"},
                        {"name": "贝叶斯推断"},
                        {"name": "假设检验"},
                    ],
                },
                {
                    "name": "优化理论",
                    "children": [
                        {"name": "梯度下降"},
                        {"name": "凸优化"},
                        {"name": "拉格朗日乘子法"},
                    ],
                },
            ],
        },
    },
    {
        "stage": 1,
        "resource_type": "code_cases",
        "title": "NumPy & Pandas 快速上手",
        "content": {
            "cases": [
                {
                    "title": "NumPy矩阵运算",
                    "code": (
                        "import numpy as np\n"
                        "# 创建矩阵\n"
                        "A = np.array([[1, 2], [3, 4]])\n"
                        "B = np.array([[5, 6], [7, 8]])\n"
                        "# 矩阵乘法\n"
                        "C = A @ B\n"
                        "print('A @ B =\\n', C)\n"
                        "# 特征值分解\n"
                        "eigenvalues, eigenvectors = np.linalg.eig(A)\n"
                        "print('特征值:', eigenvalues)"
                    ),
                    "explanation": "演示NumPy的矩阵乘法和特征值分解，这是后续PCA和SVD的基础。",
                },
                {
                    "title": "Pandas数据处理",
                    "code": (
                        "import pandas as pd\n"
                        "# 读取数据\n"
                        "df = pd.read_csv('data.csv')\n"
                        "# 基本统计\n"
                        "print(df.describe())\n"
                        "# 缺失值处理\n"
                        "df.fillna(df.mean(), inplace=True)\n"
                        "# 特征编码\n"
                        "df_encoded = pd.get_dummies(df, columns=['category'])"
                    ),
                    "explanation": "演示Pandas的基本操作，包括描述性统计、缺失值处理和分类变量编码。",
                },
            ],
        },
    },

    # ── 阶段2: 监督学习算法 ──
    {
        "stage": 2,
        "resource_type": "course_document",
        "title": "监督学习算法全景",
        "content": {
            "sections": [
                {
                    "heading": "线性回归",
                    "body": "线性回归假设输出是输入特征的线性组合: y = w^T * x + b。"
                            "通过最小化均方误差(MSE)来学习参数。正则化技术(Ridge L2, Lasso L1)可以防止过拟合。",
                },
                {
                    "heading": "逻辑回归",
                    "body": "逻辑回归虽然名字中有'回归'，但实际是分类算法。"
                            "它通过Sigmoid函数将线性输出映射到[0,1]区间，表示样本属于正类的概率。",
                },
                {
                    "heading": "决策树与集成方法",
                    "body": "决策树通过信息增益或基尼不纯度递归划分特征空间。"
                            "随机森林通过Bagging集成多棵决策树降低方差，GBDT通过Boosting逐步拟合残差。",
                },
                {
                    "heading": "支持向量机(SVM)",
                    "body": "SVM的目标是找到一个最大间隔超平面来分隔不同类别的样本。"
                            "核函数技巧使SVM能够处理非线性分类问题，常用核函数包括RBF核和多项式核。",
                },
            ],
        },
    },
    {
        "stage": 2,
        "resource_type": "code_cases",
        "title": "Sklearn经典算法实战",
        "content": {
            "cases": [
                {
                    "title": "波士顿房价预测 - 线性回归",
                    "code": (
                        "from sklearn.linear_model import LinearRegression, Ridge\n"
                        "from sklearn.model_selection import train_test_split\n"
                        "from sklearn.metrics import mean_squared_error, r2_score\n"
                        "from sklearn.datasets import make_regression\n"
                        "\n"
                        "X, y = make_regression(n_samples=500, n_features=10, noise=10, random_state=42)\n"
                        "X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2)\n"
                        "\n"
                        "# 普通线性回归\n"
                        "lr = LinearRegression().fit(X_train, y_train)\n"
                        "# Ridge回归（L2正则化）\n"
                        "ridge = Ridge(alpha=1.0).fit(X_train, y_train)\n"
                        "\n"
                        "print(f'LinearRegression R2: {lr.score(X_test, y_test):.4f}')\n"
                        "print(f'Ridge R2: {ridge.score(X_test, y_test):.4f}')"
                    ),
                    "explanation": "对比普通线性回归和Ridge回归的效果，理解正则化的作用。",
                },
                {
                    "title": "鸢尾花分类 - 决策树与随机森林",
                    "code": (
                        "from sklearn.tree import DecisionTreeClassifier\n"
                        "from sklearn.ensemble import RandomForestClassifier\n"
                        "from sklearn.datasets import load_iris\n"
                        "from sklearn.model_selection import cross_val_score\n"
                        "\n"
                        "iris = load_iris()\n"
                        "X, y = iris.data, iris.target\n"
                        "\n"
                        "dt = DecisionTreeClassifier(max_depth=3, random_state=42)\n"
                        "rf = RandomForestClassifier(n_estimators=100, random_state=42)\n"
                        "\n"
                        "dt_scores = cross_val_score(dt, X, y, cv=5)\n"
                        "rf_scores = cross_val_score(rf, X, y, cv=5)\n"
                        "\n"
                        "print(f'决策树 CV准确率: {dt_scores.mean():.4f} ± {dt_scores.std():.4f}')\n"
                        "print(f'随机森林 CV准确率: {rf_scores.mean():.4f} ± {rf_scores.std():.4f}')"
                    ),
                    "explanation": "通过交叉验证对比单棵决策树和随机森林的性能差异，体会集成学习的优势。",
                },
                {
                    "title": "SVM手写数字识别",
                    "code": (
                        "from sklearn.svm import SVC\n"
                        "from sklearn.datasets import load_digits\n"
                        "from sklearn.model_selection import train_test_split\n"
                        "from sklearn.metrics import classification_report\n"
                        "\n"
                        "digits = load_digits()\n"
                        "X_train, X_test, y_train, y_test = train_test_split(\n"
                        "    digits.data, digits.target, test_size=0.3, random_state=42\n"
                        ")\n"
                        "\n"
                        "svm = SVC(kernel='rbf', C=10, gamma='scale')\n"
                        "svm.fit(X_train, y_train)\n"
                        "print(classification_report(y_test, svm.predict(X_test)))"
                    ),
                    "explanation": "使用RBF核SVM对手写数字数据集进行分类，展示SVM在高维数据上的表现。",
                },
            ],
        },
    },
    {
        "stage": 2,
        "resource_type": "extended_reading",
        "title": "模型评估与选择：深入理解泛化能力",
        "content": {
            "articles": [
                {
                    "title": "偏差-方差权衡(Bias-Variance Tradeoff)",
                    "summary": "模型的泛化误差可以分解为偏差、方差和噪声三部分。"
                               "简单模型偏差高方差低（欠拟合），复杂模型偏差低方差高（过拟合）。"
                               "好的模型需要在两者之间找到平衡点。",
                },
                {
                    "title": "交叉验证策略",
                    "summary": "K折交叉验证将数据分为K份，轮流用其中K-1份训练、1份验证。"
                               "相比简单的训练/测试划分，交叉验证能更稳定地估计模型性能。"
                               "分层交叉验证(Stratified K-Fold)适合类别不平衡的数据。",
                },
                {
                    "title": "常用评估指标对比",
                    "summary": "分类：准确率(Accuracy)、精确率(Precision)、召回率(Recall)、F1、AUC-ROC。"
                               "回归：MSE、RMSE、MAE、R2。"
                               "选择评估指标时需要结合业务目标：医疗诊断重召回率，垃圾邮件重精确率。",
                },
            ],
        },
    },

    # ── 阶段3: 无监督学习与降维 ──
    {
        "stage": 3,
        "resource_type": "course_document",
        "title": "聚类与降维算法精讲",
        "content": {
            "sections": [
                {
                    "heading": "K-Means聚类",
                    "body": "K-Means是最经典的划分聚类算法，通过迭代优化将数据划分为K个簇。"
                            "算法步骤：(1)随机初始化K个质心 (2)将每个样本分配到最近的质心 (3)更新质心为簇内均值 (4)重复直到收敛。"
                            "肘部法则(Elbow Method)和轮廓系数(Silhouette Score)可用于确定最优K值。",
                },
                {
                    "heading": "PCA主成分分析",
                    "body": "PCA通过正交变换将数据投影到方差最大的方向上，实现降维。"
                            "步骤：(1)数据标准化 (2)计算协方差矩阵 (3)特征值分解 (4)选择前k个主成分。"
                            "PCA是无监督的线性降维方法，非线性降维可考虑t-SNE和UMAP。",
                },
                {
                    "heading": "DBSCAN密度聚类",
                    "body": "DBSCAN基于密度的概念进行聚类，不需要预先指定簇数。"
                            "核心概念：核心点(邻域内有足够多点)、边界点、噪声点。"
                            "优势：能发现任意形状的簇，对噪声鲁棒。劣势：对参数eps和min_samples敏感。",
                },
            ],
        },
    },
    {
        "stage": 3,
        "resource_type": "code_cases",
        "title": "聚类与降维实战代码",
        "content": {
            "cases": [
                {
                    "title": "K-Means客户分群",
                    "code": (
                        "from sklearn.cluster import KMeans\n"
                        "from sklearn.preprocessing import StandardScaler\n"
                        "import numpy as np\n"
                        "\n"
                        "# 模拟客户数据\n"
                        "np.random.seed(42)\n"
                        "X = np.vstack([\n"
                        "    np.random.randn(100, 2) + [2, 2],\n"
                        "    np.random.randn(100, 2) + [-2, -2],\n"
                        "    np.random.randn(100, 2) + [5, -3]\n"
                        "])\n"
                        "\n"
                        "scaler = StandardScaler()\n"
                        "X_scaled = scaler.fit_transform(X)\n"
                        "\n"
                        "kmeans = KMeans(n_clusters=3, random_state=42, n_init=10)\n"
                        "labels = kmeans.fit_predict(X_scaled)\n"
                        "print(f'各簇样本数: {np.bincount(labels)}')"
                    ),
                    "explanation": "使用K-Means对模拟客户数据进行分群，展示聚类的基本流程。",
                },
                {
                    "title": "PCA可视化高维数据",
                    "code": (
                        "from sklearn.decomposition import PCA\n"
                        "from sklearn.datasets import load_digits\n"
                        "\n"
                        "digits = load_digits()\n"
                        "X = digits.data  # 64维\n"
                        "\n"
                        "# 降到2维\n"
                        "pca = PCA(n_components=2)\n"
                        "X_2d = pca.fit_transform(X)\n"
                        "\n"
                        "print(f'原始维度: {X.shape[1]}')\n"
                        "print(f'降维后: {X_2d.shape[1]}')\n"
                        "print(f'解释方差比: {pca.explained_variance_ratio_}')\n"
                        "print(f'累计解释方差: {sum(pca.explained_variance_ratio_):.4f}')"
                    ),
                    "explanation": "使用PCA将64维手写数字数据降到2维，观察各主成分解释的方差比。",
                },
            ],
        },
    },

    # ── 阶段4: 深度学习入门 ──
    {
        "stage": 4,
        "resource_type": "course_document",
        "title": "深度学习核心概念",
        "content": {
            "sections": [
                {
                    "heading": "神经网络基础",
                    "body": "神经网络由输入层、隐藏层和输出层组成。每层的神经元与下一层全连接。"
                            "激活函数（ReLU、Sigmoid、Tanh）引入非线性，使网络能拟合复杂函数。"
                            "反向传播算法(Backpropagation)利用链式法则计算梯度，通过梯度下降更新权重。",
                },
                {
                    "heading": "卷积神经网络(CNN)",
                    "body": "CNN通过卷积层提取局部特征，池化层降低空间维度，全连接层做分类。"
                            "经典架构：LeNet → AlexNet → VGG → ResNet → EfficientNet。"
                            "卷积操作的参数共享大幅减少模型参数量，是图像识别的核心技术。",
                },
                {
                    "heading": "循环神经网络(RNN/LSTM)",
                    "body": "RNN处理序列数据，通过隐状态传递历史信息。"
                            "标准RNN存在梯度消失问题，LSTM通过门控机制（遗忘门、输入门、输出门）解决长期依赖问题。"
                            "Transformer架构(Attention机制)正在逐步取代RNN在NLP领域的地位。",
                },
            ],
        },
    },
    {
        "stage": 4,
        "resource_type": "code_cases",
        "title": "PyTorch实战案例",
        "content": {
            "cases": [
                {
                    "title": "PyTorch实现MNIST手写数字识别",
                    "code": (
                        "import torch\n"
                        "import torch.nn as nn\n"
                        "import torch.optim as optim\n"
                        "from torchvision import datasets, transforms\n"
                        "from torch.utils.data import DataLoader\n"
                        "\n"
                        "# 数据加载\n"
                        "transform = transforms.Compose([\n"
                        "    transforms.ToTensor(),\n"
                        "    transforms.Normalize((0.1307,), (0.3081,))\n"
                        "])\n"
                        "train_data = datasets.MNIST('./data', train=True, download=True, transform=transform)\n"
                        "train_loader = DataLoader(train_data, batch_size=64, shuffle=True)\n"
                        "\n"
                        "# 定义CNN模型\n"
                        "class SimpleCNN(nn.Module):\n"
                        "    def __init__(self):\n"
                        "        super().__init__()\n"
                        "        self.conv1 = nn.Conv2d(1, 32, 3, padding=1)\n"
                        "        self.conv2 = nn.Conv2d(32, 64, 3, padding=1)\n"
                        "        self.pool = nn.MaxPool2d(2)\n"
                        "        self.fc = nn.Linear(64 * 7 * 7, 10)\n"
                        "\n"
                        "    def forward(self, x):\n"
                        "        x = self.pool(torch.relu(self.conv1(x)))\n"
                        "        x = self.pool(torch.relu(self.conv2(x)))\n"
                        "        x = x.view(-1, 64 * 7 * 7)\n"
                        "        return self.fc(x)\n"
                        "\n"
                        "model = SimpleCNN()\n"
                        "optimizer = optim.Adam(model.parameters(), lr=0.001)\n"
                        "criterion = nn.CrossEntropyLoss()\n"
                        "print(f'模型参数量: {sum(p.numel() for p in model.parameters()):,}')"
                    ),
                    "explanation": "使用PyTorch构建一个简单的CNN用于手写数字识别，展示深度学习的完整流程。",
                },
            ],
        },
    },
    {
        "stage": 4,
        "resource_type": "mindmap",
        "title": "深度学习知识图谱",
        "content": {
            "root": "深度学习",
            "children": [
                {
                    "name": "基础组件",
                    "children": [
                        {"name": "全连接层"},
                        {"name": "激活函数(ReLU/Sigmoid/Softmax)"},
                        {"name": "损失函数(CrossEntropy/MSE)"},
                        {"name": "优化器(SGD/Adam)"},
                    ],
                },
                {
                    "name": "经典架构",
                    "children": [
                        {"name": "CNN: 图像处理"},
                        {"name": "RNN/LSTM: 序列数据"},
                        {"name": "Transformer: 注意力机制"},
                        {"name": "GAN: 生成模型"},
                    ],
                },
                {
                    "name": "工程实践",
                    "children": [
                        {"name": "数据增强"},
                        {"name": "Batch Normalization"},
                        {"name": "Dropout正则化"},
                        {"name": "学习率调度"},
                    ],
                },
            ],
        },
    },

    # ── 阶段5: 综合项目实战 ──
    {
        "stage": 5,
        "resource_type": "course_document",
        "title": "从竞赛到部署：ML工程化指南",
        "content": {
            "sections": [
                {
                    "heading": "Kaggle竞赛实战技巧",
                    "body": "Kaggle是全球最大的数据科学竞赛平台。竞赛流程：(1)理解问题和数据 (2)EDA探索性分析 "
                            "(3)特征工程 (4)模型选择与调参 (5)集成学习(Blending/Stacking) (6)提交与迭代。"
                            "高分关键：特征工程 > 模型调参 > 集成方法。",
                },
                {
                    "heading": "模型部署",
                    "body": "将训练好的模型部署为API服务：(1)序列化模型(joblib/pickle/torch.save) "
                            "(2)用FastAPI/Flask创建REST接口 (3)Docker容器化 (4)负载均衡与监控。"
                            "ONNX格式可以实现跨框架的模型互操作。",
                },
                {
                    "heading": "MLOps基础",
                    "body": "MLOps将DevOps理念引入机器学习：(1)实验管理(MLflow) "
                            "(2)数据版本控制(DVC) (3)模型注册与监控 (4)自动化训练流水线(CI/CD)。"
                            "目标是实现模型的可重复、可审计和自动化迭代。",
                },
            ],
        },
    },
    {
        "stage": 5,
        "resource_type": "code_cases",
        "title": "模型部署实战",
        "content": {
            "cases": [
                {
                    "title": "FastAPI模型服务",
                    "code": (
                        "from fastapi import FastAPI\n"
                        "from pydantic import BaseModel\n"
                        "import joblib\n"
                        "import numpy as np\n"
                        "\n"
                        "app = FastAPI()\n"
                        "model = joblib.load('model.pkl')\n"
                        "\n"
                        "class PredictRequest(BaseModel):\n"
                        "    features: list[float]\n"
                        "\n"
                        "@app.post('/predict')\n"
                        "def predict(req: PredictRequest):\n"
                        "    X = np.array(req.features).reshape(1, -1)\n"
                        "    pred = model.predict(X)\n"
                        "    return {'prediction': pred.tolist()}\n"
                        "\n"
                        "# 启动: uvicorn main:app --host 0.0.0.0 --port 8000"
                    ),
                    "explanation": "使用FastAPI将训练好的sklearn模型部署为REST API服务。",
                },
            ],
        },
    },
]


def create_resources(session, path_id: str):
    """为学习路径创建各阶段资源。"""
    count = session.query(LearningResource).filter(
        LearningResource.path_id == path_id
    ).count()
    if count > 0:
        print(f"[INFO] 已存在 {count} 个资源，跳过创建。")
        return

    created = 0
    for res in RESOURCES:
        resource = LearningResource(
            id=uid(),
            path_id=path_id,
            stage=res["stage"],
            resource_type=res["resource_type"],
            title=res["title"],
            content=json.dumps(res["content"], ensure_ascii=False),
        )
        session.add(resource)
        created += 1

    session.flush()
    print(f"[OK] 创建 {created} 个学习资源")


# ---------------------------------------------------------------------------
# 5. 创建练习题
# ---------------------------------------------------------------------------

QUESTIONS_DATA = [
    # ── 阶段1: 数学基础与Python环境 ──
    {
        "stage": 1,
        "question_text": "以下哪个操作可以计算两个向量的内积（点积）？",
        "question_type": "choice",
        "options": ["np.dot(a, b)", "np.cross(a, b)", "np.outer(a, b)", "np.multiply(a, b)"],
        "correct_answer": "A",
        "explanation": "np.dot计算向量点积，结果是一个标量；np.cross计算叉积，np.outer计算外积，np.multiply计算逐元素乘法。",
        "knowledge_points": ["线性代数", "NumPy"],
        "difficulty": 1,
    },
    {
        "stage": 1,
        "question_text": "贝叶斯定理 P(A|B) = P(B|A) * P(A) / P(B) 中，P(A) 被称为什么？",
        "question_type": "choice",
        "options": ["似然(Likelihood)", "先验概率(Prior)", "后验概率(Posterior)", "证据(Evidence)"],
        "correct_answer": "B",
        "explanation": "P(A)是先验概率，表示在观测到B之前对A的概率估计；P(B|A)是似然；P(A|B)是后验概率；P(B)是证据或归一化常数。",
        "knowledge_points": ["概率论", "贝叶斯定理"],
        "difficulty": 2,
    },
    {
        "stage": 1,
        "question_text": "在Pandas中，df.describe() 方法默认会返回哪些统计量？",
        "question_type": "choice",
        "options": [
            "均值、中位数、标准差",
            "count、mean、std、min、25%、50%、75%、max",
            "均值、方差、偏度、峰度",
            "count、sum、mean、max",
        ],
        "correct_answer": "B",
        "explanation": "describe()对数值列返回count(非空计数)、mean(均值)、std(标准差)、min(最小值)、25%/50%/75%(四分位数)、max(最大值)。",
        "knowledge_points": ["Pandas", "描述性统计"],
        "difficulty": 1,
    },
    {
        "stage": 1,
        "question_text": "矩阵A的特征值分解 A = PΛP^(-1) 中，Λ矩阵的对角线元素是什么？",
        "question_type": "choice",
        "options": ["特征向量", "特征值", "奇异值", "行列式"],
        "correct_answer": "B",
        "explanation": "特征值分解中，Λ是对角矩阵，其对角线元素是矩阵A的特征值；P的列向量是对应的特征向量。",
        "knowledge_points": ["线性代数", "特征值分解"],
        "difficulty": 2,
    },
    {
        "stage": 1,
        "question_text": "以下哪种分布是连续型概率分布？",
        "question_type": "choice",
        "options": ["伯努利分布", "泊松分布", "正态分布", "二项分布"],
        "correct_answer": "C",
        "explanation": "正态分布(高斯分布)是连续型概率分布，定义在实数域上。伯努利分布、二项分布和泊松分布都是离散型概率分布。",
        "knowledge_points": ["概率分布", "统计学"],
        "difficulty": 1,
    },

    # ── 阶段2: 监督学习算法 ──
    {
        "stage": 2,
        "question_text": "线性回归模型使用Ridge正则化(L2)后，模型参数会出现什么变化？",
        "question_type": "choice",
        "options": [
            "部分参数变为0（稀疏化）",
            "参数值被压缩趋向0但一般不会恰好为0",
            "参数值不变",
            "参数值增大",
        ],
        "correct_answer": "B",
        "explanation": "L2正则化(Ridge)会将参数值压缩趋向0但通常不会恰好为0；L1正则化(Lasso)才会产生稀疏解，将部分参数压缩为0。",
        "knowledge_points": ["正则化", "线性回归"],
        "difficulty": 2,
    },
    {
        "stage": 2,
        "question_text": "逻辑回归中使用的Sigmoid函数 σ(z) = 1/(1+e^(-z))，其输出范围是？",
        "question_type": "choice",
        "options": ["(-∞, +∞)", "(0, 1)", "[-1, 1]", "(0, +∞)"],
        "correct_answer": "B",
        "explanation": "Sigmoid函数将任意实数映射到(0,1)区间，使其输出可以解释为概率。当z=0时，σ(z)=0.5。",
        "knowledge_points": ["逻辑回归", "Sigmoid函数"],
        "difficulty": 1,
    },
    {
        "stage": 2,
        "question_text": "随机森林相比单棵决策树的主要优势是什么？",
        "question_type": "choice",
        "options": [
            "训练速度更快",
            "模型更易于解释",
            "通过集成降低方差，减少过拟合风险",
            "不需要进行特征选择",
        ],
        "correct_answer": "C",
        "explanation": "随机森林通过Bagging和特征随机选择构建多棵不相关的树，然后取平均/投票，有效降低模型方差，减少过拟合。代价是训练更慢、可解释性降低。",
        "knowledge_points": ["随机森林", "集成学习", "偏差-方差权衡"],
        "difficulty": 2,
    },
    {
        "stage": 2,
        "question_text": "在SVM中，核函数的作用是什么？",
        "question_type": "choice",
        "options": [
            "降低数据维度",
            "将数据映射到高维空间以实现非线性分类",
            "加速模型训练",
            "自动选择最优特征",
        ],
        "correct_answer": "B",
        "explanation": "核函数技巧(Kernel Trick)通过隐式地将数据映射到高维特征空间，使原本线性不可分的数据变得线性可分，而无需显式计算高维坐标。",
        "knowledge_points": ["SVM", "核函数"],
        "difficulty": 3,
    },
    {
        "stage": 2,
        "question_text": "以下哪个指标最适合评估类别严重不平衡数据集的分类模型？",
        "question_type": "choice",
        "options": [
            "准确率(Accuracy)",
            "F1-Score",
            "均方误差(MSE)",
            "R2-Score",
        ],
        "correct_answer": "B",
        "explanation": "在类别不平衡数据中，准确率可能很高但模型无用（如99%负样本时全预测负类准确率就有99%）。F1-Score综合考虑精确率和召回率，更适合评估不平衡数据。MSE和R2用于回归任务。",
        "knowledge_points": ["模型评估", "不平衡数据", "F1-Score"],
        "difficulty": 2,
    },

    # ── 阶段3: 无监督学习与降维 ──
    {
        "stage": 3,
        "question_text": "K-Means算法中，如何确定最优的聚类数K？",
        "question_type": "choice",
        "options": [
            "直接使用样本数的平方根",
            "使用肘部法则(Elbow Method)或轮廓系数(Silhouette Score)",
            "K值总是等于特征数",
            "使用交叉验证自动确定",
        ],
        "correct_answer": "B",
        "explanation": "肘部法则通过绘制不同K值对应的SSE(簇内误差平方和)曲线，找到曲线'拐点'。轮廓系数衡量簇内紧密度和簇间分离度，值越大越好。这两种是确定K值最常用的方法。",
        "knowledge_points": ["K-Means", "聚类评估"],
        "difficulty": 2,
    },
    {
        "stage": 3,
        "question_text": "PCA降维时，选择保留多少个主成分的常用方法是什么？",
        "question_type": "choice",
        "options": [
            "总是保留一半的原始特征",
            "保留累计解释方差比达到阈值（如95%）的主成分数",
            "主成分数等于类别数",
            "随机选择一个数",
        ],
        "correct_answer": "B",
        "explanation": "PCA中，通过计算各主成分的解释方差比并累计，当累计方差达到预设阈值（通常90%-95%）时，保留这些主成分即可。这确保了降维后的数据仍能保留原始信息的大部分。",
        "knowledge_points": ["PCA", "降维", "解释方差"],
        "difficulty": 2,
    },
    {
        "stage": 3,
        "question_text": "DBSCAN与K-Means相比，最大的优势是什么？",
        "question_type": "choice",
        "options": [
            "DBSCAN运行速度更快",
            "DBSCAN能发现任意形状的簇，并且不需要预先指定簇数",
            "DBSCAN对所有数据类型都适用",
            "DBSCAN总是能得到更好的聚类结果",
        ],
        "correct_answer": "B",
        "explanation": "DBSCAN基于密度连接概念，能够发现非凸形状的簇（如环形、月牙形），并且不需要预设K值。它可以自动识别噪声点。K-Means只能发现球形簇，且必须预设K。",
        "knowledge_points": ["DBSCAN", "密度聚类"],
        "difficulty": 2,
    },
    {
        "stage": 3,
        "question_text": "PCA的核心数学操作是什么？",
        "question_type": "choice",
        "options": [
            "矩阵的LU分解",
            "协方差矩阵的特征值分解（或SVD）",
            "矩阵的QR分解",
            "矩阵求逆",
        ],
        "correct_answer": "B",
        "explanation": "PCA通过对数据的协方差矩阵进行特征值分解（或等价地对数据矩阵进行SVD），找到方差最大的投影方向。特征向量构成新的坐标轴（主成分），特征值表示该方向上的方差大小。",
        "knowledge_points": ["PCA", "特征值分解", "SVD"],
        "difficulty": 3,
    },
    {
        "stage": 3,
        "question_text": "t-SNE与PCA在降维上的主要区别是什么？",
        "question_type": "choice",
        "options": [
            "t-SNE是线性方法，PCA是非线性方法",
            "t-SNE主要保留数据的局部邻域结构，适合高维数据可视化",
            "t-SNE比PCA计算速度更快",
            "t-SNE可以用于降维后的模型训练",
        ],
        "correct_answer": "B",
        "explanation": "t-SNE是一种非线性降维方法，它通过概率分布来保持高维空间中数据点的局部邻域关系。与PCA不同，t-SNE主要保留局部结构而非全局方差，因此非常适合用于高维数据的2D/3D可视化。缺点是计算复杂度高，不适合大规模数据集。",
        "knowledge_points": ["t-SNE", "降维", "可视化"],
        "difficulty": 3,
    },

    # ── 阶段4: 深度学习入门 ──
    {
        "stage": 4,
        "question_text": "为什么神经网络需要使用非线性激活函数？",
        "question_type": "choice",
        "options": [
            "为了加快训练速度",
            "为了减少参数数量",
            "没有非线性激活函数，多层网络等价于单层线性变换，无法拟合复杂函数",
            "为了防止梯度爆炸",
        ],
        "correct_answer": "C",
        "explanation": "如果没有非线性激活函数，无论网络有多少层，输出都是输入的线性组合（矩阵乘法的结合律）。引入非线性激活函数使网络具有逼近任意连续函数的能力（万能逼近定理）。",
        "knowledge_points": ["神经网络", "激活函数", "万能逼近定理"],
        "difficulty": 2,
    },
    {
        "stage": 4,
        "question_text": "卷积神经网络(CNN)中，卷积层的核心优势是什么？",
        "question_type": "choice",
        "options": [
            "增加模型参数量以提高精度",
            "参数共享和局部连接，大幅减少参数量并捕获局部特征",
            "将2D图像转为1D向量",
            "自动选择最优学习率",
        ],
        "correct_answer": "B",
        "explanation": "CNN的核心优势在于：(1)参数共享——同一个卷积核在所有位置共享权重；(2)局部连接——每个输出只与输入的局部区域相连。这大幅减少了参数量，同时卷积核自然地学习局部空间特征。",
        "knowledge_points": ["CNN", "卷积层", "参数共享"],
        "difficulty": 2,
    },
    {
        "stage": 4,
        "question_text": "LSTM相比标准RNN解决了什么问题？",
        "question_type": "choice",
        "options": [
            "训练速度慢的问题",
            "参数过多的问题",
            "梯度消失/爆炸问题，能够学习长期依赖关系",
            "输入数据必须是固定长度的问题",
        ],
        "correct_answer": "C",
        "explanation": "标准RNN由于梯度在时间步上连续相乘，容易出现梯度消失或爆炸，导致无法学习长期依赖。LSTM通过门控机制（遗忘门、输入门、输出门）和记忆单元来选择性地保留和更新信息，有效解决了长期依赖问题。",
        "knowledge_points": ["LSTM", "梯度消失", "长期依赖"],
        "difficulty": 3,
    },
    {
        "stage": 4,
        "question_text": "Dropout在训练过程中是如何工作的？",
        "question_type": "choice",
        "options": [
            "每次训练时随机删除部分训练样本",
            "每次前向传播时随机将一部分神经元的输出置为0",
            "每次更新参数时随机跳过部分参数",
            "每轮训练结束后删除表现最差的神经元",
        ],
        "correct_answer": "B",
        "explanation": "Dropout在每次前向传播时，以概率p随机将一部分神经元的输出置为0（'关闭'这些神经元），迫使网络学习更鲁棒的特征表示。在推理时，所有神经元都参与计算，但输出需乘以(1-p)进行缩放。",
        "knowledge_points": ["Dropout", "正则化", "过拟合"],
        "difficulty": 2,
    },
    {
        "stage": 4,
        "question_text": "在PyTorch中，torch.no_grad()的作用是什么？",
        "question_type": "choice",
        "options": [
            "禁止模型保存参数",
            "在推理时禁用梯度计算，减少内存消耗并加速计算",
            "禁止使用GPU加速",
            "冻结所有层的参数不更新",
        ],
        "correct_answer": "B",
        "explanation": "torch.no_grad()是一个上下文管理器，在其作用域内禁用自动梯度计算。在推理/评估阶段使用它可以显著减少内存消耗并加速计算，因为不需要存储中间结果用于反向传播。",
        "knowledge_points": ["PyTorch", "梯度计算", "推理优化"],
        "difficulty": 2,
    },

    # ── 阶段5: 综合项目实战 ──
    {
        "stage": 5,
        "question_text": "Kaggle竞赛中，特征工程(Feature Engineering)通常比模型调参更重要，为什么？",
        "question_type": "choice",
        "options": [
            "特征工程不需要编程",
            "好的特征能够更直接地表达数据中的规律，给模型提供更有价值的信息",
            "调参没有效果",
            "特征工程总是能提高准确率",
        ],
        "correct_answer": "B",
        "explanation": "特征工程通过领域知识和数据分析构造更有信息量的特征，本质上是在告诉模型'关注什么'。再好的模型也无法从无信息的特征中学习。实践表明，优秀的特征工程往往比模型选择和调参带来更大的提升。",
        "knowledge_points": ["特征工程", "Kaggle", "模型选择"],
        "difficulty": 2,
    },
    {
        "stage": 5,
        "question_text": "使用FastAPI部署机器学习模型时，为什么要用Pydantic定义请求体？",
        "question_type": "choice",
        "options": [
            "Pydantic可以提高模型预测精度",
            "Pydantic自动验证输入数据的类型和格式，提供清晰的API文档",
            "Pydantic是FastAPI的唯一选择",
            "Pydantic可以加速模型推理",
        ],
        "correct_answer": "B",
        "explanation": "Pydantic用于定义数据模型，它会自动验证传入数据的类型和约束，不合法的输入会返回清晰的错误信息。同时它自动生成JSON Schema，配合FastAPI的Swagger UI自动产生交互式API文档，大大简化了接口的开发和调试。",
        "knowledge_points": ["FastAPI", "Pydantic", "模型部署"],
        "difficulty": 2,
    },
    {
        "stage": 5,
        "question_text": "Docker容器化部署机器学习模型的主要好处是什么？",
        "question_type": "choice",
        "options": [
            "Docker可以提高模型精度",
            "环境一致性——确保开发、测试和生产环境完全相同，避免'在我电脑上能跑'的问题",
            "Docker可以让模型训练更快",
            "Docker是部署模型的唯一方式",
        ],
        "correct_answer": "B",
        "explanation": "Docker将模型代码、依赖库、系统配置打包到一个标准化的容器中，确保在任何支持Docker的环境中行为一致。这消除了因Python版本、依赖版本、操作系统差异导致的环境问题，是MLOps的核心实践。",
        "knowledge_points": ["Docker", "模型部署", "MLOps"],
        "difficulty": 2,
    },
    {
        "stage": 5,
        "question_text": "MLflow的Experiment和Run分别是什么？",
        "question_type": "choice",
        "options": [
            "Experiment是单次训练，Run是项目总称",
            "Experiment是实验项目（如'房价预测'），Run是该项目下的一次具体训练运行",
            "两者是同一个概念的不同叫法",
            "Experiment用于模型部署，Run用于数据收集",
        ],
        "correct_answer": "B",
        "explanation": "在MLflow中，Experiment是一个逻辑分组（如'鸢尾花分类'），下面可以有多个Run。每次Run记录一次完整的训练过程，包括参数(metrics)、指标(params)、模型文件(artifacts)和代码版本等，方便对比不同实验结果。",
        "knowledge_points": ["MLflow", "实验管理", "MLOps"],
        "difficulty": 3,
    },
    {
        "stage": 5,
        "question_text": "Stacking集成方法的基本思路是什么？",
        "question_type": "choice",
        "options": [
            "将多个模型的预测结果简单取平均",
            "使用第一层模型的预测结果作为新特征，训练一个元学习器(Meta-Learner)做最终预测",
            "依次训练模型，每个模型修正前一个的错误",
            "随机选择一个模型的预测作为最终结果",
        ],
        "correct_answer": "B",
        "explanation": "Stacking（堆叠法）分为两层：第一层用多个不同的基模型（如XGBoost、LightGBM、神经网络）分别训练并产出预测；第二层将这些预测作为新特征输入到一个元学习器（通常用逻辑回归或简单模型）中做最终预测。这比简单平均更能充分利用各模型的优势。",
        "knowledge_points": ["Stacking", "集成学习", "模型融合"],
        "difficulty": 3,
    },
]


def create_questions(session, path_id: str):
    """创建练习题。如果已有题目则检查缺失题目并补齐。"""
    existing_questions = session.query(Question).filter(Question.path_id == path_id).all()
    existing_texts = {q.question_text for q in existing_questions}

    new_count = 0
    for q in QUESTIONS_DATA:
        if q["question_text"] in existing_texts:
            continue
        qid = uid()
        question = Question(
            id=qid,
            path_id=path_id,
            stage=q["stage"],
            question_text=q["question_text"],
            question_type=q["question_type"],
            options=q["options"],
            correct_answer=q["correct_answer"],
            explanation=q["explanation"],
            knowledge_points=q["knowledge_points"],
            difficulty=q["difficulty"],
        )
        session.add(question)
        new_count += 1

    session.flush()
    if new_count > 0:
        print(f"[OK] 新增 {new_count} 道练习题（总计 {len(QUESTIONS_DATA)} 道）")
    else:
        print(f"[INFO] 已存在 {len(QUESTIONS_DATA)} 道题目，跳过创建。")


# ---------------------------------------------------------------------------
# 6. 创建答题记录（25条，覆盖所有5个阶段）
# ---------------------------------------------------------------------------

def create_answer_records(session, user_id: str, path_id: str):
    """创建答题记录：展示学生已完成部分练习，有对有错。

    正确率分布：
      - 阶段1-2（基础）: 80%
      - 阶段3（中等）: 60%
      - 阶段4-5（进阶）: 40%
    """
    # 获取该路径下所有题目，按阶段和创建顺序排列
    all_questions = session.query(Question).filter(
        Question.path_id == path_id
    ).order_by(Question.stage, Question.created_at).all()

    # 按阶段分组
    stage_questions = {}
    for q in all_questions:
        stage_questions.setdefault(q.stage, []).append(q)

    # 已有的答题记录
    existing_records = session.query(AnswerRecord).filter(
        AnswerRecord.user_id == user_id
    ).all()
    answered_question_ids = {r.question_id for r in existing_records}

    # 正确率映射
    correct_rate = {1: 0.8, 2: 0.8, 3: 0.6, 4: 0.4, 5: 0.4}

    random.seed(42)
    base_time = datetime.now() - timedelta(days=14)

    created = 0
    record_idx = 0
    for stage in sorted(stage_questions.keys()):
        questions = stage_questions[stage]
        rate = correct_rate.get(stage, 0.5)

        for q in questions:
            # 每个阶段选前5道题答题（如果该阶段题目超过5道）
            # 实际上我们刚好每阶段5道
            if q.id in answered_question_ids:
                continue

            is_correct = random.random() < rate
            if is_correct:
                user_answer = q.correct_answer
            else:
                # 随机选一个错误答案
                wrong_options = [chr(65 + i) for i in range(len(q.options or [])) if chr(65 + i) != q.correct_answer]
                user_answer = random.choice(wrong_options) if wrong_options else "A"

            record = AnswerRecord(
                id=uid(),
                user_id=user_id,
                question_id=q.id,
                user_answer=user_answer,
                is_correct=is_correct,
                time_spent=random.randint(20, 120),
                attempt_count=1,
                created_at=base_time + timedelta(hours=record_idx * 2, minutes=random.randint(0, 59)),
            )
            session.add(record)
            created += 1
            record_idx += 1

    session.flush()
    if created > 0:
        print(f"[OK] 新增 {created} 条答题记录")
    else:
        print(f"[INFO] 答题记录已齐全，跳过。")


# ---------------------------------------------------------------------------
# 7. 创建对话记录
# ---------------------------------------------------------------------------

CONVERSATIONS_DATA = [
    {
        "session_id": "conv-ml-001",
        "user_content": "什么是线性回归？能给我简单解释一下吗？",
        "assistant_content": (
            "线性回归是机器学习中最基础的监督学习算法之一，用于建立自变量（特征）和因变量（目标值）之间的线性关系。\n\n"
            "**核心思想：**\n"
            "- 假设目标值 y 可以表示为特征的线性组合：y = w1*x1 + w2*x2 + ... + wn*xn + b\n"
            "- 通过最小化预测值与真实值之间的均方误差(MSE)来学习参数 w 和 b\n\n"
            "**关键概念：**\n"
            "1. **损失函数**：MSE = (1/n) * Σ(yi - ŷi)^2\n"
            "2. **求解方法**：正规方程（直接求解）或梯度下降（迭代优化）\n"
            "3. **正则化**：Ridge(L2)和Lasso(L1)防止过拟合\n\n"
            "**Python示例：**\n"
            "```python\nfrom sklearn.linear_model import LinearRegression\nmodel = LinearRegression()\nmodel.fit(X_train, y_train)\n```\n\n"
            "线性回归虽然简单，但它是理解更复杂模型的基础，建议先掌握好再学其他算法。"
        ),
        "metadata": {"topic": "线性回归", "stage": 2},
    },
    {
        "session_id": "conv-ml-002",
        "user_content": "帮我解释一下梯度下降，我一直搞不懂它的原理。",
        "assistant_content": (
            "梯度下降是机器学习中最核心的优化算法，理解它非常重要！\n\n"
            "**直观理解：**\n"
            "想象你蒙着眼睛站在一座山上，想要走到山谷最低点。你唯一能做的就是感受脚下坡度的方向，然后朝最陡的下坡方向走一步，不断重复。\n\n"
            "**数学表达：**\n"
            "θ_new = θ_old - α * ∇L(θ)\n"
            "- θ：模型参数\n"
            "- α：学习率（步长大小）\n"
            "- ∇L(θ)：损失函数在当前参数处的梯度（方向）\n\n"
            "**三种变体：**\n"
            "1. **批量梯度下降(BGD)**：用全部数据计算梯度，稳定但慢\n"
            "2. **随机梯度下降(SGD)**：用单个样本计算梯度，快但震荡\n"
            "3. **小批量梯度下降(Mini-batch)**：折中方案，实践中最常用\n\n"
            "**学习率的选择很关键：**\n"
            "- 太大：可能跳过最优点，导致不收敛\n"
            "- 太小：收敛速度很慢\n"
            "- 常用策略：学习率衰减，开始大后面小\n\n"
            "建议你可以用一个简单的二次函数 y=x^2 来手动实现梯度下降，这样能直观感受到它的工作过程。"
        ),
        "metadata": {"topic": "梯度下降", "stage": 2},
    },
    {
        "session_id": "conv-ml-003",
        "user_content": "SVM和逻辑回归有什么区别？在什么场景下该选哪个？",
        "assistant_content": (
            "这是一个很好的问题！两者都是经典的分类算法，但有很多本质区别：\n\n"
            "**核心区别：**\n\n"
            "| 特性 | 逻辑回归 | SVM |\n"
            "|------|---------|-----|\n"
            "| 优化目标 | 最大化似然函数 | 最大化分类间隔(margin) |\n"
            "| 决策边界 | 概率输出(0-1) | 硬分类(+1/-1) |\n"
            "| 核函数 | 一般不用 | 核心优势(处理非线性) |\n"
            "| 处理高维 | 好 | 非常好 |\n"
            "| 大数据集 | 更适合 | 训练较慢 |\n\n"
            "**选择建议：**\n"
            "- **选逻辑回归**：需要概率输出、特征维度高且样本量大、作为baseline快速验证\n"
            "- **选SVM**：样本量不太大(<10万)、特征维度高、数据线性不可分(用核函数)、需要强泛化能力\n\n"
            "**实际经验：**\n"
            "1. 先用逻辑回归做baseline\n"
            "2. 如果效果不够好，尝试SVM(带RBF核)\n"
            "3. 如果数据量很大(>10万)，SVM训练太慢，考虑逻辑回归或树模型\n\n"
            "从理论上看，SVM的最大间隔原则天然有正则化效果，泛化能力通常更强。但实践中，逻辑回归更简单、更快速、可解释性更好。"
        ),
        "metadata": {"topic": "SVM vs 逻辑回归", "stage": 2},
    },
    {
        "session_id": "conv-ml-004",
        "user_content": "我决策树总是过拟合怎么办？训练集准确率98%但测试集只有65%。",
        "assistant_content": (
            "训练集98%但测试集65%，这是典型的过拟合现象！以下是几个解决方案：\n\n"
            "**1. 限制树的复杂度（最直接）：**\n"
            "```python\nfrom sklearn.tree import DecisionTreeClassifier\n"
            "dt = DecisionTreeClassifier(\n"
            "    max_depth=5,          # 限制最大深度\n"
            "    min_samples_split=10, # 内部节点最少样本\n"
            "    min_samples_leaf=5,   # 叶节点最少样本\n"
            "    max_features='sqrt',  # 每次分裂只考虑部分特征\n"
            ")\n```\n\n"
            "**2. 使用集成方法（推荐）：**\n"
            "- **随机森林**：Bagging + 特征随机，有效降低方差\n"
            "- **GBDT/XGBoost**：Boosting方式，每棵树修正前一棵的错误\n"
            "```python\nfrom sklearn.ensemble import RandomForestClassifier\n"
            "rf = RandomForestClassifier(n_estimators=200, max_depth=8, random_state=42)\n```\n\n"
            "**3. 剪枝：**\n"
            "- 预剪枝：设置上面那些超参数\n"
            "- 后剪枝：先生成完整树，再用ccp_alpha进行代价复杂度剪枝\n"
            "```python\ndt = DecisionTreeClassifier(ccp_alpha=0.02)  # 增大此值，剪枝越狠\n```\n\n"
            "**4. 增加数据量：**\n"
            "如果可能的话，收集更多训练数据是最有效的方法之一。\n\n"
            "**建议优先级：** 先试限制max_depth → 再试随机森林 → 再试XGBoost。"
        ),
        "metadata": {"topic": "决策树过拟合", "stage": 2},
    },
    {
        "session_id": "conv-ml-005",
        "user_content": "帮我生成一个K-Means的代码示例，我想看看聚类效果怎么可视化。",
        "assistant_content": (
            "好的，这是一个完整的K-Means聚类可视化示例：\n\n"
            "```python\nimport numpy as np\nimport matplotlib.pyplot as plt\nfrom sklearn.cluster import KMeans\nfrom sklearn.datasets import make_blobs\n\n"
            "# 1. 生成模拟数据\nX, y_true = make_blobs(n_samples=300, centers=4, cluster_std=0.60, random_state=42)\n\n"
            "# 2. 训练K-Means模型\nkmeans = KMeans(n_clusters=4, random_state=42, n_init=10)\ny_pred = kmeans.fit_predict(X)\n\n"
            "# 3. 可视化结果\nfig, axes = plt.subplots(1, 2, figsize=(14, 5))\n\n"
            "# 原始数据\naxes[0].scatter(X[:, 0], X[:, 1], c=y_true, cmap='viridis', s=30)\naxes[0].set_title('真实标签')\n\n"
            "# 聚类结果\naxes[1].scatter(X[:, 0], X[:, 1], c=y_pred, cmap='viridis', s=30)\naxes[1].scatter(kmeans.cluster_centers_[:, 0], kmeans.cluster_centers_[:, 1], \n                c='red', marker='X', s=200, label='质心')\naxes[1].set_title('K-Means聚类结果')\naxes[1].legend()\n\nplt.tight_layout()\nplt.savefig('kmeans_result.png', dpi=150)\nplt.show()\n\n"
            "# 4. 肘部法则选择K值\nsse = []\nfor k in range(1, 11):\n    km = KMeans(n_clusters=k, random_state=42, n_init=10)\n    km.fit(X)\n    sse.append(km.inertia_)\n\nplt.figure(figsize=(8, 4))\nplt.plot(range(1, 11), sse, 'bo-')\nplt.xlabel('K值')\nplt.ylabel('SSE(簇内误差平方和)')\nplt.title('肘部法则')\nplt.savefig('elbow.png', dpi=150)\nplt.show()\n```\n\n"
            "这段代码包含两个可视化：(1)聚类结果对比 (2)肘部法则选K。你可以直接运行试试看效果！"
        ),
        "metadata": {"topic": "K-Means代码", "stage": 3},
    },
    {
        "session_id": "conv-ml-006",
        "user_content": "PCA降维后怎么恢复原始数据？信息损失有多大？",
        "assistant_content": (
            "PCA降维是有损压缩，但可以通过逆变换近似恢复原始数据。\n\n"
            "**恢复方法：**\n"
            "```python\nfrom sklearn.decomposition import PCA\nimport numpy as np\n\n"
            "# 原始数据 (100个样本, 50个特征)\nX = np.random.randn(100, 50)\n\n"
            "# PCA降到10维\npca = PCA(n_components=10)\nX_reduced = pca.fit_transform(X)   # 降维\nX_recovered = pca.inverse_transform(X_reduced)  # 恢复\n\n"
            "# 计算恢复误差\nreconstruction_error = np.mean((X - X_recovered) ** 2)\nprint(f'重建误差(MSE): {reconstruction_error:.4f}')\nprint(f'累计解释方差: {sum(pca.explained_variance_ratio_):.4f}')\n```\n\n"
            "**信息损失评估：**\n"
            "- 累计解释方差比 = 0.95 → 损失约5%的信息\n"
            "- 累计解释方差比 = 0.90 → 损失约10%的信息\n"
            "- 累计解释方差比 = 0.80 → 损失约20%的信息\n\n"
            "**关键点：**\n"
            "1. `pca.inverse_transform()` 将低维数据映射回原始维度\n"
            "2. 恢复后的数据是原始数据在保留主成分方向上的投影，丢失了被丢弃方向的信息\n"
            "3. 选择保留多少维度时，看累计解释方差比——通常保留90-95%即可\n"
            "4. 降维后数据可用于可视化、去噪、加速模型训练"
        ),
        "metadata": {"topic": "PCA恢复与信息损失", "stage": 3},
    },
    {
        "session_id": "conv-ml-007",
        "user_content": "为什么ReLU比Sigmoid好？我看很多网络都用ReLU。",
        "assistant_content": (
            "ReLU相比Sigmoid的优势主要体现在以下几个方面：\n\n"
            "**1. 缓解梯度消失问题：**\n"
            "- Sigmoid的导数最大只有0.25，多层相乘后梯度趋近于0\n"
            "- ReLU在正区间导数恒为1，梯度不会衰减\n\n"
            "**2. 计算效率高：**\n"
            "- Sigmoid：需要计算指数函数 e^(-z)，很慢\n"
            "- ReLU：只需判断是否大于0，极快\n"
            "```python\n# ReLU实现极其简单\ndef relu(x):\n    return np.maximum(0, x)\n```\n\n"
            "**3. 稀疏激活：**\n"
            "- ReLU对负输入输出0，使网络具有稀疏性\n"
            "- 稀疏激活更接近生物神经元的工作方式\n\n"
            "**4. 但ReLU也有缺点：**\n"
            "- **Dead ReLU**：如果某个神经元的输入一直为负，它就'死掉'了，永远输出0\n"
            "- 解决方案：Leaky ReLU、ELU、GELU等变体\n\n"
            "**选择建议：**\n"
            "- 默认使用 ReLU\n"
            "- 如果遇到Dead ReLU问题，尝试 Leaky ReLU\n"
            "- 在Transformer/BERT中常用 GELU\n"
            "- 输出层根据任务选择：分类用Sigmoid/Softmax，回归不用激活"
        ),
        "metadata": {"topic": "ReLU vs Sigmoid", "stage": 4},
    },
    {
        "session_id": "conv-ml-008",
        "user_content": "我想用PyTorch训练一个CNN做手写数字识别，能帮我写完整代码吗？",
        "assistant_content": (
            "好的，这是一个完整的MNIST手写数字识别项目代码：\n\n"
            "```python\nimport torch\nimport torch.nn as nn\nimport torch.optim as optim\nfrom torchvision import datasets, transforms\nfrom torch.utils.data import DataLoader\n\n"
            "# 数据预处理\ntransform = transforms.Compose([\n    transforms.ToTensor(),\n    transforms.Normalize((0.1307,), (0.3081,))\n])\n\n"
            "# 加载数据\ntrain_dataset = datasets.MNIST('./data', train=True, download=True, transform=transform)\ntest_dataset = datasets.MNIST('./data', train=False, transform=transform)\n"
            "train_loader = DataLoader(train_dataset, batch_size=64, shuffle=True)\ntest_loader = DataLoader(test_dataset, batch_size=1000)\n\n"
            "# 定义CNN模型\nclass CNN(nn.Module):\n    def __init__(self):\n        super().__init__()\n        self.features = nn.Sequential(\n            nn.Conv2d(1, 32, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),\n            nn.Conv2d(32, 64, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),\n        )\n        self.classifier = nn.Sequential(\n            nn.Linear(64 * 7 * 7, 128), nn.ReLU(), nn.Dropout(0.5),\n            nn.Linear(128, 10)\n        )\n\n    def forward(self, x):\n        x = self.features(x)\n        x = x.view(x.size(0), -1)\n        return self.classifier(x)\n\n"
            "# 训练\nmodel = CNN()\noptimizer = optim.Adam(model.parameters(), lr=0.001)\ncriterion = nn.CrossEntropyLoss()\n\n"
            "for epoch in range(5):\n    model.train()\n    for batch_x, batch_y in train_loader:\n        optimizer.zero_grad()\n        output = model(batch_x)\n        loss = criterion(output, batch_y)\n        loss.backward()\n        optimizer.step()\n\n    # 评估\n    model.eval()\n    correct, total = 0, 0\n    with torch.no_grad():\n        for batch_x, batch_y in test_loader:\n            pred = model(batch_x).argmax(dim=1)\n            correct += (pred == batch_y).sum().item()\n            total += len(batch_y)\n    print(f'Epoch {epoch+1}: 准确率 = {correct/total:.4f}')\n```\n\n"
            "这个模型通常在5个epoch内就能达到99%以上的测试准确率。你可以试着修改网络结构、添加BatchNorm等看效果变化。"
        ),
        "metadata": {"topic": "PyTorch CNN代码", "stage": 4},
    },
    {
        "session_id": "conv-ml-009",
        "user_content": "Kaggle比赛我应该从哪里开始？有什么备赛策略吗？",
        "assistant_content": (
            "Kaggle竞赛是提升实战能力的最佳平台，以下是系统的备赛策略：\n\n"
            "**入门路线：**\n"
            "1. 先做 Titanic（入门赛）和 House Prices（回归赛）\n"
            "2. 参加 Playground 竞赛（每月更新，难度较低）\n"
            "3. 再挑战 Featured 竞赛（奖金赛，难度高）\n\n"
            "**竞赛流程：**\n\n"
            "**Step 1 - 数据探索(EDA)**\n"
            "- 用 pandas-profiling 自动生成数据报告\n"
            "- 分析特征分布、缺失值、异常值\n"
            "- 可视化特征与目标变量的关系\n\n"
            "**Step 2 - 特征工程**\n"
            "- 缺失值填充（中位数/众数/模型预测）\n"
            "- 类别编码（One-Hot/Target Encoding）\n"
            "- 特征交互（交叉特征、多项式特征）\n"
            "- 时间特征提取（如果有的话）\n\n"
            "**Step 3 - 模型选择与调参**\n"
            "- LightGBM/XGBoost 是Tabular数据的首选\n"
            "- 用 Optuna 做贝叶斯超参搜索\n"
            "- 5折交叉验证评估\n\n"
            "**Step 4 - 模型融合**\n"
            "- Blending: 多模型预测结果加权平均\n"
            "- Stacking: 用元学习器组合多个模型\n\n"
            "**重要习惯：**\n"
            "- 每天看 Discussion 区的高分解题思路\n"
            "- 比赛结束后看 Winners' Interview\n"
            "- 养成写实验日志的习惯"
        ),
        "metadata": {"topic": "Kaggle备赛策略", "stage": 5},
    },
    {
        "session_id": "conv-ml-010",
        "user_content": "怎么把训练好的模型部署成API服务？我想做个简单的预测接口。",
        "assistant_content": (
            "模型部署是ML工程师的核心技能，以下是完整的部署流程：\n\n"
            "**Step 1 - 保存模型：**\n"
            "```python\nimport joblib\n\n"
            "# sklearn模型\njoblib.dump(model, 'model.pkl')\n\n"
            "# PyTorch模型\ntorch.save(model.state_dict(), 'model.pth')\n```\n\n"
            "**Step 2 - 用FastAPI创建服务：**\n"
            "```python\nfrom fastapi import FastAPI\nfrom pydantic import BaseModel\nimport joblib\nimport numpy as np\n\napp = FastAPI(title='ML预测服务')\nmodel = joblib.load('model.pkl')\n\n"
            "class PredictRequest(BaseModel):\n    features: list[float]\n    class Config:\n        json_schema_extra = {\n            'example': {'features': [1.0, 2.0, 3.0, 4.0]}\n        }\n\n"
            "class PredictResponse(BaseModel):\n    prediction: int\n    probability: float\n\n"
            "@app.post('/predict', response_model=PredictResponse)\ndef predict(req: PredictRequest):\n    X = np.array(req.features).reshape(1, -1)\n    pred = model.predict(X)[0]\n    prob = model.predict_proba(X).max()\n    return PredictResponse(prediction=int(pred), probability=float(prob))\n\n"
            "@app.get('/health')\ndef health():\n    return {'status': 'ok', 'model': 'loaded'}\n```\n\n"
            "**Step 3 - Docker容器化：**\n"
            "```dockerfile\nFROM python:3.11-slim\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install -r requirements.txt\nCOPY . .\nCMD [\"uvicorn\", \"main:app\", \"--host\", \"0.0.0.0\", \"--port\", \"8000\"]\n```\n\n"
            "**Step 4 - 启动和测试：**\n"
            "```bash\n# 本地启动\nuvicorn main:app --reload\n\n# 测试\ncurl -X POST http://localhost:8000/predict \\\n  -H 'Content-Type: application/json' \\\n  -d '{\"features\": [1.0, 2.0, 3.0, 4.0]}'\n```\n\n"
            "启动后访问 http://localhost:8000/docs 可以看到自动生成的交互式API文档（Swagger UI），非常方便调试。"
        ),
        "metadata": {"topic": "模型部署", "stage": 5},
    },
]


def create_conversations(session, user_id: str):
    """创建对话记录（10条）。幂等：按 session_id 去重。"""
    # 检查已有对话
    existing_sessions = set()
    existing_convs = session.query(Conversation).filter(
        Conversation.user_id == user_id
    ).all()
    for conv in existing_convs:
        if conv.session_id:
            existing_sessions.add(conv.session_id)

    created = 0
    base_time = datetime.now() - timedelta(days=10)

    for i, conv_data in enumerate(CONVERSATIONS_DATA):
        sid = conv_data["session_id"]
        if sid in existing_sessions:
            continue

        # 用户消息
        session.add(Conversation(
            id=uid(),
            user_id=user_id,
            session_id=sid,
            role="user",
            content=conv_data["user_content"],
            conversation_metadata=conv_data.get("metadata"),
            created_at=base_time + timedelta(days=i, hours=10),
        ))

        # AI回复
        session.add(Conversation(
            id=uid(),
            user_id=user_id,
            session_id=sid,
            role="assistant",
            content=conv_data["assistant_content"],
            conversation_metadata=conv_data.get("metadata"),
            created_at=base_time + timedelta(days=i, hours=10, seconds=30),
        ))
        created += 1

    session.flush()
    if created > 0:
        print(f"[OK] 创建 {created} 组对话记录（{created * 2} 条消息）")
    else:
        print(f"[INFO] 对话记录已齐全，跳过。")


# ---------------------------------------------------------------------------
# 8. 更新学生画像维度分数
# ---------------------------------------------------------------------------

def update_dimensions(session, user_id: str):
    """确保 demo_ml 的6维度分数为合理值（幂等：直接覆盖）。"""
    profile = session.query(StudentProfile).filter(
        StudentProfile.user_id == user_id
    ).first()
    if not profile:
        print("[WARN] 未找到学生画像，跳过维度更新。")
        return

    target_dims = [
        {"name": "知识掌握", "value": 65},
        {"name": "学习态度", "value": 85},
        {"name": "实践能力", "value": 55},
        {"name": "理解深度", "value": 60},
        {"name": "学习效率", "value": 70},
        {"name": "进步速度", "value": 75},
    ]

    if profile.profile_data is None:
        profile.profile_data = {}

    profile.profile_data["dimensions"] = target_dims
    session.flush()
    print(f"[OK] 更新学生画像维度: 知识掌握=65, 学习态度=85, 实践能力=55, 理解深度=60, 学习效率=70, 进步速度=75")


# ---------------------------------------------------------------------------
# 主流程
# ---------------------------------------------------------------------------

def main():
    print("=" * 60)
    print("  机器学习课程演示数据初始化")
    print("=" * 60)

    # 确保表已创建
    Base.metadata.create_all(bind=engine)

    session = SessionLocal()
    try:
        # 1. 创建用户
        user_id = create_user(session)

        # 2. 创建画像
        create_profile(session, user_id)

        # 3. 创建学习路径（current_stage=2）
        path_id = create_learning_path(session, user_id)

        # 4. 创建学习资源
        create_resources(session, path_id)

        # 5. 创建练习题（25道，覆盖5个阶段）
        create_questions(session, path_id)

        # 6. 创建答题记录（25条）
        create_answer_records(session, user_id, path_id)

        # 7. 创建对话记录（10组）
        create_conversations(session, user_id)

        # 8. 更新学生画像维度
        update_dimensions(session, user_id)

        session.commit()
        print()
        print("=" * 60)
        print("  初始化完成！")
        print(f"  用户名: demo_ml  密码: 123456")
        print(f"  学习路径: 机器学习从入门到精通（5个阶段, current_stage=2）")
        print(f"  学习资源: {len(RESOURCES)} 个")
        print(f"  练习题: {len(QUESTIONS_DATA)} 道")
        print(f"  对话记录: {len(CONVERSATIONS_DATA)} 组")
        print("=" * 60)

    except Exception as e:
        session.rollback()
        print(f"\n[ERROR] 初始化失败: {e}")
        raise
    finally:
        session.close()


if __name__ == "__main__":
    main()
