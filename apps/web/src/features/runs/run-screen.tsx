"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check, CircleDashed, RotateCcw, Sparkles } from "lucide-react";

import { Badge, Button, EmptyState, GlassCard, LoadingCards, Progress } from "@/components/ui";
import { api, dataMode } from "@/lib/api/client";
import { formatDate, runStatusLabel } from "@/lib/format";
import { queryKeys, useRun, useRunEvents } from "@/lib/hooks/queries";

export function RunScreen() {
  const params = useParams<{ id: string; runId: string }>();
  const projectId = String(params.id);
  const runId = String(params.runId);
  const queryClient = useQueryClient();
  const run = useRun(runId);
  const active = run.data?.status === "queued" || run.data?.status === "running";
  useRunEvents(runId, active);

  useEffect(() => {
    if (run.data?.status === "succeeded") {
      queryClient.invalidateQueries({ queryKey: queryKeys.project(projectId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.requirements(projectId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.artifacts(projectId) });
    }
  }, [projectId, queryClient, run.data?.status]);

  if (run.isLoading) return <LoadingCards count={2} />;
  if (!run.data) return <EmptyState title="运行不存在" description="无法找到此生成任务记录。" />;
  const item = run.data;
  return (
    <section className="screen">
      <header className="screen-header">
        <div>
          <p className="tiny">Generation Run / {item.id}</p>
          <h1>生成运行中心</h1>
          <p className="muted">从统一蓝图派生设计产物，并在每个步骤保留可恢复记录。</p>
        </div>
        <Badge tone={item.status === "succeeded" ? "success" : "warning"}>{runStatusLabel[item.status]}</Badge>
      </header>
      <div className="two-col">
        <GlassCard strong>
          <div className="between">
            <h2 className="section-title">执行进度</h2>
            <strong>{item.progress}%</strong>
          </div>
          <Progress value={item.progress} />
          <p className="tiny" style={{ margin: "14px 0 20px" }}>
            {dataMode === "api" ? "SSE 事件连接中，断开时使用状态查询恢复。" : "演示模式正在模拟后端 SSE 生成事件。"}
          </p>
          <div className="timeline">
            {item.steps.map((step) => (
              <div className="timeline-row" key={step.id}>
                <span className={`step-icon ${step.status === "succeeded" ? "step-complete" : step.status === "running" ? "step-running" : ""}`}>
                  {step.status === "succeeded" ? <Check size={16} /> : <CircleDashed size={16} />}
                </span>
                <div>
                  <strong>{step.label}</strong>
                  <p className="tiny" style={{ margin: "4px 0 0" }}>{step.detail}</p>
                </div>
                <span className="tiny">{step.status === "succeeded" ? "完成" : step.status === "running" ? "运行中" : "等待"}</span>
              </div>
            ))}
          </div>
        </GlassCard>
        <GlassCard>
          <h2 className="section-title">运行信息</h2>
          <div className="list">
            <div className="list-row"><p className="tiny">开始时间</p><p>{formatDate(item.createdAt)}</p></div>
            <div className="list-row"><p className="tiny">生成模式</p><p>{item.runType === "full" ? "完整生成" : "反馈迭代"}</p></div>
            <div className="list-row"><p className="tiny">质量评分</p><p>{item.qualityScore ?? "校验完成后计算"}</p></div>
          </div>
          <div className="divider" />
          {item.status === "succeeded" ? (
            <Link className="btn btn-primary" href={`/projects/${projectId}/studio`}>
              <Sparkles size={16} />进入设计工作台
            </Link>
          ) : item.status === "failed" ? (
            <Button
              variant="secondary"
              onClick={() => void api.runs.retry(runId).then(() => run.refetch())}
            >
              <RotateCcw size={15} />重试失败步骤
            </Button>
          ) : (
            <p className="muted">任务运行时可安全离开页面；重新进入后会恢复当前状态。</p>
          )}
        </GlassCard>
      </div>
    </section>
  );
}
