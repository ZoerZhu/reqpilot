"use client";

import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";

import { Badge, EmptyState, LoadingCards, Progress } from "@/components/ui";
import { useProjects } from "@/lib/hooks/queries";
import { formatDate, projectStatusLabel } from "@/lib/format";

export function ProjectListScreen() {
  const projects = useProjects();

  return (
    <section className="screen">
      <header className="screen-header">
        <div>
          <p className="tiny">个人工作空间</p>
          <h1>项目</h1>
          <p className="muted">管理从原始需求到设计交付物的完整生成链路。</p>
        </div>
        <Link className="btn btn-primary" href="/projects/new"><Plus size={16} /> 新建项目</Link>
      </header>
      {projects.isLoading ? <LoadingCards /> : null}
      {projects.isError ? (
        <EmptyState
          title="项目读取失败"
          description={projects.error instanceof Error ? projects.error.message : "暂时无法读取数据库中的项目。"}
        />
      ) : null}
      {projects.data?.items.length === 0 ? (
        <EmptyState
          title="还没有项目，先创建一个吧"
          description="创建一个业务想法，ReqPilot 将从需求解析开始建立完整设计资产。"
          action={<Link className="btn btn-primary" href="/projects/new">新建项目</Link>}
        />
      ) : null}
      <div className="card-grid">
        {projects.data?.items.map((project) => (
          <Link className="project-card glass" href={`/projects/${project.id}`} key={project.id}>
            <div className="between">
              <Badge tone={project.status === "ready" ? "success" : project.status === "generating" ? "warning" : "neutral"}>
                {projectStatusLabel[project.status]}
              </Badge>
              <ArrowRight size={16} color="var(--ink-soft)" />
            </div>
            <h2 className="project-title">{project.name}</h2>
            <p className="tiny">{project.scenario} · 更新于 {formatDate(project.updatedAt)}</p>
            <div style={{ marginTop: 25 }}>
              <div className="between tiny" style={{ marginBottom: 9 }}>
                <span>需求完整度</span><span>{project.completeness}%</span>
              </div>
              <Progress value={project.completeness} />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
