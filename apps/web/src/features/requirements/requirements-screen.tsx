"use client";

import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Check, Sparkles } from "lucide-react";

import { Badge, Button, Field, GlassCard, LoadingCards, Progress, Textarea } from "@/components/ui";
import { api } from "@/lib/api/client";
import type { Confirmation, RequirementAnalysis } from "@/lib/api/contracts";
import { formatDate } from "@/lib/format";
import { useRequirements, useSaveRequirement, useStartRun } from "@/lib/hooks/queries";

const artifactTypes = ["user_stories", "er_diagram", "openapi", "ui_spec", "frontend_scaffold"] as const;

export function RequirementsScreen() {
  const projectId = String(useParams<{ id: string }>().id);
  const router = useRouter();
  const versions = useRequirements(projectId);
  const saveRequirement = useSaveRequirement(projectId);
  const startRun = useStartRun(projectId);
  const [draft, setDraft] = useState<string>();
  const [analysis, setAnalysis] = useState<RequirementAnalysis>();
  const [confirmation, setConfirmation] = useState<Confirmation>();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const current = useMemo(() => versions.data?.at(-1), [versions.data]);
  const content = draft ?? current?.rawRequirement ?? "";

  async function save() {
    setError(undefined);
    if (content.trim().length < 30) {
      setError("需求描述至少需要 30 个字符。");
      return undefined;
    }
    return saveRequirement.mutateAsync(content.trim());
  }

  async function analyze() {
    setBusy(true);
    setError(undefined);
    try {
      const target = content.trim() === current?.rawRequirement && current ? current : await save();
      if (!target) return;
      const result = await api.requirements.analyze(projectId, target.id);
      setAnalysis(result);
      setConfirmation(undefined);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "需求分析失败");
    } finally {
      setBusy(false);
    }
  }

  async function confirmScope() {
    if (!analysis) return;
    setBusy(true);
    try {
      const result = await api.confirmations.create(projectId, analysis.requirementVersionId, answers);
      setConfirmation(result);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "范围确认失败");
    } finally {
      setBusy(false);
    }
  }

  async function generate() {
    if (!confirmation) return;
    try {
      const run = await startRun.mutateAsync({
        requirementVersionId: confirmation.requirementVersionId,
        artifactTypes: [...artifactTypes],
        generationMode: "full",
        modelProfile: "balanced",
        requireHumanConfirmation: true,
      });
      router.push(`/projects/${projectId}/runs/${run.id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "无法启动生成");
    }
  }

  if (versions.isLoading) return <LoadingCards count={2} />;

  return (
    <section className="screen">
      <header className="screen-header">
        <div>
          <p className="tiny">Gate G1 / 需求范围确认</p>
          <h1>需求与版本</h1>
          <p className="muted">原始输入只追加版本；确认角色、边界和关键约束后才派生设计产物。</p>
        </div>
        {confirmation ? <Badge tone="success"><Check size={13} /> 已确认范围</Badge> : <Badge>等待确认</Badge>}
      </header>
      <div className="two-col">
        <GlassCard strong>
          <Field label="业务需求描述">
            <Textarea value={content} onChange={(event) => setDraft(event.target.value)} />
          </Field>
          <div className="between" style={{ marginTop: 12 }}>
            <span className="tiny">{content.length} 字 · 需要包含用户、流程与约束</span>
            <div className="action-row">
              <Button variant="secondary" type="button" disabled={saveRequirement.isPending} onClick={() => void save()}>
                保存版本
              </Button>
              <Button type="button" disabled={busy} onClick={() => void analyze()}>
                <Sparkles size={15} /> {busy ? "分析中..." : "分析需求"}
              </Button>
            </div>
          </div>
          {error ? <p className="error-text" style={{ marginTop: 13 }}>{error}</p> : null}

          {analysis ? (
            <div style={{ marginTop: 26 }}>
              <div className="between">
                <h2 className="section-title">结构化分析</h2>
                <Badge tone={analysis.completeness >= 60 ? "success" : "warning"}>完整度 {analysis.completeness}%</Badge>
              </div>
              <Progress value={analysis.completeness} />
              <p className="muted" style={{ marginTop: 17 }}>{analysis.summary}</p>
              <div className="tag-row">
                {analysis.roles.map((role) => <span className="badge" key={role}>{role}</span>)}
              </div>
              <div className="divider" />
              <h2 className="section-title">需要确认的问题</h2>
              <div className="list">
                {analysis.questions.map((question) => (
                  <div className="list-row" key={question.id}>
                    <p style={{ margin: "0 0 5px" }}>{question.question}</p>
                    <p className="tiny" style={{ margin: "0 0 12px" }}>{question.reason}</p>
                    <input
                      className="input"
                      placeholder="填写结论或约束"
                      value={answers[question.id] ?? ""}
                      onChange={(event) => setAnswers((previous) => ({ ...previous, [question.id]: event.target.value }))}
                    />
                  </div>
                ))}
              </div>
              <div className="action-row" style={{ marginTop: 17 }}>
                <Button type="button" disabled={busy} onClick={() => void confirmScope()}>确认范围与假设</Button>
                {confirmation ? <Button variant="secondary" type="button" disabled={startRun.isPending} onClick={() => void generate()}>启动完整生成</Button> : null}
              </div>
            </div>
          ) : null}
        </GlassCard>

        <GlassCard>
          <h2 className="section-title">需求历史</h2>
          <div className="list">
            {[...(versions.data ?? [])].reverse().map((version) => (
              <div className="list-row" key={version.id}>
                <div className="between">
                  <strong>版本 v{version.versionNo}</strong>
                  {version.id === current?.id ? <Badge tone="success">当前</Badge> : null}
                </div>
                <p className="tiny" style={{ marginTop: 8 }}>{formatDate(version.createdAt)}</p>
                <p className="muted" style={{ margin: "11px 0 0", fontSize: 13 }}>
                  {version.rawRequirement.slice(0, 75)}{version.rawRequirement.length > 75 ? "..." : ""}
                </p>
              </div>
            ))}
          </div>
          <div className="divider" />
          <p className="tiny">生成后将输出用户故事、ER 图、OpenAPI、UISpec 与 Next.js 页面骨架。所有假设和反馈记录均与版本绑定。</p>
        </GlassCard>
      </div>
    </section>
  );
}
