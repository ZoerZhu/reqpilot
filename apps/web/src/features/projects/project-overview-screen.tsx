"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Archive, ArrowRight, Boxes, FileText, Pencil, Sparkles, Waypoints } from "lucide-react";

import { Badge, Button, EmptyState, Field, GlassCard, Input, LoadingCards, Progress, Textarea } from "@/components/ui";
import { formatDate, projectStatusLabel } from "@/lib/format";
import type { ProjectUpdateInput } from "@/lib/api/contracts";
import { useArtifacts, useProject, useUpdateProject } from "@/lib/hooks/queries";

export function ProjectOverviewScreen() {
  const projectId = String(useParams<{ id: string }>().id);
  const router = useRouter();
  const project = useProject(projectId);
  const updateProject = useUpdateProject(projectId);
  const artifacts = useArtifacts(projectId);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<ProjectUpdateInput>({});
  const [message, setMessage] = useState<string>();

  function toggleEditing() {
    if (!project.data) return;
    if (!editing) {
      setForm({
        name: project.data.name,
        scenario: project.data.scenario,
        objective: project.data.objective,
        targetUsers: project.data.targetUsers,
        coreFeatures: project.data.coreFeatures,
        permissionNotes: project.data.permissionNotes,
        constraints: project.data.constraints,
        excludedScope: project.data.excludedScope,
        technicalPreferences: project.data.technicalPreferences,
      });
    }
    setEditing((value) => !value);
  }

  async function saveProject() {
    setMessage(undefined);
    try {
      await updateProject.mutateAsync(form);
      setEditing(false);
      setMessage("项目信息已保存。");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "保存失败");
    }
  }

  async function archiveProject() {
    setMessage(undefined);
    try {
      await updateProject.mutateAsync({ status: "archived" });
      router.replace("/projects");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "归档失败");
    }
  }

  if (project.isLoading) return <LoadingCards count={2} />;
  if (!project.data) return <EmptyState title="找不到项目" description="该项目不存在或当前账户没有访问权限。" />;

  const item = project.data;
  return (
    <section className="screen">
      <header className="screen-header">
        <div>
          <p className="tiny">{item.scenario} / 更新于 {formatDate(item.updatedAt)}</p>
          <h1>{item.name}</h1>
          <p className="muted">需求蓝图、派生产物和迭代交付的统一控制面板。</p>
        </div>
        <Badge tone={item.status === "ready" ? "success" : "warning"}>{projectStatusLabel[item.status]}</Badge>
      </header>
      <div className="stat-grid">
        {[
          ["完整度", `${item.completeness}%`],
          ["质量评分", item.qualityScore ? `${item.qualityScore}` : "--"],
          ["当前产物", `${item.artifactCount}`],
          ["需求版本", `${item.requirementVersionCount ?? artifacts.data?.versionNo ?? 1}`],
        ].map(([label, value]) => (
          <GlassCard className="stat-card" key={label}>
            <span className="tiny">{label}</span>
            <strong>{value}</strong>
          </GlassCard>
        ))}
      </div>
      <div className="two-col">
        <GlassCard strong>
          <div className="between">
            <h2 className="section-title">当前进展</h2>
            <span className="tiny">{item.completeness}% complete</span>
          </div>
          <Progress value={item.completeness} />
          <div className="divider" />
          {artifacts.data ? (
            <>
              <p className="tiny">最新蓝图范围</p>
              <h3 className="project-title" style={{ marginTop: 10 }}>{artifacts.data.blueprint.problemStatement}</h3>
              <div className="tag-row">
                {artifacts.data.blueprint.includedScope.map((scope) => <span className="badge" key={scope}>{scope}</span>)}
              </div>
            </>
          ) : (
            <EmptyState
              title="尚未生成产物"
              description="完成范围确认后启动完整生成。"
              action={<Link className="btn btn-primary" href={`/projects/${projectId}/requirements`}>进入需求确认</Link>}
            />
          )}
        </GlassCard>
        <div className="list">
          <GlassCard className="project-brief-card">
            <div className="between">
              <h2 className="section-title">项目基础信息</h2>
              <Button variant="ghost" type="button" onClick={toggleEditing}>
                <Pencil size={15} /> {editing ? "收起" : "编辑"}
              </Button>
            </div>
            {editing ? (
              <div className="account-form">
                <Field label="项目名称"><Input value={form.name ?? ""} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
                <Field label="业务场景"><Input value={form.scenario ?? ""} onChange={(event) => setForm({ ...form, scenario: event.target.value })} /></Field>
                <Field label="项目目标"><Textarea value={form.objective ?? ""} onChange={(event) => setForm({ ...form, objective: event.target.value })} /></Field>
                <Field label="目标用户与角色"><Textarea value={form.targetUsers ?? ""} onChange={(event) => setForm({ ...form, targetUsers: event.target.value })} /></Field>
                <div className="action-row">
                  <Button type="button" disabled={updateProject.isPending} onClick={() => void saveProject()}>保存</Button>
                  <Button variant="danger" type="button" disabled={updateProject.isPending} onClick={() => void archiveProject()}><Archive size={15} />归档项目</Button>
                </div>
              </div>
            ) : (
              <>
                <p className="muted">{item.objective || "还没有填写项目目标。"}</p>
                <div className="tag-row">
                  {item.targetUsers.split(/[、,\n]/).filter(Boolean).slice(0, 4).map((role) => <span className="badge" key={role}>{role.trim()}</span>)}
                </div>
              </>
            )}
            {message ? <p className="account-message" style={{ marginTop: 12 }}>{message}</p> : null}
          </GlassCard>
          {[
            { icon: FileText, title: "需求与范围确认", text: "补充约束并完成 G1 关卡", href: `/projects/${projectId}/requirements` },
            { icon: Boxes, title: "设计工作台", text: "故事、ER、API 与原型", href: `/projects/${projectId}/studio` },
            { icon: Waypoints, title: "版本与反馈", text: "查看变化并发起迭代", href: `/projects/${projectId}/versions` },
          ].map(({ icon: Icon, title, text, href }) => (
            <Link className="list-row" href={href} key={title}>
              <div className="between">
                <div className="action-row">
                  <span className="icon-box"><Icon size={18} /></span>
                  <div><h3>{title}</h3><p className="tiny">{text}</p></div>
                </div>
                <ArrowRight size={15} />
              </div>
            </Link>
          ))}
          {item.status !== "draft" ? (
            <Link className="btn btn-primary" href={`/projects/${projectId}/studio`}><Sparkles size={16} />查看生成产物</Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
