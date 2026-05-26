# ReqPilot

AI 驱动的软件需求到可验证原型生成平台。当前仓库已落地 P0 前端，原始产品蓝图见 [ReqPilot-Design-Document.md](./ReqPilot-Design-Document.md)，前端结构与接口边界见 [docs/frontend-architecture.md](./docs/frontend-architecture.md)。

## Frontend Included

- 黑白简约、圆角玻璃层和轻量动效的公开首页与工作空间布局。
- 登录/注册、项目列表、新建项目、概览、需求版本与范围确认。
- 首页上滑玻璃登录/注册模态框；开始设计必须先认证。
- 左下账户玻璃浮层：个人资料、全局 Agent 模型服务/API Key 配置与模型用量图表。
- 生成运行步骤页，支持 API 模式 SSE 事件更新和失败重试入口。
- 设计工作台：`SolutionBlueprint`、用户故事、Mermaid ER、生成 OpenAPI、React Flow 页面图、安全 `UISpec` 原型、Monaco 代码预览和追踪矩阵。
- 反馈迭代和 Markdown / Next.js ZIP 导出中心。
- 类型化 `/api/v1` 客户端，以及后端未启动时可完成演示流程的浏览器 Mock adapter。

## Start

Prerequisites: Node.js 22+ and Corepack.

```bash
corepack pnpm install
corepack pnpm dev:web
```

打开 `http://localhost:3000`。默认使用 Mock 项目数据和演示认证；首页登录模态框可使用 `student@reqpilot.dev / demo1234`。

## Database And Authentication API

完整平台数据库脚本位于 [infra/database/init/001_reqpilot_schema.sql](./infra/database/init/001_reqpilot_schema.sql)，认证服务位于 [apps/api](./apps/api)。本地启动 PostgreSQL 和 Redis：

```bash
docker compose -f infra/docker-compose.yml up -d postgres redis
```

使用本机 Conda 创建专用环境并启动认证 API：

```cmd
D:\Miniconda3\Scripts\conda.exe create -y --prefix D:\Miniconda3\envs\reqpilot-api python=3.12 pip
D:\Miniconda3\envs\reqpilot-api\python.exe -m pip install -e "E:\2026jhp\reqpilot\apps\api[test]"
D:\Miniconda3\envs\reqpilot-api\python.exe -m uvicorn app.main:app --app-dir apps\api --reload --port 8000
conda activate reqpilot-api
python -m uvicorn app.main:app --app-dir apps\api --reload --port 8000
```

真实认证已实现 `register`、`login`、`refresh`、`logout` 和 `me` 接口。密码使用 Argon2 哈希，服务端通过 HttpOnly Cookie 管理短期 JWT 和可轮换 refresh session；注册会创建个人工作空间。
真实项目接口已实现数据库读取的空项目状态、完整项目简报创建与初始需求版本保存。API Key 使用服务端加密存储，仅向前端返回掩码。

若数据库已经运行过旧版初始化脚本，请在保留账户数据的前提下执行一次升级：

```cmd
docker compose -f infra\docker-compose.yml exec -T postgres psql -U reqpilot -d reqpilot -f /docker-entrypoint-initdb.d/002_account_models_and_project_briefs.sql
```

## Connect Frontend

复制环境变量并切换数据模式：

```dotenv
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1
NEXT_PUBLIC_AUTH_MODE=api
NEXT_PUBLIC_DATA_MODE=mock
```

当前启用真实认证后，账户设置、项目列表/创建与需求版本会从 PostgreSQL 读取；新注册用户会看到“还没有项目，先创建一个吧”。尚未落地的生成/产物后端仍由 Mock adapter 支持界面演示。后续生成接口实现完成后，将 `NEXT_PUBLIC_DATA_MODE` 切换为 `api`。工作台中展示的 OpenAPI 是用户目标业务的生成产物，不是 ReqPilot 平台自身接口。

## Verification

```bash
corepack pnpm --filter @reqpilot/web typecheck
corepack pnpm --filter @reqpilot/web lint
corepack pnpm --filter @reqpilot/web test
corepack pnpm --filter @reqpilot/web build
D:\Miniconda3\envs\reqpilot-api\python.exe -m pytest apps\api\tests
```
