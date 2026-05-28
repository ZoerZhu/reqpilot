import type {
  ArtifactBundle,
  AuthSession,
  Confirmation,
  CreateProjectInput,
  ExportPackage,
  Feedback,
  FeedbackApplication,
  GenerationRun,
  ModelConfig,
  ModelConfigInput,
  ModelConfigTestResult,
  Paginated,
  Profile,
  ProfileUpdateInput,
  Project,
  ProjectUpdateInput,
  RequirementDiff,
  RequirementAnalysis,
  RequirementVersion,
  StartRunInput,
  UsageSummary,
  User,
} from "@/lib/api/contracts";

interface MockUser extends User {
  password?: string;
}

interface MockProject extends Project {
  ownerId?: string;
}

interface MockDatabase {
  users: MockUser[];
  projects: MockProject[];
  requirements: Record<string, RequirementVersion[]>;
  artifacts: Record<string, ArtifactBundle>;
  runs: Record<string, GenerationRun>;
  confirmations: Confirmation[];
  feedback: Feedback[];
  exports: ExportPackage[];
  profiles?: Record<string, Profile>;
  modelConfigs?: Record<string, ModelConfig>;
}

const STORAGE_KEY = "reqpilot.mock.database.v1";
const ACTIVE_USER_KEY = "reqpilot.mock.active-user.v1";
const mockProviders = [
  { id: "openai", name: "OpenAI", defaultModel: "gpt-4.1", defaultBaseUrl: "https://api.openai.com/v1" },
  { id: "claude", name: "Claude", defaultModel: "claude-sonnet-4", defaultBaseUrl: "https://api.anthropic.com/v1" },
  { id: "gemini", name: "Gemini", defaultModel: "gemini-2.5-pro", defaultBaseUrl: "https://generativelanguage.googleapis.com/v1beta/openai" },
  { id: "deepseek", name: "DeepSeek", defaultModel: "deepseek-chat", defaultBaseUrl: "https://api.deepseek.com/v1" },
  { id: "mimo", name: "MiMo", defaultModel: "mimo-v2", defaultBaseUrl: "https://api.mimo.run/v1" },
  { id: "doubao", name: "豆包", defaultModel: "doubao-seed-1.6", defaultBaseUrl: "https://ark.cn-beijing.volces.com/api/v3" },
  { id: "qwen", name: "Qwen", defaultModel: "qwen-plus", defaultBaseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1" },
  { id: "kimi", name: "Kimi", defaultModel: "moonshot-v1", defaultBaseUrl: "https://api.moonshot.cn/v1" },
  { id: "minimax", name: "MiniMax", defaultModel: "MiniMax-Text-01", defaultBaseUrl: "https://api.minimax.chat/v1" },
  { id: "custom", name: "自定义", defaultModel: "" },
];

const recruitmentRequirement =
  "我想设计一个面向校园招聘的简历投递平台。学生可以维护简历、浏览并投递职位；HR 发布职位并推进筛选、面试和录用状态；管理员审核企业资质。学生只能查看自己的投递进度。首版不做在线笔试和即时聊天。";

const now = () => new Date().toISOString();
const uid = (prefix: string) => `${prefix}_${globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)}`;
const pause = <T>(value: T) => new Promise<T>((resolve) => window.setTimeout(() => resolve(value), 140));

function buildArtifacts(projectId: string, name: string, versionNo = 2): ArtifactBundle {
  return {
    projectId,
    versionNo,
    blueprint: {
      projectName: name,
      problemStatement: "为校园招聘建立可追踪、权限隔离的职位投递与面试推进流程。",
      includedScope: ["企业认证", "职位管理", "简历维护", "职位投递", "阶段流转", "进度查看"],
      excludedScope: ["在线笔试", "即时聊天", "薪资结算"],
      assumptions: ["一个学生可维护一份当前简历", "企业认证后 HR 才能发布职位"],
      roles: [
        {
          id: "candidate",
          name: "求职者",
          permissions: ["resume.manage_own", "job.read", "application.create", "application.read_own"],
        },
        {
          id: "hr",
          name: "企业 HR",
          permissions: ["job.manage_company", "application.read_company", "application.stage_update"],
        },
        {
          id: "admin",
          name: "平台管理员",
          permissions: ["company.verify", "audit.read"],
        },
      ],
      entities: [
        { id: "user", name: "User", fields: ["id: uuid", "email: string", "role: enum"] },
        { id: "job", name: "Job", fields: ["id: uuid", "company_id: uuid", "status: enum"] },
        {
          id: "application",
          name: "Application",
          fields: ["id: uuid", "candidate_id: uuid", "job_id: uuid", "status: enum"],
        },
        { id: "stage_history", name: "StageHistory", fields: ["application_id: uuid", "from: enum", "to: enum"] },
      ],
      pages: [
        { id: "jobs", route: "/jobs", roles: ["candidate"], actions: ["job.list"] },
        { id: "job-detail", route: "/jobs/{id}", roles: ["candidate"], actions: ["application.create"] },
        {
          id: "hr-board",
          route: "/hr/applications",
          roles: ["hr"],
          actions: ["application.stage_update"],
        },
        {
          id: "verification",
          route: "/admin/companies",
          roles: ["admin"],
          actions: ["company.verify"],
        },
      ],
      warnings: ["需在后端确认同一职位的重复投递唯一约束", "状态推进需记录操作人及时间"],
    },
    stories: [
      {
        id: "US-CANDIDATE-003",
        module: "职位投递",
        role: "求职者",
        title: "提交职位申请",
        goal: "使用已创建的简历投递一个开放职位，以便进入招聘流程。",
        priority: "Must",
        pages: ["职位详情", "我的投递"],
        apis: ["POST /applications"],
        entities: ["Application", "Job", "Resume"],
        acceptanceCriteria: [
          "Given 职位开放且简历有效，When 用户确认投递，Then 创建投递记录并提示成功。",
          "Given 已投递同一职位，When 再次提交，Then 拒绝重复投递并说明原因。",
        ],
      },
      {
        id: "US-HR-004",
        module: "招聘流程",
        role: "企业 HR",
        title: "推进候选人阶段",
        goal: "在候选人看板推进筛选与面试状态，保持处理可追踪。",
        priority: "Must",
        pages: ["候选人看板"],
        apis: ["PATCH /hr/applications/{id}/stage"],
        entities: ["Application", "StageHistory"],
        acceptanceCriteria: [
          "Given HR 属于职位所属企业，When 更新阶段，Then 保存新状态与历史记录。",
          "Given HR 不属于该企业，When 更新阶段，Then 返回无权限错误。",
        ],
      },
      {
        id: "US-ADMIN-002",
        module: "企业治理",
        role: "平台管理员",
        title: "审核企业认证",
        goal: "审核企业资料后允许合规企业发布职位。",
        priority: "Must",
        pages: ["企业认证审核"],
        apis: ["PATCH /admin/company-verifications/{id}"],
        entities: ["Company", "CompanyVerification"],
        acceptanceCriteria: [
          "Given 企业提交认证材料，When 管理员通过审核，Then 企业获得职位发布资格。",
        ],
      },
    ],
    erDiagram: `erDiagram
    USER ||--o| CANDIDATE_PROFILE : owns
    USER ||--o{ RESUME : creates
    COMPANY ||--o{ JOB : publishes
    CANDIDATE_PROFILE ||--o{ APPLICATION : submits
    JOB ||--o{ APPLICATION : receives
    RESUME ||--o{ APPLICATION : used_for
    APPLICATION ||--o{ INTERVIEW : schedules
    APPLICATION ||--o{ STAGE_HISTORY : records
    COMPANY ||--o{ COMPANY_VERIFICATION : applies`,
    openapi: {
      title: `${name} Generated API`,
      version: "1.0.0",
      operations: [
        { method: "GET", path: "/jobs", summary: "查看开放职位", role: "candidate" },
        { method: "GET", path: "/jobs/{id}", summary: "查看职位详情", role: "candidate" },
        { method: "POST", path: "/applications", summary: "提交投递", role: "candidate" },
        { method: "GET", path: "/me/applications", summary: "查看我的进度", role: "candidate" },
        { method: "POST", path: "/hr/jobs", summary: "发布职位", role: "hr" },
        { method: "PATCH", path: "/hr/applications/{id}/stage", summary: "推进候选人阶段", role: "hr" },
        { method: "PATCH", path: "/admin/company-verifications/{id}", summary: "审核企业", role: "admin" },
      ],
      yaml: `openapi: 3.1.0
info:
  title: ${name} Generated API
  version: 1.0.0
paths:
  /jobs:
    get:
      summary: 查看开放职位
      responses:
        "200":
          description: 职位列表
  /applications:
    post:
      summary: 提交职位投递
      responses:
        "201":
          description: 已创建投递
        "409":
          description: 重复投递
  /hr/applications/{id}/stage:
    patch:
      summary: 推进招聘阶段
      responses:
        "200":
          description: 已记录阶段变化
  /admin/company-verifications/{id}:
    patch:
      summary: 审核企业认证
      responses:
        "200":
          description: 审核已保存`,
    },
    uiSpec: [
      {
        pageId: "job-list",
        route: "/jobs",
        title: "职位列表",
        roles: ["求职者"],
        components: [
          { type: "PageHeader", props: { title: "发现校招机会", subtitle: "共 42 个开放职位" } },
          { type: "StatCard", props: { label: "已收藏", value: "08" } },
          {
            type: "DataTable",
            props: {
              columns: ["职位", "城市", "经验", "状态"],
              rows: [
                ["前端工程师", "上海", "应届", "招聘中"],
                ["产品助理", "杭州", "应届", "招聘中"],
              ],
              dataSource: "GET /jobs",
            },
          },
          { type: "Button", props: { label: "查看职位详情", action: "navigate", target: "job-detail" } },
        ],
      },
      {
        pageId: "job-detail",
        route: "/jobs/{id}",
        title: "职位详情",
        roles: ["求职者"],
        components: [
          { type: "PageHeader", props: { title: "前端工程师", subtitle: "ReqPilot Labs / 上海" } },
          { type: "StatusBadge", props: { label: "招聘中", tone: "success" } },
          {
            type: "DetailPanel",
            props: { rows: [{ label: "职责", value: "构建高质量 Web 交互" }, { label: "学历", value: "本科及以上" }] },
          },
          { type: "Button", props: { label: "确认投递", action: "POST /applications", target: "my-applications" } },
        ],
      },
      {
        pageId: "my-applications",
        route: "/applications",
        title: "我的投递",
        roles: ["求职者"],
        components: [
          { type: "PageHeader", props: { title: "我的投递进度" } },
          {
            type: "DataTable",
            props: {
              columns: ["职位", "企业", "阶段", "更新时间"],
              rows: [["前端工程师", "ReqPilot Labs", "面试", "今天"]],
              dataSource: "GET /me/applications",
            },
          },
        ],
      },
      {
        pageId: "hr-board",
        route: "/hr/applications",
        title: "候选人看板",
        roles: ["企业 HR"],
        components: [
          { type: "PageHeader", props: { title: "候选人进度" } },
          {
            type: "KanbanBoard",
            props: {
              dataSource: "GET /hr/applications",
              columns: [
                { name: "筛选", cards: ["林同学", "陈同学"] },
                { name: "面试", cards: ["周同学"] },
                { name: "Offer", cards: ["唐同学"] },
              ],
            },
          },
        ],
      },
    ],
    codeFiles: [
      {
        path: "app/jobs/page.tsx",
        language: "typescript",
        content: `import { getJobs } from "@/lib/api-client";

export default async function JobsPage() {
  const jobs = await getJobs();

  return (
    <main>
      <h1>开放职位</h1>
      {jobs.map((job) => (
        <a key={job.id} href={\`/jobs/\${job.id}\`}>{job.title}</a>
      ))}
    </main>
  );
}`,
      },
      {
        path: "lib/api-client.ts",
        language: "typescript",
        content: `const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api";

export async function createApplication(jobId: string, resumeId: string) {
  const response = await fetch(\`\${API_BASE}/applications\`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobId, resumeId }),
  });
  if (!response.ok) throw new Error("Unable to submit application");
  return response.json();
}`,
      },
      {
        path: "app/hr/applications/page.tsx",
        language: "typescript",
        content: `export default function CandidateBoardPage() {
  return <section aria-label="candidate board">Generated kanban board</section>;
}`,
      },
    ],
    traceLinks: [
      {
        story: "US-CANDIDATE-003 提交职位申请",
        pages: ["职位详情", "我的投递"],
        api: "POST /applications",
        entities: ["Application", "Job", "Resume"],
        test: "重复投递拒绝；关闭职位拒绝",
      },
      {
        story: "US-HR-004 推进候选人阶段",
        pages: ["候选人看板"],
        api: "PATCH /hr/applications/{id}/stage",
        entities: ["Application", "StageHistory"],
        test: "非所属企业 HR 禁止操作",
      },
      {
        story: "US-ADMIN-002 审核企业认证",
        pages: ["企业认证审核"],
        api: "PATCH /admin/company-verifications/{id}",
        entities: ["CompanyVerification"],
        test: "只有管理员可审批",
      },
    ],
  };
}

function seedDatabase(): MockDatabase {
  const projectId = "project_demo";
  const requirementV1: RequirementVersion = {
    id: "reqv_demo_1",
    projectId,
    versionNo: 1,
    rawRequirement: recruitmentRequirement,
    createdAt: "2026-05-18T08:20:00.000Z",
  };
  const requirementV2: RequirementVersion = {
    id: "reqv_demo_2",
    projectId,
    versionNo: 2,
    rawRequirement: `${recruitmentRequirement}\n补充：所有候选人阶段变化必须保留操作历史。`,
    parentVersionId: requirementV1.id,
    createdAt: "2026-05-22T10:40:00.000Z",
  };
  const successfulRun: GenerationRun = {
    id: "run_demo",
    projectId,
    requirementVersionId: requirementV2.id,
    runType: "revision",
    status: "succeeded",
    progress: 100,
    qualityScore: 96,
    eventsUrl: "/api/v1/generation-runs/run_demo/events",
    createdAt: "2026-05-22T10:42:00.000Z",
    completedAt: "2026-05-22T10:43:18.000Z",
    steps: makeSteps().map((step) => ({ ...step, status: "succeeded", progress: 100, durationMs: 1200 })),
  };
  return {
    users: [{ id: "user_demo", email: "student@reqpilot.dev", displayName: "毕业设计工作台", password: "demo1234" }],
    projects: [
      {
        id: projectId,
        ownerId: "user_demo",
        name: "校园招聘简历投递系统",
        scenario: "校园招聘",
        objective: "打通校招职位发布、投递与进度跟踪。",
        targetUsers: "学生、企业 HR、平台管理员",
        coreFeatures: "职位发布\n简历投递\n面试阶段管理",
        permissionNotes: "学生只读取个人投递记录",
        constraints: "保留状态变更历史",
        excludedScope: "在线笔试\n即时聊天",
        technicalPreferences: "Next.js + FastAPI",
        status: "ready",
        currentRequirementVersionId: requirementV2.id,
        completeness: 92,
        qualityScore: 96,
        artifactCount: 6,
        updatedAt: "2026-05-22T10:43:18.000Z",
      },
      {
        id: "project_ticket",
        ownerId: "user_demo",
        name: "企业内部工单平台",
        scenario: "工单管理",
        objective: "",
        targetUsers: "",
        coreFeatures: "",
        permissionNotes: "",
        constraints: "",
        excludedScope: "",
        technicalPreferences: "",
        status: "draft",
        completeness: 46,
        artifactCount: 0,
        updatedAt: "2026-05-20T04:12:00.000Z",
      },
    ],
    requirements: { [projectId]: [requirementV1, requirementV2], project_ticket: [] },
    artifacts: { [projectId]: buildArtifacts(projectId, "校园招聘简历投递系统") },
    runs: { [successfulRun.id]: successfulRun },
    confirmations: [],
    feedback: [
      {
        id: "feedback_demo",
        projectId,
        content: "候选人状态变化需要保留完整操作历史。",
        baselineVersionNo: 1,
        status: "applied",
        createdAt: "2026-05-22T10:40:00.000Z",
        changes: ["新增 StageHistory 实体", "补充阶段推进审计规则", "看板 API 关联历史记录"],
      },
    ],
    exports: [],
    profiles: {
      user_demo: {
        user: { id: "user_demo", email: "student@reqpilot.dev", displayName: "毕业设计工作台" },
        headline: "产品与全栈设计者",
        organization: "个人工作空间",
        bio: "使用 ReqPilot 将需求沉淀为可验证设计资产。",
        avatarUrl: "",
        githubUrl: "",
        websiteUrl: "",
        location: "",
      },
    },
    modelConfigs: {
      user_demo: {
        providers: mockProviders,
        provider: "openai",
        model: "gpt-4.1",
        baseUrl: "https://api.openai.com/v1",
        hasApiKey: false,
      },
    },
  };
}

function makeSteps() {
  return [
    { id: "analysis", label: "需求分析", stepType: "requirement_analysis", status: "pending" as const, progress: 0, detail: "提取角色、范围与规则" },
    { id: "blueprint", label: "统一蓝图", stepType: "blueprint_generation", status: "pending" as const, progress: 0, detail: "构建 SolutionBlueprint" },
    { id: "validation", label: "一致性校验", stepType: "validation", status: "pending" as const, progress: 0, detail: "检查追踪关系和 Schema" },
    { id: "artifacts", label: "设计产物", stepType: "artifact_generation", status: "pending" as const, progress: 0, detail: "派生故事、ER、OpenAPI 与 UISpec" },
    { id: "scaffold", label: "代码骨架", stepType: "frontend_scaffold", status: "pending" as const, progress: 0, detail: "基于模板生成前端骨架" },
  ];
}

function readDatabase() {
  if (typeof window === "undefined") return seedDatabase();
  const serialized = window.localStorage.getItem(STORAGE_KEY);
  if (!serialized) {
    const seeded = seedDatabase();
    writeDatabase(seeded);
    return seeded;
  }
  const db = JSON.parse(serialized) as MockDatabase;
  db.projects.forEach((project) => {
    project.ownerId ??= "user_demo";
  });
  db.profiles ??= {};
  db.modelConfigs ??= {};
  return db;
}

function writeDatabase(db: MockDatabase) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  }
}

function activeUserId() {
  return typeof window === "undefined" ? "user_demo" : (window.localStorage.getItem(ACTIVE_USER_KEY) ?? "user_demo");
}

function setActiveUserId(userId?: string) {
  if (typeof window === "undefined") return;
  if (userId) window.localStorage.setItem(ACTIVE_USER_KEY, userId);
  else window.localStorage.removeItem(ACTIVE_USER_KEY);
}

function findProject(db: MockDatabase, projectId: string) {
  const project = db.projects.find((item) => item.id === projectId && item.ownerId === activeUserId());
  if (!project) throw new Error("项目不存在或无权访问");
  project.requirementVersionCount = db.requirements[project.id]?.length ?? 0;
  return project;
}

function enrichRequirement(version: RequirementVersion, project: Project): RequirementVersion {
  return {
    ...version,
    completeness: version.completeness ?? Math.min(92, Math.max(38, Math.round(version.rawRequirement.length / 3))),
    wordCount: version.rawRequirement.trim().length,
    isCurrent: version.id === project.currentRequirementVersionId,
  };
}

function updateSimulatedRun(db: MockDatabase, runId: string) {
  const run = db.runs[runId];
  if (!run || run.status === "succeeded" || run.status === "failed") return run;
  const elapsed = Date.now() - new Date(run.createdAt).getTime();
  const completeCount = Math.min(run.steps.length, Math.floor(elapsed / 900));
  run.steps = run.steps.map((step, index) => {
    if (index < completeCount) return { ...step, status: "succeeded", progress: 100, durationMs: 860 };
    if (index === completeCount) return { ...step, status: "running", progress: 54 };
    return step;
  });
  run.status = elapsed < 500 ? "queued" : "running";
  run.progress = Math.min(98, Math.round((completeCount / run.steps.length) * 100 + (elapsed < 500 ? 2 : 8)));
  if (completeCount === run.steps.length) {
    run.status = "succeeded";
    run.progress = 100;
    run.qualityScore = 94;
    run.completedAt = now();
    const project = findProject(db, run.projectId);
    project.status = "ready";
    project.qualityScore = run.qualityScore;
    project.artifactCount = 6;
    project.updatedAt = now();
  }
  writeDatabase(db);
  return run;
}

export const mockApi = {
  mode: "mock" as const,
  auth: {
    async login(email: string, password: string): Promise<AuthSession> {
      const db = readDatabase();
      const user = db.users.find((entry) => entry.email === email);
      if (!user) throw new Error("邮箱或密码错误。");
      if (!user.password && email === "student@reqpilot.dev") user.password = "demo1234";
      if (user.password !== password) throw new Error("邮箱或密码错误。");
      writeDatabase(db);
      setActiveUserId(user.id);
      return pause({ accessToken: "mock-session-token", user });
    },
    async register(displayName: string, email: string, password: string): Promise<AuthSession> {
      const db = readDatabase();
      if (db.users.some((entry) => entry.email === email)) {
        throw new Error("该邮箱已注册，请直接登录。");
      }
      const user = { id: uid("user"), email, displayName, password };
      db.users.push(user);
      db.profiles ??= {};
      db.profiles[user.id] = { user, headline: "", organization: "", bio: "", avatarUrl: "", githubUrl: "", websiteUrl: "", location: "" };
      writeDatabase(db);
      setActiveUserId(user.id);
      return pause({ accessToken: "mock-session-token", user });
    },
    async me(): Promise<User> {
      throw new Error("Mock identity is restored from local state.");
    },
    async refresh(): Promise<AuthSession> {
      throw new Error("Mock sessions do not require refresh.");
    },
    async logout() {
      setActiveUserId();
      return pause({ message: "已安全退出。" });
    },
  },
  account: {
    async profile(): Promise<Profile> {
      const db = readDatabase();
      const user = db.users.find((item) => item.id === activeUserId()) ?? db.users[0];
      return pause(db.profiles?.[user.id] ?? {
        user,
        headline: "",
        organization: "",
        bio: "",
        avatarUrl: "",
        githubUrl: "",
        websiteUrl: "",
        location: "",
      });
    },
    async updateProfile(input: ProfileUpdateInput): Promise<Profile> {
      const db = readDatabase();
      const user = db.users.find((item) => item.id === activeUserId()) ?? db.users[0];
      user.displayName = input.displayName;
      db.profiles ??= {};
      db.profiles[user.id] = { user, headline: input.headline, organization: input.organization, bio: input.bio, avatarUrl: input.avatarUrl, githubUrl: input.githubUrl, websiteUrl: input.websiteUrl, location: input.location };
      writeDatabase(db);
      return pause(db.profiles[user.id]);
    },
    async modelConfig(): Promise<ModelConfig> {
      const db = readDatabase();
      return pause(db.modelConfigs?.[activeUserId()] ?? {
        providers: mockProviders,
        provider: "openai",
        model: "gpt-4.1",
        baseUrl: "https://api.openai.com/v1",
        hasApiKey: false,
      });
    },
    async updateModelConfig(input: ModelConfigInput): Promise<ModelConfig> {
      const db = readDatabase();
      const previous = db.modelConfigs?.[activeUserId()];
      db.modelConfigs ??= {};
      db.modelConfigs[activeUserId()] = {
        providers: mockProviders,
        provider: input.provider,
        model: input.model,
        baseUrl: input.baseUrl,
        hasApiKey: Boolean(input.apiKey) || Boolean(previous?.hasApiKey),
        apiKeyPreview: input.apiKey ? `****${input.apiKey.slice(-4)}` : previous?.apiKeyPreview,
      };
      writeDatabase(db);
      return pause(db.modelConfigs[activeUserId()]);
    },
    async testModelConfig(): Promise<ModelConfigTestResult> {
      const config = await mockApi.account.modelConfig();
      return pause({
        provider: config.provider,
        model: config.model,
        latencyMs: 12,
        inputTokens: 8,
        outputTokens: 10,
        fallbackUsed: !config.hasApiKey,
        message: config.hasApiKey ? "配置已通过本地网关校验，可用于 Agent 调用。" : "未保存 API Key，将使用本地确定性结果进行开发演示。",
      });
    },
    async usage(): Promise<UsageSummary> {
      return pause({
        totalCalls: 128,
        inputTokens: 184320,
        outputTokens: 58210,
        cachedInputTokens: 71680,
        reasoningTokens: 12490,
        totalTokens: 255020,
        cacheHitRate: 38.9,
        averageLatencyMs: 1820,
        estimatedCostUsd: 2.84,
        successRate: 98.4,
        daily: [
          { label: "05-20", totalTokens: 21200, calls: 14 },
          { label: "05-21", totalTokens: 43800, calls: 22 },
          { label: "05-22", totalTokens: 31020, calls: 18 },
          { label: "05-23", totalTokens: 59200, calls: 29 },
          { label: "05-24", totalTokens: 50400, calls: 24 },
          { label: "05-25", totalTokens: 28600, calls: 13 },
          { label: "05-26", totalTokens: 20800, calls: 8 },
        ],
        byProvider: [{ provider: "openai", totalTokens: 255020, calls: 128, costEstimate: 2.84 }],
        byModel: [
          {
            model: "gpt-4.1",
            totalTokens: 162800,
            calls: 82,
            costEstimate: 1.92,
            cacheHitRate: 42.1,
            successRate: 98.8,
            averageLatencyMs: 1720,
            inputTokens: 112400,
            outputTokens: 38100,
            cachedInputTokens: 47400,
            reasoningTokens: 7300,
            daily: [
              { label: "05-20", totalTokens: 14600, calls: 9 },
              { label: "05-21", totalTokens: 28200, calls: 14 },
              { label: "05-22", totalTokens: 19600, calls: 11 },
              { label: "05-23", totalTokens: 38800, calls: 19 },
              { label: "05-24", totalTokens: 32100, calls: 16 },
              { label: "05-25", totalTokens: 18000, calls: 8 },
              { label: "05-26", totalTokens: 11500, calls: 5 },
            ],
          },
          {
            model: "claude-sonnet-4",
            totalTokens: 92220,
            calls: 46,
            costEstimate: 0.92,
            cacheHitRate: 32.6,
            successRate: 97.8,
            averageLatencyMs: 1960,
            inputTokens: 71920,
            outputTokens: 20110,
            cachedInputTokens: 24280,
            reasoningTokens: 5190,
            daily: [
              { label: "05-20", totalTokens: 6600, calls: 5 },
              { label: "05-21", totalTokens: 15600, calls: 8 },
              { label: "05-22", totalTokens: 11420, calls: 7 },
              { label: "05-23", totalTokens: 20400, calls: 10 },
              { label: "05-24", totalTokens: 18300, calls: 8 },
              { label: "05-25", totalTokens: 10600, calls: 5 },
              { label: "05-26", totalTokens: 9300, calls: 3 },
            ],
          },
        ],
      });
    },
  },
  projects: {
    async list(): Promise<Paginated<Project>> {
      const db = readDatabase();
      const items = db.projects
        .filter((project) => project.ownerId === activeUserId() && project.status !== "archived")
        .map((project) => ({ ...project, requirementVersionCount: db.requirements[project.id]?.length ?? 0 }))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      return pause({ items, page: 1, pageSize: 20, total: items.length });
    },
    async get(projectId: string) {
      return pause(findProject(readDatabase(), projectId));
    },
    async create(input: CreateProjectInput) {
      const db = readDatabase();
      const project: MockProject = {
        id: uid("project"),
        ownerId: activeUserId(),
        name: input.name,
        scenario: input.scenario,
        objective: input.objective,
        targetUsers: input.targetUsers,
        coreFeatures: input.coreFeatures,
        permissionNotes: input.permissionNotes,
        constraints: input.constraints,
        excludedScope: input.excludedScope,
        technicalPreferences: input.technicalPreferences,
        status: "draft",
        completeness: Math.min(82, Math.max(38, Math.round(input.rawRequirement.length / 3))),
        artifactCount: 0,
        updatedAt: now(),
      };
      db.projects.unshift(project);
      const requirement: RequirementVersion = {
        id: uid("reqv"),
        projectId: project.id,
        rawRequirement: input.rawRequirement,
        versionNo: 1,
        createdAt: now(),
      };
      project.currentRequirementVersionId = requirement.id;
      db.requirements[project.id] = [requirement];
      writeDatabase(db);
      return pause(project);
    },
    async update(projectId: string, update: ProjectUpdateInput) {
      const db = readDatabase();
      const project = Object.assign(findProject(db, projectId), update, { updatedAt: now() });
      writeDatabase(db);
      return pause(project);
    },
  },
  requirements: {
    async list(projectId: string) {
      const db = readDatabase();
      const project = findProject(db, projectId);
      return pause((db.requirements[projectId] ?? []).map((version) => enrichRequirement(version, project)));
    },
    async get(projectId: string, requirementVersionId: string) {
      const db = readDatabase();
      const project = findProject(db, projectId);
      const version = (db.requirements[projectId] ?? []).find((entry) => entry.id === requirementVersionId);
      if (!version) throw new Error("需求版本不存在");
      return pause(enrichRequirement(version, project));
    },
    async create(projectId: string, rawRequirement: string) {
      const db = readDatabase();
      const project = findProject(db, projectId);
      const existing = db.requirements[projectId] ?? [];
      const requirement: RequirementVersion = {
        id: uid("reqv"),
        projectId,
        rawRequirement,
        versionNo: existing.length + 1,
        parentVersionId: existing.at(-1)?.id,
        createdAt: now(),
      };
      db.requirements[projectId] = [...existing, requirement];
      project.currentRequirementVersionId = requirement.id;
      project.completeness = Math.min(82, Math.max(38, Math.round(rawRequirement.length / 3)));
      project.updatedAt = now();
      writeDatabase(db);
      return pause(enrichRequirement(requirement, project));
    },
    async activate(projectId: string, requirementVersionId: string) {
      const db = readDatabase();
      const project = findProject(db, projectId);
      const exists = (db.requirements[projectId] ?? []).some((entry) => entry.id === requirementVersionId);
      if (!exists) throw new Error("需求版本不存在");
      project.currentRequirementVersionId = requirementVersionId;
      project.updatedAt = now();
      writeDatabase(db);
      return pause(project);
    },
    async diff(projectId: string, fromVersionId: string, toVersionId: string): Promise<RequirementDiff> {
      const versions = readDatabase().requirements[projectId] ?? [];
      const before = versions.find((entry) => entry.id === fromVersionId);
      const after = versions.find((entry) => entry.id === toVersionId);
      if (!before || !after) throw new Error("需求版本不存在");
      const beforeLines = before.rawRequirement.split("\n").filter(Boolean);
      const afterLines = after.rawRequirement.split("\n").filter(Boolean);
      return pause({
        fromVersionId,
        toVersionId,
        fromVersionNo: before.versionNo,
        toVersionNo: after.versionNo,
        addedLines: afterLines.filter((line) => !beforeLines.includes(line)).slice(0, 20),
        removedLines: beforeLines.filter((line) => !afterLines.includes(line)).slice(0, 20),
        unchangedRatio: before.rawRequirement === after.rawRequirement ? 1 : 0.72,
      });
    },
    async analyze(projectId: string, requirementVersionId: string): Promise<RequirementAnalysis> {
      const db = readDatabase();
      const requirement = (db.requirements[projectId] ?? []).find((entry) => entry.id === requirementVersionId);
      if (!requirement) throw new Error("请先保存一个需求版本");
      return pause({
        requirementVersionId,
        summary: "构建面向校招的职位发布、投递、阶段流转与企业认证平台，并确保角色数据隔离。",
        roles: ["求职者", "企业 HR", "平台管理员"],
        includedScope: ["简历维护", "职位发布", "投递与进度", "企业认证"],
        excludedScope: ["在线笔试", "即时聊天"],
        assumptions: ["HR 只访问所属企业数据"],
        completeness: requirement.rawRequirement.length > 80 ? 84 : 58,
        questions: [
          { id: "withdrawal", question: "投递后求职者是否允许撤回？", reason: "影响状态枚举与接口动作" },
          { id: "verification", question: "企业是否必须认证通过后才能发布职位？", reason: "影响权限和审批流程" },
        ],
      });
    },
  },
  confirmations: {
    async create(projectId: string, requirementVersionId: string, answers: Record<string, string>) {
      const db = readDatabase();
      const confirmation: Confirmation = {
        id: uid("confirmation"),
        projectId,
        requirementVersionId,
        gate: "scope_confirmation",
        answers,
        confirmedAt: now(),
      };
      db.confirmations.push(confirmation);
      writeDatabase(db);
      return pause(confirmation);
    },
  },
  runs: {
    async start(projectId: string, input: StartRunInput) {
      const db = readDatabase();
      const project = findProject(db, projectId);
      const run: GenerationRun = {
        id: uid("run"),
        projectId,
        requirementVersionId: input.requirementVersionId,
        runType: "full",
        status: "queued",
        progress: 2,
        eventsUrl: `/api/v1/generation-runs/pending/events`,
        createdAt: now(),
        steps: makeSteps(),
      };
      run.eventsUrl = `/api/v1/generation-runs/${run.id}/events`;
      db.runs[run.id] = run;
      db.artifacts[projectId] = buildArtifacts(projectId, project.name, (db.requirements[projectId] ?? []).length);
      project.status = "generating";
      project.updatedAt = now();
      writeDatabase(db);
      return pause(run);
    },
    async get(runId: string) {
      const db = readDatabase();
      const run = updateSimulatedRun(db, runId);
      if (!run) throw new Error("运行记录不存在");
      return pause(run);
    },
    async retry(runId: string) {
      const db = readDatabase();
      const previous = db.runs[runId];
      if (!previous) throw new Error("运行记录不存在");
      previous.status = "queued";
      previous.progress = 2;
      previous.createdAt = now();
      previous.steps = makeSteps();
      writeDatabase(db);
      return pause(previous);
    },
  },
  artifacts: {
    async getBundle(projectId: string) {
      const bundle = readDatabase().artifacts[projectId];
      if (!bundle) throw new Error("此项目尚未生成设计产物");
      return pause(bundle);
    },
  },
  feedback: {
    async list(projectId: string) {
      return pause(readDatabase().feedback.filter((entry) => entry.projectId === projectId));
    },
    async create(projectId: string, content: string, baselineVersionNo: number) {
      const db = readDatabase();
      const feedback: Feedback = {
        id: uid("feedback"),
        projectId,
        content,
        baselineVersionNo,
        status: "submitted",
        createdAt: now(),
        changes: ["将反馈加入下一次蓝图重生成上下文", "重新校验受影响页面动作和 API 引用"],
      };
      db.feedback.unshift(feedback);
      writeDatabase(db);
      return pause(feedback);
    },
    async apply(feedbackId: string): Promise<FeedbackApplication> {
      const db = readDatabase();
      const feedback = db.feedback.find((entry) => entry.id === feedbackId);
      if (!feedback) throw new Error("反馈不存在");
      feedback.status = "applied";
      const project = findProject(db, feedback.projectId);
      const history = db.requirements[project.id] ?? [];
      const baseline = history.at(-1);
      if (!baseline) throw new Error("项目缺少可迭代的需求基线");
      const revision: RequirementVersion = {
        id: uid("reqv"),
        projectId: project.id,
        versionNo: baseline.versionNo + 1,
        rawRequirement: `${baseline.rawRequirement}\n反馈迭代：${feedback.content}`,
        parentVersionId: baseline.id,
        createdAt: now(),
      };
      db.requirements[project.id] = [...history, revision];
      project.currentRequirementVersionId = revision.id;
      project.status = "generating";
      project.updatedAt = now();
      const previousArtifactVersion = db.artifacts[project.id]?.versionNo ?? baseline.versionNo;
      db.artifacts[project.id] = buildArtifacts(project.id, project.name, previousArtifactVersion + 1);
      const run: GenerationRun = {
        id: uid("run"),
        projectId: project.id,
        requirementVersionId: revision.id,
        runType: "revision",
        status: "queued",
        progress: 2,
        eventsUrl: "",
        createdAt: now(),
        steps: makeSteps(),
      };
      run.eventsUrl = `/api/v1/generation-runs/${run.id}/events`;
      db.runs[run.id] = run;
      writeDatabase(db);
      return pause({ feedback, run });
    },
  },
  exports: {
    async create(projectId: string, format: ExportPackage["format"], versionNo: number) {
      const db = readDatabase();
      const project = findProject(db, projectId);
      const extension = format === "design_markdown" ? "md" : "zip";
      const fileName = `${project.name.replaceAll(" ", "-")}-v${versionNo}.${extension}`;
      let downloadUrl: string;
      if (format === "design_markdown") {
        const report = `# ${project.name}\n\nReqPilot design export v${versionNo}.\n\n## Generated Assets\n\n- SolutionBlueprint\n- User stories and traceability\n- ER diagram and OpenAPI\n- UISpec prototype\n`;
        downloadUrl = `data:text/markdown;charset=utf-8,${encodeURIComponent(report)}`;
      } else {
        const JSZip = (await import("jszip")).default;
        const zip = new JSZip();
        zip.file("README.md", `# ${project.name}\n\nGenerated Next.js scaffold from ReqPilot v${versionNo}.`);
        const files = db.artifacts[projectId]?.codeFiles ?? [];
        files.forEach((file) => zip.file(`generated-next-app/${file.path}`, file.content));
        downloadUrl = URL.createObjectURL(await zip.generateAsync({ type: "blob" }));
      }
      const item: ExportPackage = {
        id: uid("export"),
        projectId,
        format,
        versionNo,
        status: "ready",
        fileName,
        downloadUrl,
        createdAt: now(),
      };
      db.exports.unshift(item);
      writeDatabase(db);
      return pause(item);
    },
  },
};

export { recruitmentRequirement };
