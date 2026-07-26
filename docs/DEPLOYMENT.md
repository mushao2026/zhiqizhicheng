# JobGraph 部署说明 — 多源异构数据驱动岗位和能力图谱构建与动态演化分析平台

## 1. 环境要求

### 1.1 基础环境

| 依赖 | 最低版本 | 说明 |
|------|---------|------|
| Python | 3.11+ | 后端运行时 |
| Node.js | 18+ | 前端构建与开发 |
| npm | 9+ | 前端包管理器 |
| pip | 23+ | Python 包管理器 |

### 1.2 系统依赖

- 操作系统：Windows / macOS / Linux 均可
- 内存：建议 8GB 以上（图谱数据处理需要较大内存）
- 磁盘：预留 2GB 空间（含依赖、数据库和图谱数据）

### 1.3 外部服务账号

部署前需准备以下外部服务凭证（根据实际使用功能选择）：

| 服务 | 用途 | 获取方式 |
|------|------|---------|
| DeepSeek API | 主 LLM 通道 | [platform.deepseek.com](https://platform.deepseek.com) |
| 讯飞星火 API | 备用 LLM 通道 | [xinghuo.xfyun.cn](https://xinghuo.xfyun.cn) |
| Neo4j | 图数据库（图谱存储） | [neo4j.com](https://neo4j.com) |
| SMTP 邮件服务 | 分析报告邮件推送 | 任一邮件服务商 |

---

## 2. 后端部署

### 2.1 安装 Python 依赖

```bash
# 进入项目根目录
cd JobGraph

# 创建虚拟环境（推荐）
python -m venv venv

# 激活虚拟环境
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# 安装依赖
pip install -r requirements.txt
```

### 2.2 配置环境变量

在项目根目录创建 `.env` 文件，填入以下配置：

```env
# ===== DeepSeek API =====
DEEPSEEK_API_KEY=sk-xxxxxxxxxxxxxxxx
DEEPSEEK_BASE_URL=https://api.deepseek.com/v1
DEEPSEEK_MODEL=deepseek-chat

# ===== 讯飞星火 API =====
XFYUN_API_PASSWORD=xxxxxxxxxxxxxxxx
XFYUN_BASE_URL=https://spark-api-open.xf-yun.com/v1
XFYUN_MODEL=generalv3

# ===== 数据库 =====
DATABASE_URL=sqlite:///./jobgraph.db

# ===== Neo4j 图数据库（可选） =====
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=your-neo4j-password

# ===== JWT 认证 =====
SECRET_KEY=your-secret-key-change-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# ===== SMTP 邮件（可选） =====
SMTP_HOST=smtp.example.com
SMTP_USER=noreply@example.com
SMTP_PASSWORD=your-smtp-password

# ===== CORS =====
CORS_ORIGINS=http://localhost:5173,http://localhost:5175

# ===== 运行环境 =====
ENVIRONMENT=development
DEBUG=true
```

> **注意**：`SECRET_KEY` 在生产环境中务必使用高强度随机字符串，切勿使用默认值。

### 2.3 启动后端服务

```bash
# 开发模式（自动重载）
python -m uvicorn app.main:app --host 0.0.0.0 --port 8889 --reload

# 生产模式
python -m uvicorn app.main:app --host 0.0.0.0 --port 8889 --workers 4
```

启动后访问以下地址验证：

- API 根路径：`http://localhost:8889/`
- 健康检查：`http://localhost:8889/health`
- Swagger 文档：`http://localhost:8889/docs`
- ReDoc 文档：`http://localhost:8889/redoc`

---

## 3. 前端部署

### 3.1 安装前端依赖

```bash
# 进入项目根目录（前端代码与后端在同一仓库）
cd JobGraph

# 安装依赖
npm install
```

### 3.2 开发模式

```bash
npm run dev
```

默认启动在 `http://localhost:5175`（端口由 Vite 配置决定）。

### 3.3 生产构建

```bash
# TypeScript 类型检查 + Vite 构建
npm run build

# 预览构建产物
npm run preview
```

构建产物输出到 `dist/` 目录，可直接部署到 Nginx 或其他静态文件服务器。

### 3.4 API 地址配置

前端 API 基础地址在 `config/api.ts` 中配置：

```typescript
export const API_BASE_URL = 'http://localhost:8889';
```

生产部署时需将此地址修改为实际后端服务地址。

---

## 4. Docker 部署

### 4.1 后端 Dockerfile

```dockerfile
# Dockerfile.backend
FROM python:3.11-slim

WORKDIR /app

# 安装系统依赖
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# 安装 Python 依赖
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 复制应用代码
COPY app/ ./app/
COPY scripts/ ./scripts/
COPY .env .env

# 暴露端口
EXPOSE 8889

# 启动命令
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8889"]
```

### 4.2 前端 Dockerfile（Nginx）

```dockerfile
# Dockerfile.frontend
FROM node:18-alpine AS builder

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine

# 复制构建产物
COPY --from=builder /app/dist /usr/share/nginx/html

# Nginx 配置
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### 4.3 Nginx 配置

```nginx
# nginx.conf
server {
    listen 80;
    server_name localhost;

    # 前端静态资源
    location / {
        root /usr/share/nginx/html;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # API 反向代理
    location /api/ {
        proxy_pass http://backend:8889;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

        # SSE 流式响应支持
        proxy_buffering off;
        proxy_cache off;
        proxy_set_header Connection '';
        proxy_http_version 1.1;
        chunked_transfer_encoding off;
    }

    # 健康检查
    location /health {
        proxy_pass http://backend:8889/health;
    }
}
```

### 4.4 Docker Compose

```yaml
# docker-compose.yml
version: "3.8"

services:
  backend:
    build:
      context: .
      dockerfile: Dockerfile
    ports:
      - "8889:8889"
    env_file:
      - .env
    volumes:
      - db-data:/app
    depends_on:
      - neo4j
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8889/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    ports:
      - "80:80"
    depends_on:
      - backend
    restart: unless-stopped

  neo4j:
    image: neo4j:5.0
    ports:
      - "7474:7474"
      - "7687:7687"
    environment:
      - NEO4J_AUTH=neo4j/your-neo4j-password
    volumes:
      - neo4j-data:/data
    restart: unless-stopped

volumes:
  db-data:
  neo4j-data:
```

### 4.5 启动命令

```bash
# 构建并启动所有服务
docker compose up -d --build

# 查看运行状态
docker compose ps

# 查看日志
docker compose logs -f backend

# 停止服务
docker compose down
```

---

## 5. 环境变量说明

以下是 `.env` 文件中所有环境变量的完整说明：

### 5.1 DeepSeek API

| 变量名 | 必填 | 默认值 | 说明 |
|--------|------|--------|------|
| `DEEPSEEK_API_KEY` | 是 | - | DeepSeek API 密钥 |
| `DEEPSEEK_BASE_URL` | 否 | `https://api.deepseek.com/v1` | DeepSeek API 基础地址 |
| `DEEPSEEK_MODEL` | 否 | `deepseek-chat` | DeepSeek 模型名称 |

### 5.2 讯飞星火 API

| 变量名 | 必填 | 默认值 | 说明 |
|--------|------|--------|------|
| `XFYUN_API_PASSWORD` | 是 | - | 讯飞星火 API 口令 |
| `XFYUN_BASE_URL` | 否 | `https://spark-api-open.xf-yun.com/v1` | 讯飞星火 API 地址 |
| `XFYUN_MODEL` | 否 | `generalv3` | 讯飞星火模型版本 |

### 5.3 数据库

| 变量名 | 必填 | 默认值 | 说明 |
|--------|------|--------|------|
| `DATABASE_URL` | 否 | `sqlite:///./jobgraph.db` | 关系数据库连接字符串 |

### 5.4 Neo4j 图数据库

| 变量名 | 必填 | 默认值 | 说明 |
|--------|------|--------|------|
| `NEO4J_URI` | 否 | `bolt://localhost:7687` | Neo4j 连接地址 |
| `NEO4J_USER` | 否 | `neo4j` | Neo4j 用户名 |
| `NEO4J_PASSWORD` | 否 | - | Neo4j 密码 |

### 5.5 JWT 认证

| 变量名 | 必填 | 默认值 | 说明 |
|--------|------|--------|------|
| `SECRET_KEY` | 是 | - | JWT 签名密钥（生产环境必须更换） |
| `ALGORITHM` | 否 | `HS256` | JWT 签名算法 |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | 否 | `30` | JWT 令牌过期时间（分钟） |

### 5.6 SMTP 邮件

| 变量名 | 必填 | 默认值 | 说明 |
|--------|------|--------|------|
| `SMTP_HOST` | 否 | `""` | SMTP 服务器地址 |
| `SMTP_USER` | 否 | `""` | SMTP 用户名 |
| `SMTP_PASSWORD` | 否 | `""` | SMTP 密码 |

### 5.7 其他

| 变量名 | 必填 | 默认值 | 说明 |
|--------|------|--------|------|
| `REDIS_URL` | 否 | `redis://localhost:6379/0` | Redis 连接地址（可选缓存） |
| `CORS_ORIGINS` | 否 | 多个 localhost | CORS 允许来源（逗号分隔） |
| `ENVIRONMENT` | 否 | `development` | 运行环境标识 |
| `DEBUG` | 否 | `true` | 是否开启调试模式 |

---

## 6. 常见问题

### 6.1 后端启动失败

**问题**：`ModuleNotFoundError: No module named 'app'`

**解决**：确保在项目根目录执行启动命令，且已激活虚拟环境。

### 6.2 SSE 流式响应中断

**问题**：Nginx 代理下 SSE 响应被缓冲，前端无法实时接收。

**解决**：在 Nginx 配置的 `location /api/` 块中添加：

```nginx
proxy_buffering off;
proxy_cache off;
proxy_set_header Connection '';
proxy_http_version 1.1;
```

### 6.3 LLM 调用超时

**问题**：DeepSeek API 超时后未自动降级到讯飞。

**解决**：确认 `.env` 中同时配置了 `DEEPSEEK_API_KEY` 和 `XFYUN_API_PASSWORD`。`LLMClient` 会在 DeepSeek 异常时自动尝试讯飞通道。

### 6.4 数据库初始化

SQLite 数据库会在首次启动时自动创建（`app.main` 中调用 `Base.metadata.create_all()`），无需手动执行迁移。数据库文件默认位于项目根目录的 `jobgraph.db`。

### 6.5 Neo4j 连接失败

**问题**：`ServiceUnavailable: Unable to connect to localhost:7687`

**解决**：确保 Neo4j 服务已启动。如不使用 Neo4j，系统会自动降级使用 SQLite 存储图谱数据（功能不受影响，但图查询性能略低）。
