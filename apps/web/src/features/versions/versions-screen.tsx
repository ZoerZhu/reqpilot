"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Badge, Button, Field, GlassCard, LoadingCards, Modal, Textarea } from "@/components/ui";
import type { Feedback } from "@/lib/api/contracts";
import { formatDate } from "@/lib/format";
import { useApplyFeedback, useArtifacts, useCreateFeedback, useFeedback, useRequirements } from "@/lib/hooks/queries";

const feedbackSchema = z.object({
  content: z.string().min(10, "请描述至少 10 个字符的变更意图"),
});
type FeedbackValues = z.infer<typeof feedbackSchema>;

export function VersionsScreen() {
  const projectId = String(useParams<{ id: string }>().id);
  const router = useRouter();
  const requirements = useRequirements(projectId);
  const artifacts = useArtifacts(projectId);
  const feedback = useFeedback(projectId);
  const createFeedback = useCreateFeedback(projectId);
  const applyFeedback = useApplyFeedback(projectId);
  const [preview, setPreview] = useState<Feedback>();
  const {
    register,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<FeedbackValues>({ resolver: zodResolver(feedbackSchema) });

  async function submit(values: FeedbackValues) {
    const item = await createFeedback.mutateAsync({
      content: values.content,
      baselineVersionNo: artifacts.data?.versionNo ?? requirements.data?.length ?? 1,
    });
    setPreview(item);
    reset();
  }

  async function apply() {
    if (!preview) return;
    const application = await applyFeedback.mutateAsync(preview.id);
    setPreview(application.feedback);
    router.push(`/projects/${projectId}/runs/${application.run.id}`);
  }

  if (requirements.isLoading) return <LoadingCards count={2} />;
  const versions = requirements.data ?? [];
  const current = versions.at(-1);
  const previous = versions.at(-2);
  return (
    <section className="screen">
      <header className="screen-header">
        <div>
          <p className="tiny">Feedback / Version history</p>
          <h1>版本与反馈</h1>
          <p className="muted">反馈绑定当前基线版本；应用后重新校验蓝图、接口和页面动作引用。</p>
        </div>
        <Badge tone="success">基线 v{artifacts.data?.versionNo ?? versions.length}</Badge>
      </header>
      <div className="two-col">
        <GlassCard strong>
          <h2 className="section-title">提交设计反馈</h2>
          <form className="auth-form" onSubmit={handleSubmit(submit)}>
            <Field label="需要修改的范围、规则或交互" error={errors.content?.message}>
              <Textarea placeholder="例如：投递不可删除，只允许求职者在筛选前撤回，并保留状态历史。" {...register("content")} />
            </Field>
            <Button type="submit" disabled={createFeedback.isPending}>
              {createFeedback.isPending ? "正在保存..." : "分析变更影响"}
            </Button>
          </form>
          <div className="divider" />
          <h2 className="section-title">历史反馈</h2>
          <div className="list">
            {(feedback.data ?? []).map((item) => (
              <div className="list-row" key={item.id}>
                <div className="between">
                  <span className="tiny">基于 v{item.baselineVersionNo} · {formatDate(item.createdAt)}</span>
                  <Badge tone={item.status === "applied" ? "success" : "warning"}>{item.status}</Badge>
                </div>
                <p style={{ margin: "10px 0 0" }}>{item.content}</p>
              </div>
            ))}
          </div>
        </GlassCard>
        <GlassCard>
          <h2 className="section-title">基础版本对比</h2>
          {previous && current ? (
            <>
              <div className="list-row">
                <div className="between"><strong>v{previous.versionNo}</strong><span className="tiny">{formatDate(previous.createdAt)}</span></div>
                <p className="muted" style={{ fontSize: 13 }}>{previous.rawRequirement}</p>
              </div>
              <div className="list-row" style={{ marginTop: 10 }}>
                <div className="between"><strong>v{current.versionNo}</strong><Badge tone="success">当前</Badge></div>
                <p className="muted" style={{ fontSize: 13 }}>{current.rawRequirement}</p>
              </div>
              <div className="divider" />
              <div className="tag-row">
                <span className="badge badge-success">+ StageHistory</span>
                <span className="badge badge-success">+ 状态审计规则</span>
                <span className="badge">API 引用已重校验</span>
              </div>
            </>
          ) : (
            <p className="muted">提交反馈并应用后将产生可对比的后续版本。</p>
          )}
        </GlassCard>
      </div>
      {preview ? (
        <Modal title="反馈影响摘要" onClose={() => setPreview(undefined)}>
          <p className="muted">{preview.content}</p>
          <div className="list" style={{ margin: "18px 0" }}>
            {preview.changes.map((change) => <div className="list-row" key={change}>+ {change}</div>)}
          </div>
          {preview.status === "applied" ? (
            <Badge tone="success">修订生成已启动</Badge>
          ) : (
            <Button disabled={applyFeedback.isPending} onClick={() => void apply()}>
              {applyFeedback.isPending ? "正在启动..." : "应用反馈并重新生成"}
            </Button>
          )}
        </Modal>
      ) : null}
    </section>
  );
}
