# ReqPilot - AI 驱动的软件需求到原型生成平台

> 完整项目设计文档 / 毕业项目与求职作品集实施蓝图  
> 文档版本：V1.0  
> 编制日期：2026-05-23  
> 适合方向：全栈开发、前端开发、产品工程、AI 应用工程

---

## 1. 项目概述

### 1.1 项目名称

**ReqPilot（需求驾驶舱）**：AI 驱动的软件需求分析、系统设计与交互原型生成平台。

### 1.2 一句话定位

用户输入自然语言业务想法，平台通过可校验、可追溯的生成流水线，输出用户故事、业务流程、领域实体、数据库设计、OpenAPI 接口定义、可交互页面原型与可导出的前端代码骨架，并支持人工确认和反馈迭代。

### 1.3 为什么值得做

很多 AI 项目只展示“聊天后生成文字或代码”，难以说明工程能力。ReqPilot 的价值在于把一个模糊想法转成可以继续开发的系统资产，并解决生成类产品最关键的三个问题：

1. **一致性**：页面、接口、数据表和用户故事不能互相矛盾。
2. **可控制性**：用户必须能确认、修改、回滚生成结果，而不是接受一次性输出。
3. **可交付性**：最终产物应能导出、阅读、演示，并能作为真实开发项目起点。

### 1.4 项目目标

| 目标 | 可验证成果 |
| --- | --- |
| 把自然语言需求结构化 | 生成角色、术语、业务流程、业务规则、页面、实体、API 操作清单 |
| 展示需求工程能力 | 生成用户故事、验收标准、需求澄清问题和范围边界 |
| 展示全栈设计能力 | 生成 ER 图、DDL 草稿、OpenAPI 文档、页面信息架构 |
| 展示 AI 工程能力 | 结构化输出校验、Agent 流水线、人工审批点、重试/修复、评测集 |
| 展示前端能力 | 图形化流程/ER/页面关系、可交互低代码式原型、代码预览与导出 |
| 展示工程质量 | 权限、版本、异步任务、日志、测试、部署和安全约束 |

### 1.5 非目标

本项目不是一个可自动上线生产业务系统的“无代码平台”。以下内容不作为首版承诺：

- 不直接运行用户或模型生成的任意后端代码。
- 不自动执行生成的数据库 DDL 到真实业务数据库。
- 不承诺生成后的前端项目无需开发人员修改即可正式上线。
- 不在 MVP 中完成多人实时协同编辑、复杂计费或插件市场。

---

## 2. 产品范围与版本规划

### 2.1 版本层级

| 版本 | 目的 | 必须完成的能力 | 面试展示价值 |
| --- | --- | --- | --- |
| MVP（P0） | 完成闭环、可演示 | 项目创建、需求输入、范围确认、结构化蓝图、用户故事、ER 图、OpenAPI、原型预览、一次反馈迭代、基础版本对比、Markdown/代码骨架导出、生成记录 | 证明项目不是 Prompt 页面 |
| Enhanced（P1） | 像真实工具 | 更细粒度影响分析、审批关卡配置、局部重生成、模板、运行失败恢复、AI 用量统计 | 证明产品和工程成熟度 |
| Portfolio（P2） | 强化求职亮点 | 需求评测集、多模型对比、团队权限、生成质量评分、原型分享链接、部署监控 | 用于答辩和简历深挖 |

### 2.2 MVP 完整业务闭环

1. 用户注册/登录，创建项目。
2. 输入一个业务需求，例如“企业内部工单管理系统”。
3. 系统提取需求摘要、角色、核心流程和待澄清问题。
4. 用户确认范围或补充说明。
5. 系统生成统一蓝图 `SolutionBlueprint`。
6. 基于蓝图生成用户故事、ER 图、OpenAPI 和页面原型。
7. 用户在平台查看、编辑反馈并发起一次迭代。
8. 系统展示两个版本的变化，并重新生成受影响产物。
9. 用户导出项目设计 Markdown 包和 Next.js 页面骨架 ZIP 包。

### 2.3 推荐演示案例

首个展示案例选择 **校园招聘简历投递系统**，因为招聘面试官一眼能理解，且包含足够多的真实业务规则：

- 求职者注册、创建简历、浏览职位、投递与查看进度。
- 企业 HR 发布职位、筛选候选人、推进面试状态。
- 管理员管理企业认证和违规职位。
- 关键实体包含用户、候选人资料、公司、职位、投递、面试、状态流转记录。
- 页面覆盖列表、详情、表单、看板、后台管理。

---

## 3. 用户与使用场景

### 3.1 平台角色

| 角色 | 权限与目标 |
| --- | --- |
| 普通用户/产品设计者 | 创建项目、提交需求、查看和反馈生成物、导出结果 |
| 项目协作者（P2） | 查看或编辑被授权项目，参与审批与评论 |
| 平台管理员（P1） | 查看模板、模型配置、异常任务、审计和资源用量 |
| AI 生成引擎 | 执行结构化分析和产物生成，不作为权限主体暴露给终端用户 |

### 3.2 典型用户场景

| 编号 | 场景 | 预期结果 |
| --- | --- | --- |
| UC-01 | 学生有一个项目想法但不知如何拆解 | 得到完整的需求和系统设计初稿 |
| UC-02 | 产品人员希望快速验证流程和页面结构 | 得到可点击页面原型及页面导航图 |
| UC-03 | 开发人员希望快速启动实现 | 得到 OpenAPI、字段定义和前端骨架 |
| UC-04 | 用户发现初版缺失审批流程 | P0 生成新版本并对比变化；P1 只重生成受影响产物 |
| UC-05 | 答辩演示 AI 可靠性 | 展示结构化校验、人工确认、版本和失败恢复 |

---

## 4. 功能需求设计

### 4.1 功能模块总览

```mermaid
mindmap
  root((ReqPilot))
    账户与项目
      登录注册
      项目空间
      成员权限
    需求工作台
      自然语言输入
      澄清问题
      约束确认
      版本管理
    AI 生成中心
      蓝图生成
      用户故事
      数据模型
      API 契约
      UI 原型
      代码骨架
    设计预览
      流程图
      ER 图
      OpenAPI 预览
      页面画布
      Monaco 代码查看
    反馈与交付
      批注反馈
      影响分析
      版本对比
      Markdown 导出
      ZIP 导出
    系统治理
      任务监控
      AI 用量
      模板管理
      审计日志
```

### 4.2 功能清单与优先级

| ID | 模块 | 功能 | 优先级 | 验收摘要 |
| --- | --- | --- | --- | --- |
| F-001 | 用户 | 邮箱密码注册、登录、退出 | P0 | JWT 登录态有效，受保护页面不可匿名访问 |
| F-002 | 项目 | 创建、重命名、归档项目 | P0 | 用户只能操作自己有权限的项目 |
| F-003 | 需求 | 自然语言输入与场景模板选择 | P0 | 保存原文和版本，可选择空白/示例模板 |
| F-004 | 需求 | AI 提取摘要、角色、边界、澄清问题 | P0 | 结构化返回，失败可重试 |
| F-005 | 审批 | 用户确认范围和关键假设 | P0 | MVP 只实现范围确认；确认记录可追踪 |
| F-006 | 蓝图 | 生成统一 `SolutionBlueprint` | P0 | JSON Schema 校验通过才可派生产物 |
| F-007 | 故事 | 用户故事与 Given/When/Then 验收标准 | P0 | 按角色和模块分组，支持 Markdown 预览 |
| F-008 | 数据 | 实体、关系、字段、约束、ER Mermaid | P0 | ER 图可渲染，字段与 API schema 对齐 |
| F-009 | API | OpenAPI 3.1 YAML/JSON 与请求示例 | P0 | 可通过解析校验，支持下载 |
| F-010 | 原型 | 页面清单、组件树、页面流和交互预览 | P0 | 基于安全 UI Schema 渲染而非执行 AI 代码 |
| F-011 | 代码 | 生成 Next.js 前端页面骨架 | P0 | 导出 ZIP，至少可安装依赖并启动 |
| F-012 | 反馈 | 对当前设计提交自然语言反馈 | P0 | 反馈与基线版本绑定，可发起一次新版本生成 |
| F-013 | 迭代 | 基础重生成与版本对比 | P0 | 变更前后可 diff，保留历史版本 |
| F-013A | 迭代增强 | 影响分析和按受影响产物局部重生成 | P1 | 用户确认影响范围后仅重建相关产物 |
| F-014 | 导出 | 设计说明 Markdown 包导出 | P0 | 包含故事、ER、API、页面清单和假设 |
| F-015 | 运行 | 生成进度、步骤状态、错误重试 | P0 | 前端可实时展示步骤与错误原因 |
| F-016 | 模板 | 图书管理/简历投递/工单示例 | P1 | 一键载入后可继续编辑 |
| F-017 | 管理 | 模型调用量、耗时、失败率 | P1 | 可按项目查看成本估计 |
| F-018 | 协作 | 项目成员、评论、分享只读链接 | P2 | 权限隔离并产生审计事件 |

### 4.3 需求输入与澄清

#### 输入内容

用户输入区支持以下内容：

- 产品目的和目标用户。
- 期望完成的核心业务动作。
- 必须存在的页面或功能。
- 权限、审批、数据保留等约束。
- 明确不要做的功能。
- 可选的技术偏好，例如“生成 React 页面”。

#### 自动澄清策略

系统先判断信息完整度，再生成最多 5 个高价值澄清问题。问题只聚焦会显著影响表结构、权限、流程或页面的内容，例如：

- “投递后求职者是否可撤回？”
- “HR 能否查看全部企业职位，还是只管理所属公司？”
- “面试状态是否允许跳过环节？”

#### 完整度评分

| 维度 | 权重 | 判断内容 |
| --- | ---: | --- |
| 目标与范围 | 15% | 产品解决什么问题、首版边界是否明确 |
| 用户与权限 | 20% | 角色和数据访问规则是否明确 |
| 核心流程 | 25% | 主流程及关键状态是否完整 |
| 数据对象 | 15% | 核心实体和字段线索是否足够 |
| 页面交互 | 10% | 用户完成流程需要哪些界面 |
| 业务规则/异常 | 15% | 校验、审批、撤销和异常处理 |

评分不足 60 时建议先补充需求；用户仍可选择“带假设生成”，所有假设在产物中显式标记。

### 4.4 人工确认关卡

为了让产品表现为真实工程工具，而不是不可控文本生成器，生成流程提供三个确认点：

| Gate | 展示内容 | 用户动作 | MVP 处理 |
| --- | --- | --- | --- |
| G1 范围确认 | 摘要、角色、流程、假设、排除项 | 确认或补充 | P0 必须完成 |
| G2 蓝图确认 | 实体、页面、API 操作草案及风险 | 接受或要求修改 | P1 可配置为阻断关卡；P0 以反馈迭代代替 |
| G3 导出确认 | 版本变化、未解决警告、导出内容 | 导出或继续迭代 | P0 必须完成 |

### 4.5 用户故事与验收标准

用户故事产物结构：

```markdown
## 模块：职位投递

### US-CANDIDATE-003 提交职位申请
作为 求职者，
我希望 使用已创建的简历投递一个开放职位，
以便 进入企业招聘流程。

优先级：Must
关联页面：职位详情页、投递确认弹窗、我的投递页
关联 API：POST /applications
关联实体：Job, Resume, Application

验收标准：
- Given 职位处于招聘中且用户拥有有效简历
  When 用户确认投递
  Then 系统创建一条投递记录并显示成功反馈
- Given 用户已投递该职位
  When 用户再次尝试投递
  Then 系统拒绝重复投递并提示已有记录
```

系统应为每条故事维护对蓝图元素的引用，使用户能从故事定位页面、接口和数据模型。

### 4.6 数据库与 ER 图生成

平台为目标业务生成：

- 概念实体列表和关系说明。
- 逻辑表结构、字段类型、空值规则、索引建议和枚举状态。
- Mermaid ER 图。
- PostgreSQL DDL 草稿（仅下载或查看，不自动执行）。
- 数据设计警告，例如缺少唯一约束、审计字段或软删除策略。

设计原则：

- 将认证用户、业务主体和关联记录区分清楚。
- 为状态流转类业务提供历史记录表。
- 默认补充 `id`、`created_at`、`updated_at`，是否需要 `deleted_at` 由业务规则判断。
- 敏感字段标识 `sensitive: true`，提醒脱敏和权限控制。

### 4.7 OpenAPI 接口生成

生成内容包括：

- OpenAPI 3.1 文档。
- API 标签分组和接口摘要。
- Request/Response schema。
- 鉴权说明和常见错误。
- 示例请求与示例响应。
- 与页面动作、用户故事的引用关系。

校验要求：

- 每个可提交表单的页面动作必须有对应 API 或明确声明为纯前端行为。
- 每个 API 使用的数据对象必须能映射到蓝图实体或 DTO。
- OpenAPI 文件通过语法和引用解析校验后才能标记为 `ready`。

### 4.8 页面原型与代码骨架生成

#### 页面原型分层

| 层级 | 产物 | 目的 |
| --- | --- | --- |
| 信息架构 | 页面列表、路由、角色访问范围 | 说明系统有哪些页面 |
| 页面关系 | React Flow 页面节点图 | 演示导航和业务跳转 |
| UI Schema | 安全组件树、布局、字段、动作 | 驱动实时原型渲染 |
| 低保真预览 | 平台内可点击界面 | 验证流程与页面组织 |
| 代码骨架 | Next.js 页面/组件/模拟数据 | 提供继续开发起点 |

#### 安全渲染策略

模型不得直接向平台注入和执行 JSX/JavaScript。模型只生成白名单格式 `UISpec`，平台渲染器映射为现有组件：

```json
{
  "pageId": "job-list",
  "route": "/jobs",
  "title": "职位列表",
  "layout": "dashboard",
  "components": [
    {
      "type": "DataTable",
      "props": {
        "columns": ["职位名称", "城市", "经验要求", "状态"],
        "dataSource": "GET /jobs"
      }
    },
    {
      "type": "Button",
      "props": {
        "label": "查看详情",
        "action": { "type": "navigate", "target": "/jobs/:id" }
      }
    }
  ]
}
```

允许的组件白名单包括 `PageHeader`、`StatCard`、`DataTable`、`Form`、`Input`、`Select`、`Button`、`Tabs`、`DetailPanel`、`StatusBadge`、`Modal`、`KanbanBoard` 和 `EmptyState`。

### 4.9 反馈迭代与版本对比

反馈既可以面向整个蓝图，也可以绑定单一产物或元素，例如：

- “增加企业认证流程。”
- “投递不能删除，只允许撤回。”
- “将职位发布从 HR 权限调整为企业管理员。”
- “职位列表增加城市筛选字段。”

P0 处理流程：

1. 保存反馈及当前基线版本。
2. 以“原需求 + 当前蓝图 + 用户反馈”创建新需求版本。
3. 重新生成蓝图和所选核心产物，并执行全局一致性校验。
4. 将变更以基础 diff 和变更日志展示。

P1 在此基础上增加 `ChangeImpact`：先计算新增/修改/删除的角色、故事、实体、API 和页面，由用户确认影响范围后，只重新生成受影响产物。

---

## 5. 业务流程设计

### 5.1 主流程

```mermaid
flowchart TD
    A[创建项目] --> B[输入自然语言需求]
    B --> C[需求解析与完整度评分]
    C --> D{是否存在关键缺口}
    D -- 是 --> E[展示澄清问题]
    E --> F[用户补充与范围确认]
    D -- 否 --> F
    F --> G[生成 SolutionBlueprint]
    G --> H{Schema 与一致性校验}
    H -- 未通过 --> I[自动修复或回退并记录错误]
    I --> G
    H -- 通过 --> J[并行派生设计产物]
    J --> K[故事与验收标准]
    J --> L[ER 图与表结构]
    J --> M[OpenAPI]
    J --> N[页面原型与代码骨架]
    K --> O[设计工作台查看结果]
    L --> O
    M --> O
    N --> O
    O --> P{用户是否反馈}
    P -- 是 --> Q[影响分析与版本迭代]
    Q --> G
    P -- 否 --> R[导出设计文档与代码包]
```

### 5.2 生成任务状态机

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Clarifying: analyze
    Clarifying --> AwaitingConfirmation: questions_ready
    AwaitingConfirmation --> BlueprintGenerating: confirmed
    BlueprintGenerating --> Validating: blueprint_ready
    Validating --> BlueprintGenerating: auto_repair
    Validating --> ArtifactGenerating: valid
    ArtifactGenerating --> Reviewing: artifacts_ready
    Reviewing --> ImpactAnalyzing: feedback_submitted
    ImpactAnalyzing --> BlueprintGenerating: change_confirmed
    Reviewing --> Exporting: export_requested
    Exporting --> Completed
    Clarifying --> Failed: exception
    BlueprintGenerating --> Failed: retries_exceeded
    ArtifactGenerating --> Failed: partial_failure
    Failed --> BlueprintGenerating: retry
```

### 5.3 失败与恢复

| 失败点 | 处理方式 | 用户可见内容 |
| --- | --- | --- |
| LLM 超时/限流 | 指数退避重试，超过阈值暂停任务 | 当前失败步骤、重试按钮 |
| JSON 不符合 Schema | Pydantic 校验错误反馈给修复节点，最多重试 2 次 | “蓝图正在修复” |
| Mermaid 渲染失败 | 尝试语法修复，保留文本版本 | 错误定位和重生成按钮 |
| OpenAPI 解析失败 | 返回引用/字段错误给 API Agent 重建 | 校验警告 |
| 某派生产物失败 | 保留已成功产物，支持只重试失败项 | 部分完成状态 |
| 服务器重启 | 从任务检查点恢复 | 页面重新连接后继续展示进度 |

---

## 6. 核心设计：统一结构化蓝图

### 6.1 关键原则

本系统最重要的技术决策是：**模型不直接分别生成各份互不关联的文档，而是先生成统一、可验证、可版本化的 `SolutionBlueprint`，再由不同生成器派生产物。**

否则会出现：

- 故事提到“撤回投递”，API 没有撤回接口。
- 页面包含“审核按钮”，角色却没有审核权限。
- OpenAPI 使用 `applicationStatus`，数据库模型使用另一套状态值。
- 修改某个角色后，不知道哪些页面和接口需要更新。

### 6.2 `SolutionBlueprint` 内容模型

```mermaid
classDiagram
    class SolutionBlueprint {
      string project_name
      string problem_statement
      string scope
      Assumption[] assumptions
      Role[] roles
      Workflow[] workflows
      BusinessRule[] rules
      Entity[] entities
      ApiOperation[] api_operations
      Page[] pages
      TraceLink[] trace_links
      Warning[] warnings
    }
    class Role {
      string id
      string name
      string[] permissions
    }
    class Workflow {
      string id
      WorkflowStep[] steps
    }
    class Entity {
      string id
      Field[] fields
      Relation[] relations
    }
    class ApiOperation {
      string operation_id
      string method
      string path
      string[] role_ids
    }
    class Page {
      string id
      string route
      string[] role_ids
      string[] actions
    }
    SolutionBlueprint --> Role
    SolutionBlueprint --> Workflow
    SolutionBlueprint --> Entity
    SolutionBlueprint --> ApiOperation
    SolutionBlueprint --> Page
```

### 6.3 蓝图简化 JSON 示例

```json
{
  "projectName": "校园招聘简历投递系统",
  "scope": {
    "included": ["职位发布", "职位搜索", "简历投递", "投递状态跟踪"],
    "excluded": ["在线笔试", "薪资结算"]
  },
  "roles": [
    {
      "id": "candidate",
      "name": "求职者",
      "permissions": ["resume.manage_own", "job.read", "application.create", "application.read_own"]
    },
    {
      "id": "hr",
      "name": "企业 HR",
      "permissions": ["job.manage_company", "application.read_company", "application.stage_update"]
    }
  ],
  "entities": [
    {
      "id": "application",
      "name": "投递记录",
      "fields": [
        { "name": "id", "type": "uuid", "required": true },
        { "name": "candidate_id", "type": "uuid", "required": true },
        { "name": "job_id", "type": "uuid", "required": true },
        { "name": "status", "type": "enum", "values": ["submitted", "screening", "interview", "offer", "rejected", "withdrawn"] }
      ],
      "constraints": ["one_active_application_per_candidate_job"]
    }
  ],
  "pages": [
    {
      "id": "job-detail",
      "route": "/jobs/{id}",
      "roles": ["candidate"],
      "actions": ["application.create"]
    }
  ],
  "apiOperations": [
    {
      "operationId": "createApplication",
      "method": "POST",
      "path": "/applications",
      "roles": ["candidate"],
      "requestEntity": "application",
      "businessRules": ["职位必须开放", "同一职位不可重复投递"]
    }
  ]
}
```

### 6.4 一致性校验规则

| 规则编号 | 检查逻辑 | 错误示例 |
| --- | --- | --- |
| VAL-001 | 页面声明的动作必须关联 API 操作或前端本地动作 | 页面有 `approve` 按钮但无审批 API |
| VAL-002 | API 的授权角色必须存在并拥有相应权限 | HR API 引用了未定义角色 |
| VAL-003 | API schema 的业务字段应存在于实体或显式 DTO | 接口返回不存在的 `resumeScore` |
| VAL-004 | 故事引用的页面、实体、API 均存在 | 用户故事指向被删除页面 |
| VAL-005 | 枚举状态在流程、实体、API 示例中统一 | 状态 `approved` 与 `offer` 混用 |
| VAL-006 | 关系外键目标存在，关系基数合理 | 投递表指向不存在的职位表 |
| VAL-007 | 所有关键假设在导出文档中披露 | 自动添加管理员却未说明 |

### 6.5 追踪矩阵

平台生成需求追踪视图：

| 用户故事 | 页面 | API | 实体 | 测试建议 |
| --- | --- | --- | --- | --- |
| US-CANDIDATE-003 提交职位申请 | 职位详情、我的投递 | `POST /applications` | Application, Job, Resume | 重复投递拒绝；关闭职位拒绝 |
| US-HR-004 推进候选人阶段 | 候选人看板 | `PATCH /applications/{id}/stage` | Application, StageHistory | 非本公司 HR 禁止操作 |

这张矩阵是作品集中最能体现“需求工程 + 全栈一致性”的页面之一。

---

## 7. AI 生成引擎设计

### 7.1 AI 流程架构

```mermaid
flowchart LR
    U[用户需求与反馈] --> O[Orchestrator]
    O --> A[Requirement Analyst]
    A --> S[Scope Confirmation]
    S --> B[Blueprint Architect]
    B --> V[Schema Validator]
    V -- fail --> R[Repair Agent]
    R --> V
    V -- pass --> P1[Story Agent]
    V -- pass --> P2[Data Model Agent]
    V -- pass --> P3[API Agent]
    V -- pass --> P4[UI Prototype Agent]
    P1 --> C[Consistency Checker]
    P2 --> C
    P3 --> C
    P4 --> C
    C --> X[Artifact Store / Version Store]
    X --> D[工作台预览与导出]
```

### 7.2 Agent/节点职责

| 节点 | 输入 | 输出 | 关键约束 |
| --- | --- | --- | --- |
| Requirement Analyst | 原始需求、模板上下文 | 摘要、范围、角色、澄清问题、完整度评分 | 不直接生成代码 |
| Blueprint Architect | 确认后的需求 | `SolutionBlueprint` | 必须符合 Pydantic Schema |
| Story Agent | 蓝图 | 用户故事、验收标准、追踪引用 | 不引入蓝图外功能 |
| Data Model Agent | 蓝图实体/规则 | ER、表字段、DDL 草稿 | 不执行 DDL |
| API Agent | 蓝图动作/实体 | OpenAPI、示例 | 必须通过解析校验 |
| UI Prototype Agent | 页面与动作 | `UISpec`、组件树、页面导航 | 仅白名单组件 |
| Consistency Checker | 全部产物、蓝图 | 警告、错误、质量分 | 错误阻断导出，警告需展示 |
| Change Impact Agent（P1） | 当前版本、用户反馈 | 变化集合、受影响产物 | 用户确认后才执行局部重生成 |

### 7.3 技术实现方式

主方案：

- 使用 **LangGraph** 表达有状态生成图、检查点、暂停审批和失败恢复。
- LangGraph 运行在 **Celery** 异步任务内部，避免 HTTP 请求长时间占用。
- 进入人工确认节点时，Worker 保存检查点后结束本次任务并将运行状态置为 `awaiting_confirmation`；用户确认后重新入队恢复执行，不能让 Worker 长时间阻塞等待。
- 每个节点调用统一的 `LLMProvider` 接口，允许接入不同模型服务。
- 节点返回对象使用 **Pydantic** 模型进行字段、枚举和引用校验。
- 结构化错误进入修复节点；修复仍失败则暂停任务并暴露错误。
- 所有节点输入、输出摘要、token 用量、延迟和版本号记录至数据库。

时间不足的降级方案：

- 保留 Pydantic 蓝图和异步任务。
- 将 LangGraph 节点改为普通 Python service pipeline。
- UI 和数据表结构保持不变，后续可以替换编排层。

### 7.4 提示词与上下文策略

| 类型 | 内容 |
| --- | --- |
| 系统约束 | 角色、输出 JSON Schema、禁止生成范围外功能、必须标记假设 |
| 用户上下文 | 原始需求、补充回答、目标技术栈和目标复杂度 |
| 蓝图上下文 | 只给派生节点相关子集，并携带元素 ID |
| 校验反馈 | Schema 校验错误、引用错误、OpenAPI 解析错误 |
| 输出要求 | 严格 JSON 或特定 Markdown 模板，不允许夹杂解释文字 |

防止上下文膨胀：

- 原始聊天不直接无限拼入 prompt；将已确认内容压缩为需求版本。
- 产物重生成只注入受影响蓝图元素和必要依赖。
- 保存原始模型响应用于调试，但用户页面默认只显示结构化产物。

### 7.5 模型供应商抽象

```python
class LLMProvider(Protocol):
    async def generate_structured(
        self,
        *,
        task: str,
        schema: type[BaseModel],
        messages: list[Message],
        model_config: ModelConfig
    ) -> BaseModel: ...
```

设计要求：

- MVP 至少实现一个可运行供应商适配器。
- API 密钥仅通过后端环境变量配置，不写入浏览器或日志。
- 每次调用记录模型名、耗时、输入/输出 token 统计和错误码。
- 支持 mock provider，用于单元测试和无需消费额度的演示。

### 7.6 质量评分

生成完成后输出评分卡，而非仅显示“成功”：

| 指标 | 判断方式 | 阈值 |
| --- | --- | --- |
| Schema 合法性 | Pydantic 校验 | 必须 100% 通过 |
| 引用完整率 | 追踪链接存在性校验 | 必须 100% 通过 |
| OpenAPI 合法性 | OpenAPI parser 校验 | 必须通过 |
| 页面动作覆盖率 | 有 API/本地动作支撑的页面动作占比 | >= 95% |
| 故事验收覆盖率 | 有验收标准的用户故事占比 | 100% |
| 假设披露 | 推断出的规则是否进入 assumptions | 必须通过 |
| AI 评审建议（可选） | 另一次审查提示生成警告 | 仅参考，不作为唯一门槛 |

---

## 8. 系统总体架构

### 8.1 逻辑架构

```mermaid
flowchart TB
    Browser[浏览器]
    subgraph FE[Next.js Web 应用]
      Studio[需求与设计工作台]
      Graph[React Flow 图形视图]
      Editor[Monaco / Swagger UI / Mermaid Preview]
      Renderer[安全原型渲染器]
    end
    subgraph API[FastAPI 服务]
      Auth[认证与 RBAC]
      Project[项目/版本/产物 API]
      Export[导出服务]
      Event[任务事件 SSE]
    end
    subgraph Worker[AI Worker]
      Queue[Celery Worker]
      GraphRunner[LangGraph Orchestrator]
      Validators[Pydantic / OpenAPI / UI 校验]
      Templates[Jinja2 代码模板]
    end
    subgraph Data[基础设施]
      PG[(PostgreSQL)]
      Redis[(Redis)]
      Object[(S3/MinIO 文件存储)]
    end
    LLM[LLM Provider API]

    Browser --> FE
    FE --> API
    API --> PG
    API --> Redis
    API --> Object
    API --> Queue
    Queue --> GraphRunner
    GraphRunner --> Validators
    GraphRunner --> Templates
    GraphRunner --> LLM
    GraphRunner --> PG
    Export --> Object
    Event --> Browser
```

### 8.2 部署拓扑

| 服务 | 容器/运行方式 | 职责 |
| --- | --- | --- |
| `web` | Next.js Node 容器 | UI、服务端渲染和静态资源 |
| `api` | FastAPI/Uvicorn 容器 | REST API、鉴权、SSE、导出调度 |
| `worker` | Celery Python 容器 | AI 生成、校验、打包导出 |
| `postgres` | PostgreSQL 容器或云数据库 | 业务数据、JSONB 蓝图、版本记录 |
| `redis` | Redis 容器或托管实例 | 任务队列、临时状态和限流 |
| `object-storage` | MinIO 本地 / S3 线上 | ZIP、Markdown 包、导出附件 |
| `reverse-proxy` | Nginx/Caddy 可选 | HTTPS、静态反代、上传限制 |

### 8.3 为什么前后端分离

- Next.js 专注复杂可视化和原型渲染体验。
- FastAPI 与 Python AI/校验生态自然连接，便于实现结构化模型和生成 Worker。
- 异步 AI 任务不会受前端部署平台的短请求超时约束。
- 展示时能清晰讲解前端、API、任务系统和 AI 编排的边界。

---

## 9. 技术栈设计与选型说明

### 9.1 主技术栈总表

| 层级 | 选用技术 | 使用位置 | 选型理由 | 优先级 |
| --- | --- | --- | --- | --- |
| 前端框架 | Next.js + TypeScript + React | Web 应用、路由、页面渲染 | 适合构建产品化工作台和导出目标技术栈 | P0 |
| UI 样式 | Tailwind CSS + shadcn/ui | 表单、卡片、弹窗、布局 | 快速构建统一、可定制的作品级界面 | P0 |
| 数据请求 | TanStack Query | 服务端数据、任务状态刷新 | 缓存、失效和错误处理清晰 | P0 |
| 本地状态 | Zustand | 画布选择、面板状态、临时编辑 | 比全局复杂状态库更轻量 | P0 |
| 表单校验 | React Hook Form + Zod | 需求表单、反馈表单 | 表单体验与前端校验 | P0 |
| 图形可视化 | React Flow (`@xyflow/react`) | 页面导航图、可编辑流程关系 | 节点/边交互适合设计工作台 | P0 |
| 文本图渲染 | Mermaid | ER 图、流程图、导出 Markdown | 文本可存储且易导出 | P0 |
| 代码编辑 | Monaco Editor | OpenAPI、JSON、生成代码预览 | 接近 IDE 的查看和编辑体验 | P0 |
| API 文档预览 | Swagger UI 或 Scalar | OpenAPI 阅读/调试预览 | 让生成接口可直观检查 | P0 |
| 后端框架 | FastAPI + Python | REST API、SSE、认证入口 | 原生数据校验与 OpenAPI 能力，适合 AI 服务 | P0 |
| Schema 校验 | Pydantic v2 | 蓝图、Agent 输出、API DTO | 所有生成物首先进入类型校验 | P0 |
| ORM/迁移 | SQLAlchemy 2 + Alembic | 平台数据库访问与迁移 | Python 后端常用且适合显式模型设计 | P0 |
| 关系数据库 | PostgreSQL | 用户、项目、版本、产物、运行记录 | 事务可靠，JSONB 适合保存结构化产物 | P0 |
| 异步队列 | Celery + Redis | AI 运行、导出任务 | 长耗时任务解耦、支持重试 | P0 |
| AI 编排 | LangGraph | 节点状态、人工中断、恢复 | 适合有状态、多阶段、可检查点的生成流程 | P0/P1 |
| 模型调用 | `LLMProvider` 适配层 | 对接选定模型 API | 可替换模型，避免平台绑定 | P0 |
| 模板引擎 | Jinja2 | Markdown、Next.js 骨架、DDL 文件生成 | 确定性生成部分不交给模型自由发挥 | P0 |
| 文件存储 | 本地存储（开发）/ S3 或 MinIO（部署） | 导出包、附件 | 避免大文件塞入数据库 | P0/P1 |
| 容器化 | Docker Compose | 本地开发与答辩部署 | 一条命令运行依赖服务 | P0 |
| 反向代理 | Nginx 或 Caddy | 线上 HTTPS、代理 | 线上部署增强 | P1 |
| 自动化测试 | Pytest、Vitest、Playwright | 后端、前端、端到端 | 验证闭环与回归 | P0 |
| 代码规范 | Ruff、mypy、ESLint、Prettier | CI 与本地质量 | 明确工程规范 | P0 |
| CI/CD | GitHub Actions | 检查、测试、镜像构建 | 作品集可展示工程实践 | P1 |
| 监控 | OpenTelemetry + Sentry/Prometheus（可选） | 错误、时延、模型运行 | 定位生成失败和成本 | P2 |

### 9.2 关键选型解释

#### Next.js 而不是纯 Vite SPA

Next.js 可以同时完成作品展示首页、登录后的应用路由和服务端渲染页面；导出的前端代码骨架也可沿用同一套技术栈。若只追求最轻量实现，Vite + React 也可完成 MVP，但会减少展示完整产品工程的机会。

#### FastAPI 而不是 NestJS

NestJS 对 TypeScript 全栈很友好；但本项目核心复杂度在 AI 结构化输出、数据校验、编排和评测，Python 的 Pydantic、AI SDK 与测试脚本集成更直接。因此主方案选 FastAPI。若求职目标更偏 Node.js 全栈，可把 API 层改为 NestJS，保留 Python 独立 AI Worker。

#### Mermaid 与 React Flow 同时使用

- Mermaid 用于稳定存储、Markdown 导出和版本 diff。
- React Flow 用于平台内交互，例如移动页面节点、查看节点引用或编辑流程关系。
- 二者不是重复实现：一个是可交换文档格式，一个是交互视图。

#### 模板生成与 AI 生成结合

- AI 擅长理解需求并生成蓝图、故事与语义内容。
- Jinja2 擅长把已确认的结构稳定映射为文件目录、组件模板、DDL 和文档格式。
- 采用“AI 决定内容 + 模板决定工程骨架”可明显减少不可运行代码和格式漂移。

### 9.3 可选/增强技术栈

| 技术 | 何时需要 | 不纳入 MVP 的理由 |
| --- | --- | --- |
| pgvector | 保存历史模板/案例并按语义检索，做 RAG | 首版无需知识库即可完整演示 |
| MinIO | 本地模拟 S3 导出存储 | 开发阶段本地文件目录已够用 |
| TipTap | 富文本 PRD 手工编辑 | Markdown 预览和 textarea 更易按期完成 |
| Yjs/WebSocket | 多人实时协作 | 大幅扩大冲突合并与权限复杂度 |
| Kubernetes | 多服务弹性部署 | 毕业项目投入产出低 |
| Storybook | 组件展示与原型组件库维护 | P1 后再增加 |
| RAG 文档上传 | 用户上传行业规范/现有 PRD | 涉及文件解析、检索与隐私治理，放入 P2 |

### 9.4 版本管理策略

框架版本变化快，项目初始化时应以官方稳定版本为准，并通过锁文件固定：

- 前端使用 `pnpm-lock.yaml` 固定 npm 依赖版本。
- 后端使用 `uv.lock` 或 `poetry.lock` 固定 Python 依赖版本。
- 容器镜像固定 PostgreSQL 与 Redis 主版本。
- 文档记录实际使用版本和升级日期。

本设计在 2026-05-23 核对了 Next.js、FastAPI、Pydantic、LangGraph、React Flow、Mermaid、Monaco、OpenAPI 与 PostgreSQL 官方资料；实际编码前仍需执行一次依赖版本冻结。

---

## 10. 平台数据模型设计

### 10.1 重要区分

平台数据库存储的是 **ReqPilot 自身的数据**：用户、项目、需求版本、生成蓝图、导出物与任务日志。

AI 为“简历投递系统”等目标应用生成的业务数据库，仅作为 `artifact` 内容保存，不会真正建表到 ReqPilot 的数据库中。这一隔离是安全性与系统边界的关键。

### 10.2 平台 ER 图

```mermaid
erDiagram
    USER ||--o{ AUTH_SESSION : authenticates
    USER ||--o{ WORKSPACE_MEMBER : joins
    WORKSPACE ||--o{ WORKSPACE_MEMBER : contains
    WORKSPACE ||--o{ PROJECT : owns
    PROJECT ||--o{ REQUIREMENT_VERSION : has
    PROJECT ||--o{ GENERATION_RUN : triggers
    REQUIREMENT_VERSION ||--o{ GENERATION_RUN : baseline_for
    GENERATION_RUN ||--o{ RUN_STEP : executes
    PROJECT ||--o{ ARTIFACT : produces
    ARTIFACT ||--o{ ARTIFACT_VERSION : versions
    GENERATION_RUN ||--o{ ARTIFACT_VERSION : generates
    ARTIFACT_VERSION ||--o{ FEEDBACK : receives
    PROJECT ||--o{ CONFIRMATION : requires
    PROJECT ||--o{ EXPORT_PACKAGE : exports
    GENERATION_RUN ||--o{ MODEL_USAGE : consumes
    USER ||--o{ AUDIT_LOG : acts

    USER {
      uuid id PK
      string email UK
      string password_hash
      string display_name
      datetime created_at
    }
    AUTH_SESSION {
      uuid id PK
      uuid user_id FK
      string refresh_token_hash
      datetime expires_at
      datetime revoked_at
      datetime created_at
    }
    WORKSPACE {
      uuid id PK
      string name
      uuid owner_id FK
      datetime created_at
    }
    PROJECT {
      uuid id PK
      uuid workspace_id FK
      string name
      string scenario
      string status
      uuid current_requirement_version_id FK
      datetime created_at
    }
    REQUIREMENT_VERSION {
      uuid id PK
      uuid project_id FK
      int version_no
      text raw_requirement
      jsonb normalized_requirement
      jsonb clarification_answers
      uuid parent_version_id FK
      datetime created_at
    }
    GENERATION_RUN {
      uuid id PK
      uuid project_id FK
      uuid requirement_version_id FK
      string run_type
      string status
      jsonb input_snapshot
      jsonb quality_score
      datetime started_at
      datetime completed_at
    }
    RUN_STEP {
      uuid id PK
      uuid run_id FK
      string step_type
      string status
      int attempt_no
      jsonb error_detail
      datetime started_at
    }
    ARTIFACT {
      uuid id PK
      uuid project_id FK
      string artifact_type
      uuid current_version_id FK
    }
    ARTIFACT_VERSION {
      uuid id PK
      uuid artifact_id FK
      uuid generation_run_id FK
      int version_no
      jsonb structured_content
      text rendered_content
      string content_hash
      datetime created_at
    }
```

### 10.3 核心数据表说明

| 表 | 主要用途 | 关键字段/约束 |
| --- | --- | --- |
| `users` | 用户账户 | `email` 唯一，密码只保存哈希 |
| `auth_sessions` | 刷新令牌轮换、登出和会话撤销 | 只保存 refresh token 哈希，支持 `revoked_at` 与过期清理 |
| `workspaces` | 项目容器 | MVP 默认每用户一个个人空间 |
| `workspace_members` | 权限关系 | `role` 为 owner/editor/viewer |
| `projects` | 一个需求到原型项目 | 当前需求版本指针、项目状态 |
| `requirement_versions` | 原始需求与澄清后的历史 | 只追加不覆盖，支持回滚 |
| `generation_runs` | 一次完整或增量生成执行 | 状态、输入快照、质量评分 |
| `run_steps` | 每一 Agent/校验节点执行记录 | 失败原因、重试次数 |
| `artifacts` | 逻辑产物入口 | 类型唯一约束 `(project_id, artifact_type)` |
| `artifact_versions` | 产物版本 | JSONB 内容 + 可展示文本 + hash |
| `feedback` | 用户反馈和处理状态 | 绑定产物版本或整个项目 |
| `confirmations` | 人工确认关卡 | gate 类型、确认人、快照 |
| `export_packages` | 导出包记录 | 文件位置、格式、基线版本 |
| `model_usage` | AI 调用统计 | provider/model/tokens/latency/cost_estimate |
| `audit_logs` | 安全与关键操作记录 | 行为、目标对象、结果和 IP 摘要 |

### 10.4 状态枚举

```text
project.status:
  draft | generating | ready | iterating | archived

generation_run.status:
  queued | running | awaiting_confirmation | partially_completed |
  succeeded | failed | cancelled

artifact.artifact_type:
  requirement_summary | blueprint | user_stories | er_diagram |
  schema_design | openapi | ui_spec | prototype_tree |
  frontend_scaffold | design_markdown

feedback.status:
  submitted | impact_ready | accepted | rejected | applied
```

### 10.5 索引和数据保留

| 表 | 索引建议 |
| --- | --- |
| `auth_sessions` | `(user_id, revoked_at)`、`(expires_at)`，便于撤销与清理 |
| `projects` | `(workspace_id, updated_at desc)` |
| `requirement_versions` | `(project_id, version_no desc)` 唯一 |
| `generation_runs` | `(project_id, created_at desc)`、`(status, created_at)` |
| `artifact_versions` | `(artifact_id, version_no desc)` 唯一 |
| `feedback` | `(project_id, status, created_at desc)` |
| `model_usage` | `(run_id)`、`(created_at)` |

数据保留策略：

- 项目版本、确认记录、导出元数据默认长期保留。
- 过期或被撤销的认证会话按周期清理；refresh token 仅保存不可逆哈希。
- 原始 LLM 返回可以配置在 30 或 90 天后清理，以减少敏感信息风险。
- 用户删除项目时采用异步硬删除导出文件、软删除审计必要记录的策略。

---

## 11. API 设计

### 11.1 API 约定

| 项目 | 约定 |
| --- | --- |
| 基础路径 | `/api/v1` |
| 数据格式 | `application/json` |
| 鉴权 | 短期 JWT access token + 可轮换 refresh token；生产环境优先 HttpOnly/Secure/SameSite Cookie |
| ID | UUID |
| 日期 | ISO 8601 UTC 字符串 |
| 分页 | `page`, `pageSize`, `total`, `items` |
| 幂等 | 生成/导出请求支持 `Idempotency-Key` |
| 错误结构 | `{ "code": "...", "message": "...", "details": {}, "requestId": "..." }` |

### 11.2 核心 API 清单

#### 身份与项目

| Method | Path | 功能 | P |
| --- | --- | --- | --- |
| POST | `/auth/register` | 注册 | P0 |
| POST | `/auth/login` | 登录 | P0 |
| POST | `/auth/refresh` | 刷新身份 | P0 |
| GET | `/projects` | 项目列表 | P0 |
| POST | `/projects` | 创建项目 | P0 |
| GET | `/projects/{projectId}` | 项目首页信息 | P0 |
| PATCH | `/projects/{projectId}` | 修改项目名称/状态 | P0 |

#### 需求与生成

| Method | Path | 功能 | P |
| --- | --- | --- | --- |
| POST | `/projects/{id}/requirements` | 新增需求版本 | P0 |
| GET | `/projects/{id}/requirements` | 需求历史 | P0 |
| POST | `/projects/{id}/analysis-runs` | 生成摘要与澄清问题 | P0 |
| POST | `/projects/{id}/confirmations` | 提交范围确认；P1 扩展变更审批 | P0 |
| POST | `/projects/{id}/generation-runs` | 启动完整生成 | P0 |
| GET | `/generation-runs/{runId}` | 获取任务状态 | P0 |
| GET | `/generation-runs/{runId}/events` | SSE 获取任务事件 | P0 |
| POST | `/generation-runs/{runId}/retry` | 重试失败步骤 | P0 |

#### 产物、反馈与导出

| Method | Path | 功能 | P |
| --- | --- | --- | --- |
| GET | `/projects/{id}/artifacts` | 产物目录及当前版本 | P0 |
| GET | `/artifacts/{artifactId}/versions/{versionId}` | 获取产物内容 | P0 |
| GET | `/artifacts/{artifactId}/diff?from=&to=` | 版本差异 | P0 |
| POST | `/projects/{id}/feedback` | 提交反馈 | P0 |
| POST | `/feedback/{id}/impact-analysis` | 分析影响范围 | P1 |
| POST | `/feedback/{id}/apply` | 应用反馈并重生成；P1 支持局部应用 | P0 |
| POST | `/projects/{id}/exports` | 创建导出包 | P0 |
| GET | `/exports/{exportId}/download` | 下载导出文件 | P0 |

### 11.3 启动生成示例

请求：

```json
{
  "requirementVersionId": "reqv_123",
  "artifactTypes": ["user_stories", "er_diagram", "openapi", "ui_spec", "frontend_scaffold"],
  "generationMode": "full",
  "modelProfile": "balanced",
  "requireHumanConfirmation": true
}
```

响应：

```json
{
  "runId": "run_123",
  "status": "queued",
  "eventsUrl": "/api/v1/generation-runs/run_123/events"
}
```

### 11.4 任务事件示例

```text
event: step.started
data: {"step":"blueprint_generation","progress":30}

event: gate.waiting
data: {"gate":"blueprint_confirmation","summary":"发现 2 条业务假设需要确认"}

event: artifact.ready
data: {"artifactType":"openapi","versionId":"av_456","progress":82}

event: run.completed
data: {"runId":"run_123","qualityScore":96}
```

### 11.5 平台自身 OpenAPI

FastAPI 自动提供平台 API 的 OpenAPI 描述；平台生成的“目标业务 OpenAPI”是独立 artifact。前端必须明确区分：

- **平台 API 文档**：ReqPilot 自己如何工作。
- **生成 API 文档**：用户拟开发的业务系统将提供什么接口。

---

## 12. 前端产品与页面设计

### 12.1 信息架构

```mermaid
flowchart LR
    L[登录/注册] --> H[项目列表]
    H --> C[创建项目]
    H --> O[项目概览]
    O --> R[需求输入与版本]
    O --> G[生成运行中心]
    O --> W[设计工作台]
    O --> V[反馈与版本对比]
    O --> E[导出中心]
    W --> S[用户故事]
    W --> D[数据模型/ER]
    W --> A[OpenAPI]
    W --> P[页面原型]
    W --> K[代码预览]
```

### 12.2 主要页面

| 页面 | 路由建议 | 功能重点 | MVP |
| --- | --- | --- | --- |
| 登录/注册 | `/auth/login`, `/auth/register` | 身份认证 | 是 |
| 项目列表 | `/projects` | 卡片、搜索、创建、最近运行 | 是 |
| 新建项目向导 | `/projects/new` | 场景模板与需求输入 | 是 |
| 项目概览 | `/projects/[id]` | 状态、完整度、当前产物、入口 | 是 |
| 需求编辑页 | `/projects/[id]/requirements` | 原文、澄清问题、版本 | 是 |
| 生成运行页 | `/projects/[id]/runs/[runId]` | 进度步骤、日志摘要、失败恢复 | 是 |
| 设计工作台 | `/projects/[id]/studio` | 多标签产物浏览、关联跳转 | 是 |
| 版本对比 | `/projects/[id]/versions` | P0 展示 diff/提交反馈；P1 增强影响分析 | 是 |
| 导出中心 | `/projects/[id]/exports` | Markdown/ZIP 创建下载 | 是 |
| 管理面板 | `/admin` | 模型、模板和使用统计 | P2 |

### 12.3 设计工作台布局

```text
+------------------------------------------------------------------+
| Project / Version / Generate / Export / Quality Score            |
+---------------+--------------------------------------------------+
| Artifact Nav  | Tabs: Stories | ER | API | Prototype | Code      |
| - Blueprint   |--------------------------------------------------|
| - Stories     |                                                  |
| - Database    |           Main Preview / Canvas                  |
| - API         |                                                  |
| - Prototype   |                                                  |
| - Code        |                                                  |
|               |--------------------------------------------------|
|               | References / Warnings / Feedback panel           |
+---------------+--------------------------------------------------+
```

### 12.4 关键前端组件

| 组件 | 责任 |
| --- | --- |
| `RequirementComposer` | 输入需求、选择模板、展示字数与提示 |
| `ClarificationPanel` | 展示 AI 问题并收集用户回答 |
| `RunTimeline` | 展示 Agent 节点状态、耗时、失败重试 |
| `QualityScoreCard` | 展示一致性和校验指标 |
| `TraceabilityMatrix` | 用户故事到页面/API/实体的追踪表 |
| `MermaidArtifactView` | ER/流程图渲染与源码查看 |
| `FlowCanvas` | React Flow 页面/流程节点图 |
| `OpenAPIViewer` | 接口文档预览及 YAML 编辑查看 |
| `UISchemaRenderer` | 从白名单 Schema 渲染可交互低保真页面 |
| `CodeWorkbench` | Monaco 文件树和代码浏览 |
| `ArtifactDiffViewer` | Markdown/JSON/图结构变化展示 |
| `FeedbackDrawer` | 绑定当前元素提交修改意见 |

### 12.5 前端状态组织

| 状态种类 | 方案 | 示例 |
| --- | --- | --- |
| 服务端状态 | TanStack Query | 项目、产物、运行状态、版本 |
| UI 会话状态 | Zustand | 当前标签、选中节点、面板宽度 |
| 表单状态 | React Hook Form + Zod | 需求输入、反馈和登录 |
| 事件更新 | SSE client + Query invalidation | 任务进度、产物就绪 |
| URL 状态 | search params | 当前 artifact/type/version，便于分享 |

---

## 13. 产物生成与导出设计

### 13.1 产物目录

一次导出包建议结构：

```text
campus-recruitment-design/
├─ README.md
├─ requirements/
│  ├─ requirement-summary.md
│  ├─ assumptions-and-scope.md
│  ├─ user-stories.md
│  └─ traceability-matrix.md
├─ design/
│  ├─ solution-blueprint.json
│  ├─ workflows.mmd
│  ├─ er-diagram.mmd
│  ├─ database-schema.md
│  └─ schema.sql
├─ api/
│  ├─ openapi.yaml
│  └─ api-examples.md
├─ prototype/
│  ├─ ui-spec.json
│  ├─ pages.md
│  └─ navigation.mmd
├─ frontend-scaffold/
│  └─ generated-next-app/...
└─ generation-report.md
```

### 13.2 Markdown 设计报告

报告包含：

1. 项目摘要和生成时间。
2. 需求范围、假设与不包含内容。
3. 角色权限和业务流程。
4. 用户故事与验收标准。
5. 实体关系、字段说明与 DDL 草稿。
6. 接口目录与 OpenAPI 文件说明。
7. 页面列表、原型导航和组件树说明。
8. 一致性校验结果与未解决警告。
9. 版本变化记录与人工确认记录。

### 13.3 前端代码骨架规则

生成目录使用确定性模板，建议导出：

```text
generated-next-app/
├─ app/
│  ├─ layout.tsx
│  ├─ page.tsx
│  ├─ jobs/page.tsx
│  ├─ jobs/[id]/page.tsx
│  └─ applications/page.tsx
├─ components/
│  ├─ generated/
│  └─ ui/
├─ lib/
│  ├─ api-client.ts
│  ├─ mock-data.ts
│  └─ types.ts
├─ public/
├─ package.json
└─ README.md
```

约束：

- API 调用默认连接 mock adapter，不要求目标后端已开发。
- 类型从已校验的 API schema/蓝图生成。
- 页面组件只使用模板支持的组件集合。
- 导出前执行 TypeScript 格式检查或最少做模板单元测试。
- 文件头标明生成版本和待实现区域，但避免覆盖用户手工改动：每次导出新 ZIP，不在线修改外部项目。

---

## 14. 后端模块设计

### 14.1 推荐目录结构

```text
backend/
├─ app/
│  ├─ main.py
│  ├─ api/
│  │  ├─ auth.py
│  │  ├─ projects.py
│  │  ├─ requirements.py
│  │  ├─ generation_runs.py
│  │  ├─ artifacts.py
│  │  ├─ feedback.py
│  │  └─ exports.py
│  ├─ core/
│  │  ├─ config.py
│  │  ├─ security.py
│  │  ├─ logging.py
│  │  └─ errors.py
│  ├─ db/
│  │  ├─ models/
│  │  ├─ repositories/
│  │  └─ migrations/
│  ├─ schemas/
│  │  ├─ blueprint.py
│  │  ├─ artifacts.py
│  │  ├─ ui_spec.py
│  │  └─ api_models.py
│  ├─ services/
│  │  ├─ project_service.py
│  │  ├─ version_service.py
│  │  ├─ export_service.py
│  │  └─ validation_service.py
│  ├─ ai/
│  │  ├─ graph.py
│  │  ├─ providers/
│  │  ├─ prompts/
│  │  ├─ nodes/
│  │  └─ evaluators/
│  ├─ templates/
│  │  ├─ markdown/
│  │  └─ nextjs/
│  └─ workers/
│     └─ tasks.py
├─ tests/
├─ alembic/
└─ pyproject.toml
```

### 14.2 服务边界

| 服务 | 核心职责 |
| --- | --- |
| `ProjectService` | 项目权限检查、状态变更 |
| `RequirementService` | 创建不可变需求版本、澄清答复合并 |
| `GenerationService` | 创建任务、触发队列、状态查询 |
| `ArtifactService` | 保存产物版本、内容 hash、查询 diff |
| `ValidationService` | Blueprint、OpenAPI、UISpec、追踪矩阵校验 |
| `FeedbackService` | 保存反馈、发起影响分析、应用迭代 |
| `ExportService` | 按版本组装 Markdown/ZIP、存储并返回下载 |
| `UsageService` | 记录模型耗时、token 与统计 |

### 14.3 事务与幂等

- `POST /generation-runs` 使用 idempotency key，防止用户重复点击产生重复消费。
- 每个任务节点提交产物版本时使用事务，产物保存与运行步骤状态同步提交。
- 同一项目同一需求版本的 `full` 生成可允许多个历史运行，但 UI 明确标记当前采用的运行。
- 用户应用反馈时锁定基线版本；若已被更新，要求用户重新对比后应用。

---

## 15. 安全、隐私与权限设计

### 15.1 威胁与措施

| 风险 | 防护方案 |
| --- | --- |
| 用户查看他人项目 | 所有项目、产物、导出请求执行 workspace membership 校验 |
| 密码泄漏 | Argon2/Bcrypt 哈希，永不存储明文；生产启用 HTTPS |
| Cookie 鉴权的跨站请求伪造 | 设置 `SameSite`，并对需要保护的跨站写操作启用 CSRF token/来源校验 |
| API 密钥泄漏 | 密钥仅在后端 Worker 环境变量/密钥服务，前端不可见 |
| Prompt 注入导致越权 | 上传/需求文字仅作为业务上下文，不可修改系统安全约束；产物仍经校验 |
| 生成恶意 JavaScript | 平台只运行白名单 `UISpec` 渲染器，不执行模型 JSX |
| 生成恶意 SQL | DDL 只作为文本产物导出，不连接执行目标数据库 |
| 敏感需求被日志保存 | 日志脱敏，原始模型请求可配置关闭或定期清理 |
| 过度消耗模型额度 | 用户限流、任务并发限制、token 预算、取消任务 |
| 导出文件越权下载 | 短期签名下载地址或 API 权限校验后流式下载 |

### 15.2 权限矩阵

| 操作 | Owner | Editor | Viewer | Admin |
| --- | ---: | ---: | ---: | ---: |
| 查看项目与产物 | 是 | 是 | 是 | 按审计权限 |
| 修改需求 | 是 | 是 | 否 | 否 |
| 发起生成/反馈应用 | 是 | 是 | 否 | 否 |
| 导出产物 | 是 | 是 | 可配置 | 否 |
| 管理成员 | 是 | 否 | 否 | 否 |
| 管理模板/模型配置 | 否 | 否 | 否 | 是 |

MVP 可以只实现 Owner，数据表和 API 结构预留扩展能力。

### 15.3 AI 数据安全声明

产品界面应明确提示：

- 不输入真实密码、证件号或未脱敏的企业机密数据。
- 需求内容可能发送至配置的模型服务用于生成。
- 导出代码和 DDL 需由开发者检查后才能用于真实系统。

---

## 16. 非功能需求

| 类别 | 指标/要求 | MVP 目标 |
| --- | --- | --- |
| 可用性 | 从需求输入到查看首批产物步骤清晰 | 新用户无需阅读帮助即可完成演示 |
| 性能 | 普通 API P95 响应 | < 500 ms（不含 AI 生成） |
| AI 任务体验 | 生成过程有进度反馈 | 2 秒内进入 queued/running 展示 |
| 生成耗时 | 简单示例完整生成 | 目标 < 120 秒，受模型服务影响 |
| 可靠性 | 节点失败可重试，任务可恢复 | 关键失败有日志和用户提示 |
| 一致性 | 蓝图和导出校验 | 阻断性校验必须全通过 |
| 可维护性 | 类型检查、格式检查和测试 | 合并前 CI 自动运行 |
| 可移植性 | 本地启动 | Docker Compose + 配置说明 |
| 可观测性 | 运行步骤、失败率、调用耗时 | 数据库存储基本指标 |
| 无障碍 | 键盘操作、标签、对比度 | 核心表单和导航满足基本要求 |

---

## 17. 测试与 AI 评测设计

### 17.1 测试金字塔

| 测试层 | 工具 | 重点 |
| --- | --- | --- |
| 后端单元测试 | Pytest | 蓝图校验、权限、版本服务、导出模板 |
| 前端单元/组件测试 | Vitest + Testing Library | 表单、状态展示、UISpec 渲染器 |
| API 集成测试 | Pytest + 测试数据库 | 项目/需求/任务/产物接口 |
| AI 节点契约测试 | Mock provider + fixture | 节点必须返回合法 schema |
| 生成产物校验测试 | OpenAPI parser、Mermaid smoke、JSON Schema | 输出是否可消费 |
| 端到端测试 | Playwright | 登录 -> 输入需求 -> 生成 -> 预览 -> 导出 |
| 安全测试 | API 权限测试、上传/输入边界 | 越权和敏感数据处理 |

### 17.2 必测用例

| 编号 | 测试用例 | 预期 |
| --- | --- | --- |
| T-001 | 未登录访问项目 API | 返回 401 |
| T-002 | 用户访问无权限项目 | 返回 403/404，不泄漏数据 |
| T-003 | 保存新需求版本 | 旧版本保持不变，新版本号递增 |
| T-004 | 模型返回缺失 `roles` 的蓝图 | 校验失败并进入修复/失败流程 |
| T-005 | 页面动作无 API 引用 | 质量校验报阻断错误 |
| T-006 | OpenAPI 含无法解析引用 | 产物不得标记 ready |
| T-007 | SSE 中途重连 | 页面仍能获取当前状态和后续事件 |
| T-008 | 重复点击生成按钮 | 幂等键阻止重复任务 |
| T-009 | 对历史版本提交反馈 | 影响分析明确基线，不覆盖当前版本 |
| T-010 | 导出 ZIP | 文件齐全，README 显示版本与警告 |

### 17.3 AI 黄金评测集

建立 `evaluation/cases`，至少准备 10 个固定需求：

| 类型 | 示例 | 关注点 |
| --- | --- | --- |
| 简单 CRUD | 图书借阅系统 | 基本实体、借阅状态 |
| 多角色 | 简历投递系统 | 权限、阶段流转 |
| 审批流程 | 请假审批系统 | 多级审批、驳回 |
| 工单状态 | IT 工单平台 | SLA、分配、状态历史 |
| 库存约束 | 仓库管理 | 库存不可为负、流水 |

每个案例保存人工期望检查项，而不是要求模型文字完全一致：

- 是否识别核心角色。
- 是否覆盖关键实体。
- 是否包含必须的业务规则。
- 是否生成合法 OpenAPI。
- 是否存在严重越权或数据泄漏设计。
- 第一次输出和反馈迭代后是否正确更新受影响项。

### 17.4 演示前验收测试

演示环境固定一份已知可成功的“校园招聘系统”输入；现场可输入另一份需求展示实时生成。这样即使模型服务临时不稳定，也可以展示历史版本、图形视图、diff 和导出成果。

---

## 18. 部署、运维与开发环境

### 18.1 本地开发架构

```text
Browser
  ├─ localhost:3000  -> Next.js frontend
  ├─ localhost:8000  -> FastAPI backend / docs
  ├─ localhost:5432  -> PostgreSQL
  ├─ localhost:6379  -> Redis
  └─ local exports/  -> 导出文件目录（开发模式）
```

### 18.2 环境变量

```dotenv
# web
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1

# api/worker
DATABASE_URL=postgresql+asyncpg://reqpilot:password@postgres:5432/reqpilot
REDIS_URL=redis://redis:6379/0
JWT_SECRET=replace-in-production
LLM_PROVIDER=chosen_provider
LLM_API_KEY=server-side-only
LLM_MODEL=chosen_model
EXPORT_STORAGE_MODE=local
EXPORT_LOCAL_DIR=./storage/exports
```

注意：示例 `.env.example` 只提交键名和占位符，真实密钥不进入 Git。

### 18.3 CI 流程

```mermaid
flowchart LR
    P[Push / Pull Request] --> L[Lint & Format Check]
    L --> T[Type Check]
    T --> U[Unit Tests]
    U --> I[API Integration Tests]
    I --> B[Build Frontend/Backend Image]
    B --> E[E2E Smoke Test - optional]
```

### 18.4 部署方案

| 场景 | 推荐方式 | 说明 |
| --- | --- | --- |
| 本机开发/答辩 | Docker Compose | 最低部署门槛，网络不佳时也可用历史产物演示 |
| 低成本线上 Demo | 云主机 + Docker Compose + HTTPS 反代 | 控制成本，便于维护 |
| 展示前端页面 | 前端平台部署 + 独立后端服务 | 后端必须保留长任务/队列能力 |
| 后续正式化 | 托管 PostgreSQL、Redis、对象存储和监控 | 不属于首版交付 |

---

## 19. 项目实施计划

### 19.1 12 周推荐计划

| 周次 | 工作内容 | 可验收成果 |
| ---: | --- | --- |
| 1 | 产品范围、技术验证、数据库草图、UI 线框 | 本设计文档、初始化仓库、原型草图 |
| 2 | 前后端脚手架、Docker、认证、项目 CRUD | 能注册登录和创建项目 |
| 3 | 需求编辑、版本表、项目概览 | 保存原始需求与版本 |
| 4 | LLM provider、Pydantic 蓝图 Schema、分析节点 | 输入示例得到结构化摘要/澄清 |
| 5 | 生成任务、Celery/Redis、事件进度展示 | 异步运行和状态 UI |
| 6 | 蓝图与用户故事生成、校验和展示 | 可查看故事/验收标准 |
| 7 | ER、表结构、Mermaid 预览 | 可视化数据设计 |
| 8 | OpenAPI 生成、解析校验、预览 | 查看/导出 API 文档 |
| 9 | UISpec、原型渲染、页面 Flow | 可点击原型 |
| 10 | 基础反馈重生成、版本 diff、Markdown/ZIP 导出 | 完成 P0 闭环 |
| 11 | 影响分析、局部重生成、质量评分增强 | P1 求职亮点 |
| 12 | 测试、部署、演示数据、README、录屏 | 可答辩/可投简历 |

### 19.2 最小可交付检查点

若时间非常紧，应优先保证以下链路真实可运行：

1. 登录与创建项目。
2. 输入需求并保存版本。
3. 一个结构化蓝图 Schema + 一次 AI 生成。
4. 用户故事、ER Mermaid、OpenAPI 和基于 UISpec 的页面预览。
5. 导出 Markdown。
6. 至少一个反馈后重新生成并展示 diff。

代码 ZIP、复杂协作和管理面板可以在主链路稳定后补充。

### 19.3 工作量与难点评估

| 模块 | 难度 | 风险 | 应对 |
| --- | ---: | --- | --- |
| CRUD/认证 | 中 | 权限遗漏 | 先写 API 权限测试 |
| AI 蓝图生成 | 高 | 输出不稳定 | 严格 schema、修复循环、固定演示样例 |
| 图形可视化 | 中 | 画布交互耗时 | MVP 先只读可视化 |
| OpenAPI | 中 | 引用错误 | 使用 parser 自动校验 |
| 安全原型渲染 | 高 | 动态组件复杂 | 限制组件白名单和交互类型 |
| 代码导出 | 高 | 文件不可运行 | 模板为主，AI 仅生成配置内容 |
| 版本与影响分析 | 高 | 依赖关系复杂 | 先维护显式 trace links |

---

## 20. 项目仓库规划

### 20.1 Monorepo 结构

```text
reqpilot/
├─ apps/
│  ├─ web/                       # Next.js 前端
│  └─ api/                       # FastAPI 后端
├─ workers/
│  └─ ai-worker/                 # Celery + LangGraph
├─ packages/
│  ├─ ui-spec/                   # UI Schema 定义/示例
│  └─ generated-template/        # Next.js 导出模板
├─ evaluation/
│  ├─ cases/                     # 黄金输入案例
│  └─ reports/                   # 评测输出
├─ docs/
│  ├─ product-design.md
│  ├─ architecture.md
│  └─ demo-script.md
├─ infra/
│  ├─ docker-compose.yml
│  └─ nginx/
├─ storage/                      # 本地开发导出目录，gitignore
├─ .github/workflows/
├─ .env.example
└─ README.md
```

### 20.2 Git 提交阶段建议

| 阶段 | 可展示提交主题 |
| --- | --- |
| 初始化 | `chore: scaffold web api worker and local infrastructure` |
| 平台基础 | `feat: add authenticated project and requirement version workflow` |
| AI 蓝图 | `feat: orchestrate validated requirement blueprint generation` |
| 设计产物 | `feat: derive stories er diagram and openapi from blueprint` |
| 原型 | `feat: render safe ui schema prototype and navigation canvas` |
| 迭代 | `feat: add feedback impact analysis and artifact version diff` |
| 交付 | `feat: export design package and generated frontend scaffold` |
| 质量 | `test: add golden-case evaluation and end-to-end demo coverage` |

---

## 21. 示例：校园招聘简历投递系统生成结果概要

### 21.1 示例输入

```text
我想设计一个面向校园招聘的简历投递平台。学生可以注册、维护一份简历、
查看企业职位并投递；HR 可以发布职位、查看投递并推进筛选、面试、录用或淘汰状态；
管理员审核企业资质。学生应能查看自己的投递进度，但不能查看其他人的信息。
首版不做在线笔试和即时聊天。
```

### 21.2 系统应识别的关键内容

| 类别 | 预期结构化结果 |
| --- | --- |
| 角色 | 求职者、HR、管理员 |
| 范围 | 企业认证、职位管理、简历维护、投递、流程状态 |
| 排除项 | 在线笔试、即时聊天 |
| 核心规则 | 重复投递限制、数据隔离、企业认证后发布职位、状态历史留痕 |
| 页面 | 职位列表/详情、简历编辑、我的投递、HR 职位管理、候选人看板、认证审核 |
| 核心实体 | User、CandidateProfile、Resume、Company、Job、Application、Interview、StageHistory |

### 21.3 示例业务流程

```mermaid
flowchart LR
    S[学生完善简历] --> J[浏览职位]
    J --> A[投递职位]
    A --> H[HR 筛选]
    H --> I[安排面试]
    I --> O{结果}
    O -- 录用 --> Offer[发出 Offer]
    O -- 不匹配 --> Reject[淘汰]
    A --> W[学生查看进度]
    H --> W
    I --> W
    Offer --> W
    Reject --> W
```

### 21.4 示例目标业务 ER 图

```mermaid
erDiagram
    USER ||--o| CANDIDATE_PROFILE : owns
    USER ||--o{ RESUME : creates
    COMPANY ||--o{ HR_MEMBER : includes
    COMPANY ||--o{ JOB : publishes
    CANDIDATE_PROFILE ||--o{ APPLICATION : submits
    JOB ||--o{ APPLICATION : receives
    RESUME ||--o{ APPLICATION : used_for
    APPLICATION ||--o{ INTERVIEW : schedules
    APPLICATION ||--o{ STAGE_HISTORY : records
    COMPANY ||--o{ COMPANY_VERIFICATION : applies
```

### 21.5 示例页面与 API 追踪

| 页面 | 角色 | 核心 API |
| --- | --- | --- |
| `/jobs` 职位列表 | 求职者/游客 | `GET /jobs` |
| `/jobs/{id}` 职位详情 | 求职者 | `GET /jobs/{id}`, `POST /applications` |
| `/profile/resume` 简历维护 | 求职者 | `GET/PUT /resumes/current` |
| `/applications` 我的投递 | 求职者 | `GET /me/applications` |
| `/hr/jobs` 职位管理 | HR | `POST/PATCH /hr/jobs` |
| `/hr/applications` 候选人看板 | HR | `GET /hr/applications`, `PATCH /hr/applications/{id}/stage` |
| `/admin/companies` 企业认证 | 管理员 | `GET/PATCH /admin/company-verifications/{id}` |

---

## 22. 求职展示与答辩策略

### 22.1 简历描述示例

> 设计并实现 ReqPilot，一套 AI 驱动的需求到原型生成平台：基于 FastAPI、Next.js、PostgreSQL 与异步任务编排，将自然语言需求转换为可版本化 `SolutionBlueprint`，并派生用户故事、ER 图、OpenAPI 与可交互页面原型；实现结构化校验、人工反馈迭代、产物 diff 和代码骨架导出，解决多产物生成的一致性与可追溯问题。

### 22.2 面试演示顺序（8 分钟）

| 时间 | 展示内容 | 要讲出的技术点 |
| ---: | --- | --- |
| 0:00-0:40 | 项目目的与痛点 | 不只是 Prompt Demo，解决一致性和可控性 |
| 0:40-1:30 | 输入招聘系统需求 | 需求版本、澄清、范围边界 |
| 1:30-2:30 | 运行流水线 | 异步任务、节点、Schema 校验、人工关卡 |
| 2:30-4:20 | 设计工作台 | 故事、ER、OpenAPI、UISpec 原型、追踪矩阵 |
| 4:20-5:20 | 输入反馈并查看 diff | P0 展示版本化；完成 P1 时补充影响分析与局部重生成 |
| 5:20-6:20 | 导出代码/文档 | 模板生成、安全边界 |
| 6:20-7:20 | 架构与数据表 | Next.js/FastAPI/Worker/PG/Redis |
| 7:20-8:00 | 测试与下一步 | 黄金评测集、部署和扩展方向 |

### 22.3 面试高频问题与回答重点

| 问题 | 回答重点 |
| --- | --- |
| 为什么不让模型一次生成所有文件？ | 通过蓝图作为中间表示，做引用校验、版本 diff 和局部重生成 |
| 如何保证生成结果靠谱？ | Schema、规则校验、OpenAPI 解析、白名单 UI、人工确认、黄金评测 |
| 为什么选 FastAPI？ | AI/结构化校验集中在 Python；API 与 Worker 边界清晰 |
| 生成代码会不会有安全风险？ | 预览不执行 AI 代码，仅渲染 UISpec；导出代码离线供用户检查 |
| 怎样控制费用和速度？ | 异步任务、按影响范围重生成、模型配置、token 记录和限额 |
| 你项目中最难的部分？ | 多产物一致性和可追溯，而非简单调用模型 |

---

## 23. 风险、取舍与后续扩展

### 23.1 主要风险与缓解

| 风险 | 后果 | 缓解措施 |
| --- | --- | --- |
| 生成范围过大 | 无法按期交付 | 锁定 P0 闭环，P1/P2 独立排期 |
| AI 输出不稳定 | 演示失败、产物矛盾 | Schema 校验、固定案例、缓存历史成果、重试 |
| 动态原型实现复杂 | 前端进度拖延 | 白名单 UI Schema，不做自由拖拽编辑首版 |
| 代码导出不可运行 | 求职展示减分 | 模板为主、构建 smoke test |
| 模型费用或服务不可用 | 无法现场演示 | Mock provider、预生成案例、运行记录回放 |
| 权限遗漏 | 隐私泄漏 | 所有资源查询加入成员校验和 API 测试 |

### 23.2 有价值的扩展方向

| 扩展 | 实现思路 | 简历提升点 |
| --- | --- | --- |
| PRD/PDF 导入 | 文档解析、需求分段、引用来源 | RAG/文档工程 |
| 行业模板知识库 | pgvector 检索规则和模板 | 检索增强生成 |
| 多模型评审 | 生成模型 + 审查模型评分 | AI 评测与质量控制 |
| Figma 风格高保真导出 | 增强设计 token 和组件库映射 | 前端/产品工程 |
| 后端代码骨架 | 根据 OpenAPI 生成 FastAPI controller mock | 全栈生成 |
| 团队评论审批 | 共享工作区、审阅流程、通知 | SaaS 工程 |

---

## 24. 验收标准与最终交付物

### 24.1 MVP 验收清单

| 编号 | 验收项 | 通过标准 |
| --- | --- | --- |
| A-001 | 项目与需求 | 登录用户能创建项目并保存至少两个需求版本 |
| A-002 | 蓝图 | 示例需求能够产出通过 Schema 校验的结构化蓝图 |
| A-003 | 用户故事 | 至少生成三个角色相关故事并带验收标准 |
| A-004 | 数据模型 | 能渲染 ER 图并展示字段说明 |
| A-005 | API | 能预览并下载可解析的 OpenAPI 文件 |
| A-006 | 原型 | 至少三类页面可在平台内点击预览 |
| A-007 | 任务体验 | 生成过程展示运行步骤、成功/失败和重试 |
| A-008 | 迭代 | 一条反馈可以生成新版本并展示变化 |
| A-009 | 导出 | 能导出设计 Markdown 包和前端骨架 |
| A-010 | 工程质量 | 有本地部署说明、核心测试和演示脚本 |

### 24.2 应提交的项目资产

| 资产 | 内容 |
| --- | --- |
| 源代码仓库 | 前端、后端、Worker、模板、基础设施配置 |
| 项目 README | 目标、截图、启动步骤、技术栈、架构图、演示账号 |
| 设计文档 | 本文档及后续实现变更说明 |
| API 文档 | ReqPilot 平台 API 的 OpenAPI |
| 示例输出 | 至少两个生成案例的导出包 |
| 测试证明 | 测试命令、CI 截图/结果、黄金评测结果 |
| 演示材料 | 3-8 分钟演示视频或答辩演示脚本 |
| 简历材料 | 精简项目描述、技术亮点和可访问演示地址 |

---

## 25. 开工决策清单

实现前应明确以下决定，避免开发中途反复改方向：

| 决策 | 推荐结论 |
| --- | --- |
| 首个案例 | 校园招聘简历投递系统 |
| P0 是否要求注册 | 是，展示真实权限边界 |
| P0 是否做人工确认 | 做一次范围确认和一次反馈迭代 |
| 后端框架 | FastAPI |
| AI 编排 | LangGraph；排期紧时可暂以 service pipeline 兼容替代 |
| 异步方式 | Celery + Redis |
| 产物主存储 | PostgreSQL JSONB；大文件导出放文件/对象存储 |
| 原型执行方式 | UISpec 白名单渲染，不执行模型代码 |
| 代码导出目标 | Next.js 前端 mock 项目骨架 |
| 部署形式 | Docker Compose 可本地一键运行，之后部署线上 Demo |
| 最大亮点 | 统一蓝图、全链路追踪、版本反馈、一致性校验 |

---

## 26. 结论

ReqPilot 的重点不是“让 AI 多写几份文档”，而是构建一个从模糊需求到可验证设计资产、再到可交互原型和代码起点的完整产品流程。对本科毕业项目而言，P0 范围已经覆盖前端、后端、数据库、异步任务、AI 结构化生成和基础迭代；完成 P1 的细粒度影响分析与局部重生成后，项目将具备明显区别于普通生成 Demo 的工程深度。

最合理的实现顺序是先落实 `SolutionBlueprint`、版本存储与校验规则，再逐步增加故事、ER、OpenAPI、UI 原型和代码导出。只要保持这个核心结构，项目即使按阶段完成，也能形成清晰、可展示且可以持续扩展的求职作品。

---

## 附录 A：官方技术资料核对范围

以下官方资料用于确认技术方向和能力边界。具体依赖版本应在项目初始化时锁定并记录在仓库中：

| 技术 | 核对重点 |
| --- | --- |
| Next.js 官方文档 | App Router、服务端与客户端组件、Route Handler |
| FastAPI 官方文档 | OpenAPI/JSON Schema 自动文档、OAuth2/JWT 示例、WebSocket |
| Pydantic 官方文档 | 模型校验和 JSON Schema 生成 |
| PostgreSQL 官方文档 | `jsonb` 存储和索引能力 |
| React Flow 官方文档 | 节点图与交互式流程画布 |
| Mermaid 官方文档 | Flowchart 与 Entity Relationship Diagram 语法 |
| Monaco Editor 官方仓库/文档 | 浏览器代码编辑器集成 |
| OpenAPI Specification | OpenAPI 3.1 结构与 Schema 描述规范 |
| LangGraph 官方文档 | Durable execution、persistence、human-in-the-loop |

## 附录 B：首期任务 Backlog

| Sprint | Story | 完成定义 |
| --- | --- | --- |
| S1 | 初始化 Monorepo、Compose 和登录项目页 | 本地可运行、数据库迁移成功、登录后见项目列表 |
| S1 | 创建项目与需求版本 | 能保存、读取和切换版本 |
| S2 | 定义 Pydantic 蓝图模型与 mock 数据 | 蓝图 fixture 可校验并展示 |
| S2 | 接入模型和需求分析节点 | 示例需求得到摘要与澄清问题 |
| S3 | Celery 运行与前端进度页 | 异步生成状态可观察、失败可重试 |
| S3 | 故事与 ER 产物 | 生成、存储、版本化、渲染 |
| S4 | OpenAPI 与解析验证 | YAML 可下载、预览和验证 |
| S4 | UISpec 原型渲染 | 支持关键白名单组件和页面跳转 |
| S5 | Markdown 与前端代码导出 | ZIP 可下载且模板构建通过 |
| S5 | 反馈、diff 与评测样例 | 完成一次真实迭代演示和端到端测试 |
