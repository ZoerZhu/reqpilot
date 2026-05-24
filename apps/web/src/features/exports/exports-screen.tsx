"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { Code2, Download, FileText } from "lucide-react";

import { Badge, Button, GlassCard, LoadingCards } from "@/components/ui";
import type { ExportPackage } from "@/lib/api/contracts";
import { formatDate } from "@/lib/format";
import { useArtifacts, useCreateExport, useProject } from "@/lib/hooks/queries";

export function ExportsScreen() {
  const projectId = String(useParams<{ id: string }>().id);
  const project = useProject(projectId);
  const artifacts = useArtifacts(projectId);
  const createExport = useCreateExport(projectId);
  const [packages, setPackages] = useState<ExportPackage[]>([]);

  async function create(format: ExportPackage["format"]) {
    const item = await createExport.mutateAsync({ format, versionNo: artifacts.data?.versionNo ?? 1 });
    setPackages((current) => [item, ...current]);
  }

  if (project.isLoading || artifacts.isLoading) return <LoadingCards count={2} />;

  return (
    <section className="screen">
      <header className="screen-header">
        <div>
          <p className="tiny">Delivery / Gate G3</p>
          <h1>导出中心</h1>
          <p className="muted">导出已校验设计报告与 Next.js 前端骨架，供继续开发和答辩展示。</p>
        </div>
        <Badge tone="success">v{artifacts.data?.versionNo ?? 1} ready</Badge>
      </header>
      <div className="card-grid" style={{ marginBottom: 18 }}>
        <GlassCard strong className="project-card">
          <span className="icon-box"><FileText size={19} /></span>
          <h2 className="project-title">设计 Markdown 包</h2>
          <p className="muted">范围、故事、ER、API、原型目录、警告与版本记录。</p>
          <Button style={{ marginTop: 18 }} disabled={createExport.isPending} onClick={() => void create("design_markdown")}>创建报告</Button>
        </GlassCard>
        <GlassCard strong className="project-card">
          <span className="icon-box"><Code2 size={19} /></span>
          <h2 className="project-title">Next.js 页面骨架</h2>
          <p className="muted">安全模板生成的路由、组件、类型与 API 客户端 ZIP。</p>
          <Button style={{ marginTop: 18 }} disabled={createExport.isPending} onClick={() => void create("frontend_scaffold")}>创建 ZIP</Button>
        </GlassCard>
        <GlassCard className="project-card">
          <p className="tiny">导出前确认</p>
          <h2 className="project-title">{project.data?.name}</h2>
          <p className="muted">质量评分 {project.data?.qualityScore ?? "--"} · {artifacts.data?.blueprint.warnings.length ?? 0} 条待关注警告</p>
          <p className="tiny" style={{ marginTop: 18 }}>代码与 DDL 需开发者检查后方可用于真实系统。</p>
        </GlassCard>
      </div>
      <GlassCard>
        <h2 className="section-title">本次导出任务</h2>
        {packages.length ? (
          <div className="list">
            {packages.map((item) => (
              <div className="list-row between" key={item.id}>
                <div>
                  <strong>{item.fileName}</strong>
                  <p className="tiny" style={{ marginTop: 7 }}>{formatDate(item.createdAt)} · artifact v{item.versionNo}</p>
                </div>
                <a className="btn btn-secondary" download={item.fileName} href={item.downloadUrl}>
                  <Download size={15} /> 下载
                </a>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted">选择一种交付格式后，此处将显示下载文件及对应生成版本。</p>
        )}
      </GlassCard>
    </section>
  );
}
