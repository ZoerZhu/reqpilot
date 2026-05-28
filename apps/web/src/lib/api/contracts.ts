export type ProjectStatus = "draft" | "generating" | "ready" | "iterating" | "archived";

export type RunStatus =
  | "queued"
  | "running"
  | "awaiting_confirmation"
  | "partially_completed"
  | "succeeded"
  | "failed"
  | "cancelled";

export type StepStatus = "pending" | "running" | "succeeded" | "failed" | "waiting";

export type ArtifactType =
  | "requirement_summary"
  | "blueprint"
  | "user_stories"
  | "er_diagram"
  | "schema_design"
  | "openapi"
  | "ui_spec"
  | "prototype_tree"
  | "frontend_scaffold"
  | "design_markdown";

export interface User {
  id: string;
  email: string;
  displayName: string;
}

export interface AuthSession {
  accessToken?: string;
  accessExpiresAt?: string;
  user: User;
}

export interface Project {
  id: string;
  name: string;
  scenario: string;
  objective: string;
  targetUsers: string;
  coreFeatures: string;
  permissionNotes: string;
  constraints: string;
  excludedScope: string;
  technicalPreferences: string;
  status: ProjectStatus;
  currentRequirementVersionId?: string;
  completeness: number;
  qualityScore?: number;
  artifactCount: number;
  requirementVersionCount?: number;
  createdAt?: string;
  updatedAt: string;
}

export interface RequirementVersion {
  id: string;
  projectId: string;
  versionNo: number;
  rawRequirement: string;
  parentVersionId?: string;
  completeness?: number;
  wordCount?: number;
  isCurrent?: boolean;
  createdAt: string;
}

export interface RequirementDiff {
  fromVersionId: string;
  toVersionId: string;
  fromVersionNo: number;
  toVersionNo: number;
  addedLines: string[];
  removedLines: string[];
  unchangedRatio: number;
}

export interface ClarificationQuestion {
  id: string;
  question: string;
  reason: string;
}

export interface RequirementAnalysis {
  requirementVersionId: string;
  summary: string;
  roles: string[];
  includedScope: string[];
  excludedScope: string[];
  assumptions: string[];
  completeness: number;
  questions: ClarificationQuestion[];
}

export interface Confirmation {
  id: string;
  projectId: string;
  gate: "scope_confirmation" | "export_confirmation";
  requirementVersionId: string;
  answers: Record<string, string>;
  confirmedAt: string;
}

export interface RunStep {
  id: string;
  label: string;
  stepType: string;
  status: StepStatus;
  progress: number;
  durationMs?: number;
  detail: string;
}

export interface GenerationRun {
  id: string;
  projectId: string;
  requirementVersionId: string;
  runType: "full" | "revision";
  status: RunStatus;
  progress: number;
  qualityScore?: number;
  eventsUrl: string;
  createdAt: string;
  completedAt?: string;
  steps: RunStep[];
}

export interface BlueprintRole {
  id: string;
  name: string;
  permissions: string[];
}

export interface BlueprintEntity {
  id: string;
  name: string;
  fields: string[];
}

export interface BlueprintPage {
  id: string;
  route: string;
  roles: string[];
  actions: string[];
}

export interface Blueprint {
  projectName: string;
  problemStatement: string;
  includedScope: string[];
  excludedScope: string[];
  assumptions: string[];
  roles: BlueprintRole[];
  entities: BlueprintEntity[];
  pages: BlueprintPage[];
  warnings: string[];
}

export interface UserStory {
  id: string;
  module: string;
  role: string;
  title: string;
  goal: string;
  priority: "Must" | "Should" | "Could";
  pages: string[];
  apis: string[];
  entities: string[];
  acceptanceCriteria: string[];
}

export interface ApiOperation {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  summary: string;
  role: string;
}

export interface GeneratedOpenApi {
  title: string;
  version: string;
  operations: ApiOperation[];
  yaml: string;
}

export type UiComponent =
  | { type: "PageHeader"; props: { title: string; subtitle?: string } }
  | { type: "StatCard"; props: { label: string; value: string } }
  | { type: "DataTable"; props: { columns: string[]; rows: string[][]; dataSource: string } }
  | { type: "Form"; props: { fields: string[]; submitLabel: string; action: string } }
  | { type: "StatusBadge"; props: { label: string; tone: "neutral" | "success" | "warning" } }
  | { type: "Button"; props: { label: string; action: string; target?: string } }
  | { type: "KanbanBoard"; props: { columns: { name: string; cards: string[] }[]; dataSource: string } }
  | { type: "DetailPanel"; props: { rows: { label: string; value: string }[] } };

export interface UiPageSpec {
  pageId: string;
  route: string;
  title: string;
  roles: string[];
  components: UiComponent[];
}

export interface TraceLink {
  story: string;
  pages: string[];
  api: string;
  entities: string[];
  test: string;
}

export interface CodeFile {
  path: string;
  language: string;
  content: string;
}

export interface ArtifactBundle {
  projectId: string;
  versionNo: number;
  blueprint: Blueprint;
  stories: UserStory[];
  erDiagram: string;
  openapi: GeneratedOpenApi;
  uiSpec: UiPageSpec[];
  codeFiles: CodeFile[];
  traceLinks: TraceLink[];
}

export interface ArtifactCatalogItem {
  id: string;
  artifactType: ArtifactType;
  currentVersionId: string;
  versionNo: number;
  status: "ready" | "generating" | "failed";
}

export interface Feedback {
  id: string;
  projectId: string;
  content: string;
  baselineVersionNo: number;
  status: "submitted" | "impact_ready" | "accepted" | "rejected" | "applied";
  createdAt: string;
  changes: string[];
}

export interface FeedbackApplication {
  feedback: Feedback;
  run: GenerationRun;
}

export interface ExportPackage {
  id: string;
  projectId: string;
  format: "design_markdown" | "frontend_scaffold";
  status: "queued" | "ready" | "failed";
  versionNo: number;
  fileName: string;
  downloadUrl: string;
  createdAt: string;
}

export interface Paginated<T> {
  page: number;
  pageSize: number;
  total: number;
  items: T[];
}

export interface ApiErrorEnvelope {
  code: string;
  message: string;
  details?: Record<string, unknown>;
  requestId?: string;
}

export interface CreateProjectInput {
  name: string;
  scenario: string;
  objective: string;
  targetUsers: string;
  coreFeatures: string;
  permissionNotes: string;
  constraints: string;
  excludedScope: string;
  technicalPreferences: string;
  rawRequirement: string;
}

export type ProjectUpdateInput = Partial<
  Pick<
    Project,
    | "name"
    | "scenario"
    | "objective"
    | "targetUsers"
    | "coreFeatures"
    | "permissionNotes"
    | "constraints"
    | "excludedScope"
    | "technicalPreferences"
    | "status"
  >
>;

export interface StartRunInput {
  requirementVersionId: string;
  artifactTypes: ArtifactType[];
  generationMode: "full";
  modelProfile: "balanced" | "quality" | "fast";
  requireHumanConfirmation: boolean;
}

export interface Profile {
  user: User;
  headline: string;
  organization: string;
  bio: string;
  avatarUrl: string;
  githubUrl: string;
  websiteUrl: string;
  location: string;
}

export interface ProfileUpdateInput {
  displayName: string;
  headline: string;
  organization: string;
  bio: string;
  avatarUrl: string;
  githubUrl: string;
  websiteUrl: string;
  location: string;
}

export interface ProviderOption {
  id: string;
  name: string;
  defaultModel: string;
  defaultBaseUrl?: string;
}

export interface ModelConfig {
  providers: ProviderOption[];
  provider: string;
  model: string;
  baseUrl?: string;
  hasApiKey: boolean;
  apiKeyPreview?: string;
}

export interface ModelConfigTestResult {
  provider: string;
  model: string;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
  fallbackUsed: boolean;
  message: string;
}

export interface ModelConfigInput {
  provider: string;
  model: string;
  baseUrl?: string;
  apiKey?: string;
}

export interface UsagePoint {
  label: string;
  totalTokens: number;
  calls: number;
}

export interface ProviderUsage {
  provider: string;
  totalTokens: number;
  calls: number;
  costEstimate: number;
}

export interface ModelUsage {
  model: string;
  totalTokens: number;
  calls: number;
  costEstimate: number;
  cacheHitRate: number;
  successRate: number;
  averageLatencyMs: number;
  inputTokens: number;
  outputTokens: number;
  cachedInputTokens: number;
  reasoningTokens: number;
  daily: UsagePoint[];
}

export interface UsageSummary {
  totalCalls: number;
  inputTokens: number;
  outputTokens: number;
  cachedInputTokens: number;
  reasoningTokens: number;
  totalTokens: number;
  cacheHitRate: number;
  averageLatencyMs: number;
  estimatedCostUsd: number;
  successRate: number;
  daily: UsagePoint[];
  byProvider: ProviderUsage[];
  byModel: ModelUsage[];
}
