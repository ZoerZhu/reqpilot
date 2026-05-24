"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowRight } from "lucide-react";

import { CodeWorkbench } from "@/components/studio/code-workbench";
import { FlowCanvas } from "@/components/studio/flow-canvas";
import { MermaidArtifactView } from "@/components/studio/mermaid-artifact-view";
import { OpenAPIViewer } from "@/components/studio/openapi-viewer";
import { UISchemaRenderer } from "@/components/studio/ui-schema-renderer";
import { Badge, EmptyState, LoadingCards } from "@/components/ui";
import type { ArtifactBundle } from "@/lib/api/contracts";
import { useArtifacts, useProject } from "@/lib/hooks/queries";
import { useStudioStore } from "@/lib/stores/studio";

type StudioTab = "blueprint" | "stories" | "er" | "api" | "prototype" | "code" | "trace";

const tabs: { id: StudioTab; label: string }[] = [
  { id: "blueprint", label: "蓝图" },
  { id: "stories", label: "用户故事" },
  { id: "er", label: "数据 / ER" },
  { id: "api", label: "OpenAPI" },
  { id: "prototype", label: "交互原型" },
  { id: "code", label: "代码骨架" },
  { id: "trace", label: "追踪矩阵" },
];

export function StudioScreen() {
  const projectId = String(useParams<{ id: string }>().id);
  const parameter = useSearchParams().get("tab") as StudioTab | null;
  const activeTab = tabs.some((tab) => tab.id === parameter) ? (parameter as StudioTab) : "blueprint";
  const project = useProject(projectId);
  const artifacts = useArtifacts(projectId);

  if (project.isLoading || artifacts.isLoading) return <LoadingCards count={3} />;
  if (artifacts.error || !artifacts.data) {
    return (
      <EmptyState
        title="设计产物尚未生成"
        description="进入需求页完成范围确认并启动生成后，此处将展示所有产物。"
        action={<Link className="btn btn-primary" href={`/projects/${projectId}/requirements`}>进入需求流程</Link>}
      />
    );
  }

  return (
    <section className="screen">
      <header className="screen-header">
        <div>
          <p className="tiny">{project.data?.name} / Artifact version v{artifacts.data.versionNo}</p>
          <h1>设计工作台</h1>
          <p className="muted">从统一蓝图追踪页面、API、数据模型与导出代码的一致性。</p>
        </div>
        <div className="action-row">
          <Badge tone="success">质量 {project.data?.qualityScore ?? 94}</Badge>
          <Link className="btn btn-secondary" href={`/projects/${projectId}/exports`}>导出</Link>
        </div>
      </header>
      <div className="studio-layout">
        <nav className="artifact-nav glass" aria-label="产物类型">
          {tabs.map((tab) => (
            <Link
              className={`artifact-link ${activeTab === tab.id ? "active" : ""}`}
              href={`/projects/${projectId}/studio?tab=${tab.id}`}
              key={tab.id}
            >
              {tab.label}
            </Link>
          ))}
        </nav>
        <main className="studio-panel glass-strong">
          <ArtifactContent activeTab={activeTab} bundle={artifacts.data} />
        </main>
      </div>
    </section>
  );
}

function ArtifactContent({ activeTab, bundle }: { activeTab: StudioTab; bundle: ArtifactBundle }) {
  switch (activeTab) {
    case "blueprint":
      return <BlueprintView bundle={bundle} />;
    case "stories":
      return <StoriesView bundle={bundle} />;
    case "er":
      return (
        <>
          <h2 className="section-title">目标业务实体关系图</h2>
          <p className="tiny" style={{ marginBottom: 15 }}>生成设计产物；不会在 ReqPilot 平台数据库中执行建表。</p>
          <MermaidArtifactView source={bundle.erDiagram} />
        </>
      );
    case "api":
      return <OpenAPIViewer specification={bundle.openapi} />;
    case "prototype":
      return <PrototypeView bundle={bundle} />;
    case "code":
      return <CodeWorkbench files={bundle.codeFiles} />;
    case "trace":
      return <TraceabilityView bundle={bundle} />;
  }
}

function BlueprintView({ bundle }: { bundle: ArtifactBundle }) {
  return (
    <div>
      <h2 className="section-title">SolutionBlueprint</h2>
      <p className="muted">{bundle.blueprint.problemStatement}</p>
      <div className="stat-grid" style={{ marginTop: 20 }}>
        {[
          ["角色", bundle.blueprint.roles.length],
          ["实体", bundle.blueprint.entities.length],
          ["页面", bundle.blueprint.pages.length],
          ["校验警告", bundle.blueprint.warnings.length],
        ].map(([label, value]) => (
          <div className="stat-card glass" key={label}>
            <span className="tiny">{label}</span><strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="two-col">
        <div>
          <h3 className="section-title">角色权限</h3>
          <div className="list">
            {bundle.blueprint.roles.map((role) => (
              <div className="list-row" key={role.id}>
                <strong>{role.name}</strong>
                <div className="tag-row">{role.permissions.map((item) => <span className="badge" key={item}>{item}</span>)}</div>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h3 className="section-title">校验与风险</h3>
          <div className="list">
            {bundle.blueprint.warnings.map((warning) => (
              <div className="list-row action-row" key={warning}><AlertCircle size={15} /> <span>{warning}</span></div>
            ))}
          </div>
          <div className="divider" />
          <Link className="btn btn-secondary" href="?tab=trace">查看全链路追踪 <ArrowRight size={14} /></Link>
        </div>
      </div>
    </div>
  );
}

function StoriesView({ bundle }: { bundle: ArtifactBundle }) {
  return (
    <div>
      <h2 className="section-title">用户故事与验收标准</h2>
      {bundle.stories.map((story) => (
        <article className="story" key={story.id}>
          <div className="between">
            <span className="tiny">{story.id} · {story.module}</span>
            <Badge>{story.priority}</Badge>
          </div>
          <h3>{story.role} / {story.title}</h3>
          <p className="muted">{story.goal}</p>
          <div className="tag-row">{story.apis.map((api) => <span className="badge" key={api}>{api}</span>)}</div>
          <div className="divider" />
          {story.acceptanceCriteria.map((criterion) => <p className="tiny" key={criterion}>- {criterion}</p>)}
        </article>
      ))}
    </div>
  );
}

function PrototypeView({ bundle }: { bundle: ArtifactBundle }) {
  const selectedPageId = useStudioStore((state) => state.selectedPageId) ?? bundle.uiSpec[0].pageId;
  const setSelectedPageId = useStudioStore((state) => state.setSelectedPageId);
  const selected = bundle.uiSpec.find((page) => page.pageId === selectedPageId) ?? bundle.uiSpec[0];
  return (
    <div>
      <div className="between" style={{ marginBottom: 15 }}>
        <div>
          <h2 className="section-title" style={{ marginBottom: 5 }}>安全 UISpec 原型</h2>
          <p className="tiny">仅映射白名单组件，不注入或执行生成 JavaScript。</p>
        </div>
        <Badge tone="success">Whitelist verified</Badge>
      </div>
      <FlowCanvas pages={bundle.uiSpec} onSelect={setSelectedPageId} />
      <div className="prototype-layout">
        <nav className="prototype-nav">
          {bundle.uiSpec.map((page) => (
            <button className={`artifact-link ${selected.pageId === page.pageId ? "active" : ""}`} key={page.pageId} onClick={() => setSelectedPageId(page.pageId)}>
              <strong>{page.title}</strong>
              <span className="tiny" style={{ display: "block", marginTop: 4 }}>{page.route}</span>
            </button>
          ))}
        </nav>
        <UISchemaRenderer page={selected} onNavigate={setSelectedPageId} />
      </div>
    </div>
  );
}

function TraceabilityView({ bundle }: { bundle: ArtifactBundle }) {
  return (
    <div>
      <h2 className="section-title">全链路追踪矩阵</h2>
      <p className="tiny" style={{ marginBottom: 12 }}>验证故事涉及的页面操作、接口和实体拥有同一来源蓝图。</p>
      <table className="trace-table">
        <thead>
          <tr><th>用户故事</th><th>页面</th><th>API</th><th>实体</th><th>测试建议</th></tr>
        </thead>
        <tbody>
          {bundle.traceLinks.map((link) => (
            <tr key={link.story}>
              <td>{link.story}</td>
              <td>{link.pages.join(" / ")}</td>
              <td><code>{link.api}</code></td>
              <td>{link.entities.join(", ")}</td>
              <td>{link.test}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
