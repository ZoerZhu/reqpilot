import type {
  ArtifactBundle,
  ArtifactCatalogItem,
  ArtifactType,
  AuthSession,
  Confirmation,
  CreateProjectInput,
  ExportPackage,
  Feedback,
  FeedbackApplication,
  GenerationRun,
  Paginated,
  ModelConfig,
  ModelConfigInput,
  ModelConfigTestResult,
  Profile,
  ProfileUpdateInput,
  Project,
  ProjectUpdateInput,
  RequirementDiff,
  RequirementAnalysis,
  RequirementVersion,
  StartRunInput,
  UsageSummary,
} from "@/lib/api/contracts";
import { mockApi } from "@/lib/api/mock-client";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";
export const dataMode = process.env.NEXT_PUBLIC_DATA_MODE === "api" ? "api" : "mock";
export const authMode = process.env.NEXT_PUBLIC_AUTH_MODE === "api" || dataMode === "api" ? "api" : "mock";

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly code = "REQUEST_FAILED",
  ) {
    super(message);
  }
}

async function request<T>(path: string, options: RequestInit = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: "include",
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = (await response.json().catch(() => undefined)) as { code?: string; message?: string } | undefined;
    throw new ApiRequestError(error?.message ?? "请求失败，请稍后重试。", error?.code);
  }

  return (await response.json()) as T;
}

const httpApi = {
  mode: "api" as const,
  auth: {
    login(email: string, password: string) {
      return request<AuthSession>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
    },
    register(displayName: string, email: string, password: string) {
      return request<AuthSession>("/auth/register", {
        method: "POST",
        body: JSON.stringify({ displayName, email, password }),
      });
    },
    refresh() {
      return request<AuthSession>("/auth/refresh", { method: "POST" });
    },
    me() {
      return request<AuthSession["user"]>("/auth/me");
    },
    logout() {
      return request<{ message: string }>("/auth/logout", { method: "POST" });
    },
  },
  account: {
    profile() {
      return request<Profile>("/account/profile");
    },
    updateProfile(input: ProfileUpdateInput) {
      return request<Profile>("/account/profile", { method: "PATCH", body: JSON.stringify(input) });
    },
    modelConfig() {
      return request<ModelConfig>("/account/model-config");
    },
    updateModelConfig(input: ModelConfigInput) {
      return request<ModelConfig>("/account/model-config", { method: "PUT", body: JSON.stringify(input) });
    },
    testModelConfig() {
      return request<ModelConfigTestResult>("/account/model-config/test", { method: "POST" });
    },
    usage() {
      return request<UsageSummary>("/account/model-usage");
    },
  },
  projects: {
    list() {
      return request<Paginated<Project>>("/projects");
    },
    get(projectId: string) {
      return request<Project>(`/projects/${projectId}`);
    },
    create(input: CreateProjectInput) {
      return request<Project>("/projects", { method: "POST", body: JSON.stringify(input) });
    },
    update(projectId: string, update: ProjectUpdateInput) {
      return request<Project>(`/projects/${projectId}`, {
        method: "PATCH",
        body: JSON.stringify(update),
      });
    },
  },
  requirements: {
    list(projectId: string) {
      return request<RequirementVersion[]>(`/projects/${projectId}/requirements`);
    },
    get(projectId: string, requirementVersionId: string) {
      return request<RequirementVersion>(`/projects/${projectId}/requirements/${requirementVersionId}`);
    },
    create(projectId: string, rawRequirement: string) {
      return request<RequirementVersion>(`/projects/${projectId}/requirements`, {
        method: "POST",
        body: JSON.stringify({ rawRequirement }),
      });
    },
    activate(projectId: string, requirementVersionId: string) {
      return request<Project>(`/projects/${projectId}/requirements/${requirementVersionId}/activate`, { method: "POST" });
    },
    diff(projectId: string, fromVersionId: string, toVersionId: string) {
      const params = new URLSearchParams({ fromVersionId, toVersionId });
      return request<RequirementDiff>(`/projects/${projectId}/requirement-diff?${params.toString()}`);
    },
    analyze(projectId: string, requirementVersionId: string) {
      return request<RequirementAnalysis>(`/projects/${projectId}/analysis-runs`, {
        method: "POST",
        body: JSON.stringify({ requirementVersionId }),
      });
    },
  },
  confirmations: {
    create(projectId: string, requirementVersionId: string, answers: Record<string, string>) {
      return request<Confirmation>(`/projects/${projectId}/confirmations`, {
        method: "POST",
        body: JSON.stringify({
          gate: "scope_confirmation",
          requirementVersionId,
          answers,
        }),
      });
    },
  },
  runs: {
    start(projectId: string, input: StartRunInput) {
      return request<GenerationRun>(`/projects/${projectId}/generation-runs`, {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify(input),
      });
    },
    get(runId: string) {
      return request<GenerationRun>(`/generation-runs/${runId}`);
    },
    retry(runId: string) {
      return request<GenerationRun>(`/generation-runs/${runId}/retry`, { method: "POST" });
    },
  },
  artifacts: {
    async getBundle(projectId: string): Promise<ArtifactBundle> {
      const response = await request<ArtifactCatalogItem[] | Paginated<ArtifactCatalogItem>>(`/projects/${projectId}/artifacts`);
      const catalog = Array.isArray(response) ? response : response.items;
      const versions = await Promise.all(
        catalog.map((artifact) =>
          request<{ artifactType: ArtifactType; structuredContent: unknown }>(
            `/artifacts/${artifact.id}/versions/${artifact.currentVersionId}`,
          ),
        ),
      );
      const content = Object.fromEntries(versions.map((version) => [version.artifactType, version.structuredContent])) as Record<
        ArtifactType,
        unknown
      >;
      const blueprint = content.blueprint as ArtifactBundle["blueprint"] | undefined;
      if (!blueprint || !content.user_stories || !content.openapi || !content.ui_spec) {
        throw new ApiRequestError("生成产物尚未准备完整。", "ARTIFACTS_INCOMPLETE");
      }
      return {
        projectId,
        versionNo: Math.max(...catalog.map((item) => item.versionNo)),
        blueprint,
        stories: content.user_stories as ArtifactBundle["stories"],
        erDiagram: content.er_diagram as string,
        openapi: content.openapi as ArtifactBundle["openapi"],
        uiSpec: content.ui_spec as ArtifactBundle["uiSpec"],
        codeFiles: content.frontend_scaffold as ArtifactBundle["codeFiles"],
        traceLinks: (content.prototype_tree as ArtifactBundle["traceLinks"]) ?? [],
      };
    },
  },
  feedback: {
    async list(projectId: string): Promise<Feedback[]> {
      // The P0 contract exposes feedback creation/application; no list endpoint is assumed.
      void projectId;
      return [];
    },
    create(projectId: string, content: string, baselineVersionNo: number) {
      return request<Feedback>(`/projects/${projectId}/feedback`, {
        method: "POST",
        body: JSON.stringify({ content, baselineVersionNo }),
      });
    },
    apply(feedbackId: string) {
      return request<FeedbackApplication>(`/feedback/${feedbackId}/apply`, { method: "POST" });
    },
  },
  exports: {
    create(projectId: string, format: ExportPackage["format"], versionNo: number) {
      return request<ExportPackage>(`/projects/${projectId}/exports`, {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ format, versionNo }),
      });
    },
  },
};

const selectedDataApi = dataMode === "api" ? httpApi : mockApi;
const selectedAccountApi = authMode === "api" ? httpApi : mockApi;

export const api = {
  ...selectedDataApi,
  auth: authMode === "api" ? httpApi.auth : mockApi.auth,
  account: selectedAccountApi.account,
  projects: authMode === "api" ? httpApi.projects : selectedDataApi.projects,
  requirements: authMode === "api" ? httpApi.requirements : selectedDataApi.requirements,
};

export function resolveEventUrl(path: string) {
  return path.startsWith("http") ? path : `${API_BASE_URL}${path.replace(/^\/api\/v1/, "")}`;
}
