"use client";

import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Check, GitCompareArrows, RotateCcw, Sparkles } from "lucide-react";

import { Badge, Button, Field, GlassCard, LoadingCards, Progress, Textarea } from "@/components/ui";
import { api } from "@/lib/api/client";
import type { Confirmation, RequirementAnalysis, RequirementVersion } from "@/lib/api/contracts";
import { formatDate } from "@/lib/format";
import {
  useActivateRequirement,
  useProject,
  useRequirementDiff,
  useRequirements,
  useSaveRequirement,
  useStartRun,
} from "@/lib/hooks/queries";

const artifactTypes = ["user_stories", "er_diagram", "openapi", "ui_spec", "frontend_scaffold"] as const;

export function RequirementsScreen() {
  const projectId = String(useParams<{ id: string }>().id);
  const router = useRouter();
  const project = useProject(projectId);
  const versions = useRequirements(projectId);
  const saveRequirement = useSaveRequirement(projectId);
  const activateRequirement = useActivateRequirement(projectId);
  const startRun = useStartRun(projectId);
  const [selectedVersionId, setSelectedVersionId] = useState<string>();
  const [draft, setDraft] = useState<string>();
  const [analysis, setAnalysis] = useState<RequirementAnalysis>();
  const [confirmation, setConfirmation] = useState<Confirmation>();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const orderedVersions = useMemo(() => [...(versions.data ?? [])].sort((a, b) => a.versionNo - b.versionNo), [versions.data]);
  const current = useMemo(
    () =>
      orderedVersions.find((version) => version.id === project.data?.currentRequirementVersionId) ??
      orderedVersions.at(-1),
    [orderedVersions, project.data?.currentRequirementVersionId],
  );
  const selected = useMemo(
    () => orderedVersions.find((version) => version.id === selectedVersionId) ?? current,
    [current, orderedVersions, selectedVersionId],
  );
  const content = draft ?? selected?.rawRequirement ?? "";
  const diff = useRequirementDiff(projectId, current?.id, selected?.id);

  function selectVersion(version: RequirementVersion) {
    setSelectedVersionId(version.id);
    setDraft(undefined);
    setAnalysis(undefined);
    setConfirmation(undefined);
    setAnswers({});
  }

  function editFromSelected() {
    setDraft(selected?.rawRequirement ?? "");
    setAnalysis(undefined);
    setConfirmation(undefined);
  }

  async function save() {
    setError(undefined);
    if (content.trim().length < 30) {
      setError("需求描述至少需要 30 个字符。");
      return undefined;
    }
    if (content.trim() === current?.rawRequirement.trim()) {
      setError("当前内容没有变化，无需创建新版本。");
      return current;
    }
    const created = await saveRequirement.mutateAsync(content.trim());
    setSelectedVersionId(created.id);
    setDraft(undefined);
    return created;
  }

  async function analyze() {
    setBusy(true);
    setError(undefined);
    try {
      const target = draft !== undefined ? await save() : selected;
      if (!target) return;
      const result = await api.requirements.analyze(projectId, target.id);
      setSelectedVersionId(target.id);
      setAnalysis(result);
      setConfirmation(undefined);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "需求分析失败");
    } finally {
      setBusy(false);
    }
  }

  async function activate(versionId: string) {
    setError(undefined);
    try {
      await activateRequirement.mutateAsync(versionId);
      setDraft(undefined);
      setSelectedVersionId(versionId);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "无法切换当前版本");
    }
  }

  async function confirmScope() {
    if (!analysis) return;
    setBusy(true);
    setError(undefined);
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

  if (versions.isLoading || project.isLoading) return <LoadingCards count={2} />;

  return (
    <section className="screen">
      <header className="screen-header">
        <div>
          <p className="tiny">Gate G1 / 需求范围确认</p>
          <h1>需求与版本</h1>
          <p className="muted">需求版本只追加不覆盖；可查看历史、切换当前版本，也可基于任意历史版本继续编辑。</p>
        </div>
        {confirmation ? <Badge tone="success"><Check size={13} /> 已确认范围</Badge> : <Badge>等待确认</Badge>}
      </header>
      <div className="two-col requirements-layout">
        <GlassCard strong>
          <div className="between">
            <div>
              <p className="tiny">正在查看</p>
              <h2 className="section-title" style={{ marginBottom: 0 }}>
                {selected ? `版本 v${selected.versionNo}` : "新需求"}
                {selected?.id === current?.id ? " · 当前版本" : ""}
              </h2>
            </div>
            <div className="action-row">
              {selected && selected.id !== current?.id ? (
                <Button variant="secondary" type="button" disabled={activateRequirement.isPending} onClick={() => void activate(selected.id)}>
                  <RotateCcw size={15} /> 设为当前
                </Button>
              ) : null}
              <Button variant="secondary" type="button" onClick={editFromSelected}>基于此编辑</Button>
            </div>
          </div>
          <div className="requirement-version-meta">
            <Badge tone={(selected?.completeness ?? project.data?.completeness ?? 0) >= 60 ? "success" : "warning"}>
              完整度 {selected?.completeness ?? project.data?.completeness ?? 0}%
            </Badge>
            <span>{selected?.wordCount ?? content.length} 字</span>
            {selected ? <span>创建于 {formatDate(selected.createdAt)}</span> : null}
          </div>
          <Field label={draft === undefined ? "版本内容（点击“基于此编辑”后创建新草稿）" : "新版本草稿"}>
            <Textarea value={content} readOnly={draft === undefined} onChange={(event) => setDraft(event.target.value)} />
          </Field>
          <div className="between" style={{ marginTop: 12 }}>
            <span className="tiny">{draft === undefined ? "历史版本不会被直接覆盖。" : "保存后会追加为新的需求版本并自动设为当前。"}</span>
            <div className="action-row">
              <Button variant="secondary" type="button" disabled={saveRequirement.isPending || draft === undefined} onClick={() => void save()}>
                保存新版本
              </Button>
              <Button type="button" disabled={busy} onClick={() => void analyze()}>
                <Sparkles size={15} /> {busy ? "分析中..." : "分析所选版本"}
              </Button>
            </div>
          </div>
          {error ? <p className="error-text" style={{ marginTop: 13 }}>{error}</p> : null}

          {selected && selected.id !== current?.id ? (
            <div className="requirement-diff-card">
              <div className="between">
                <p className="section-title"><GitCompareArrows size={15} /> 与当前版本比较</p>
                <span className="tiny">相似度 {Math.round((diff.data?.unchangedRatio ?? 0) * 100)}%</span>
              </div>
              <DiffLines label="新增" lines={diff.data?.addedLines ?? []} />
              <DiffLines label="移除" lines={diff.data?.removedLines ?? []} tone="removed" />
            </div>
          ) : null}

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
          <div className="list requirement-history">
            {[...orderedVersions].reverse().map((version) => (
              <button className={`list-row requirement-version-row ${version.id === selected?.id ? "active" : ""}`} key={version.id} type="button" onClick={() => selectVersion(version)}>
                <div className="between">
                  <strong>版本 v{version.versionNo}</strong>
                  {version.id === current?.id ? <Badge tone="success">当前</Badge> : null}
                </div>
                <p className="tiny" style={{ marginTop: 8 }}>{formatDate(version.createdAt)} · {version.completeness ?? "--"}%</p>
                <p className="muted" style={{ margin: "11px 0 0", fontSize: 13 }}>
                  {version.rawRequirement.slice(0, 92)}{version.rawRequirement.length > 92 ? "..." : ""}
                </p>
              </button>
            ))}
          </div>
          <div className="divider" />
          <p className="tiny">当前版本会作为后续分析、范围确认和生成任务的默认基线。历史版本可以随时恢复为当前版本。</p>
        </GlassCard>
      </div>
    </section>
  );
}

function DiffLines({ label, lines, tone }: { label: string; lines: string[]; tone?: "removed" }) {
  return (
    <div className={`diff-lines ${tone === "removed" ? "removed" : ""}`}>
      <strong>{label}</strong>
      {lines.length ? lines.slice(0, 4).map((line) => <p key={line}>{line}</p>) : <p className="tiny">无明显变化</p>}
    </div>
  );
}
