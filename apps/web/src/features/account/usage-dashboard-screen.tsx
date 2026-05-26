"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Minimize2 } from "lucide-react";

import { Button, GlassCard } from "@/components/ui";
import { DraggableFloatingPanel } from "@/features/account/draggable-floating-panel";
import { api } from "@/lib/api/client";
import type { UsageSummary } from "@/lib/api/contracts";

export function UsageDashboardScreen() {
  const [usage, setUsage] = useState<UsageSummary>();
  const [minimized, setMinimized] = useState(false);
  const [message, setMessage] = useState<string>();

  useEffect(() => {
    let disposed = false;
    api.account.usage()
      .then((data) => {
        if (!disposed) setUsage(data);
      })
      .catch((error) => {
        if (!disposed) setMessage(error instanceof Error ? error.message : "调用统计加载失败。");
      });
    return () => {
      disposed = true;
    };
  }, []);

  const maxTokens = useMemo(() => Math.max(...(usage?.daily.map((point) => point.totalTokens) ?? [1]), 1), [usage]);

  return (
    <section className="screen account-screen">
      <header className="screen-header">
        <div>
          <p className="tiny">账户设置</p>
          <h1>调用统计</h1>
          <p className="muted">查看 Agent 服务的 Token 消耗、费用、性能和服务商分布。</p>
        </div>
        <Button variant="secondary" type="button" onClick={() => setMinimized(true)} disabled={!usage || minimized}>
          <Minimize2 size={15} /> 缩为浮窗
        </Button>
      </header>
      {!usage && !message ? <GlassCard strong><p className="tiny">正在读取模型调用统计...</p></GlassCard> : null}
      {message ? <GlassCard strong><p className="error-text">{message}</p></GlassCard> : null}
      {usage && !minimized ? <UsageDashboard usage={usage} maxTokens={maxTokens} /> : null}
      {usage && minimized ? (
        <>
          <GlassCard strong className="floating-placeholder">
            <p className="section-title">调用统计已缩为浮窗</p>
            <p className="muted">浮窗保留关键消耗指标，展开后可查看服务商与趋势图表。</p>
          </GlassCard>
          <DraggableFloatingPanel title="调用统计" onRestore={() => setMinimized(false)}>
            <div className="floating-metrics">
              <UsageMetric label="总 Token" value={usage.totalTokens.toLocaleString()} />
              <UsageMetric label="费用" value={`$${usage.estimatedCostUsd.toFixed(2)}`} />
              <UsageMetric label="命中率" value={`${usage.cacheHitRate}%`} />
              <UsageMetric label="成功率" value={`${usage.successRate}%`} />
            </div>
            <div className="floating-spark">
              {usage.daily.map((point) => (
                <span key={point.label} style={{ height: `${Math.max(7, (point.totalTokens / maxTokens) * 48)}px` }} title={`${point.label} ${point.totalTokens} tokens`} />
              ))}
            </div>
          </DraggableFloatingPanel>
        </>
      ) : null}
    </section>
  );
}

function UsageDashboard({ usage, maxTokens }: { usage: UsageSummary; maxTokens: number }) {
  const billableInput = Math.max(usage.inputTokens - usage.cachedInputTokens, 0);
  const tokenSegments = [
    { label: "输入", value: billableInput },
    { label: "缓存输入", value: usage.cachedInputTokens },
    { label: "输出", value: usage.outputTokens },
    { label: "推理", value: usage.reasoningTokens },
  ];
  const segmentTotal = Math.max(tokenSegments.reduce((total, item) => total + item.value, 0), 1);
  let cursor = 0;
  const gradient = tokenSegments.map((item, index) => {
    const start = cursor;
    cursor += (item.value / segmentTotal) * 100;
    const colors = ["#111112", "#515258", "#8d8e93", "#c7c8cb"];
    return `${colors[index]} ${start}% ${cursor}%`;
  }).join(", ");
  const providerMax = Math.max(...usage.byProvider.map((provider) => provider.totalTokens), 1);

  return (
    <div className="usage-dashboard">
      <div className="usage-metrics dashboard-metrics">
        <UsageMetric label="总 Token" value={usage.totalTokens.toLocaleString()} />
        <UsageMetric label="调用次数" value={String(usage.totalCalls)} />
        <UsageMetric label="缓存命中率" value={`${usage.cacheHitRate}%`} />
        <UsageMetric label="平均耗时" value={`${usage.averageLatencyMs} ms`} />
        <UsageMetric label="成功率" value={`${usage.successRate}%`} />
        <UsageMetric label="预估费用" value={`$${usage.estimatedCostUsd.toFixed(2)}`} />
      </div>
      <div className="usage-layout">
        <GlassCard strong className="usage-large-card">
          <div className="between">
            <p className="section-title">近 7 天消耗趋势</p>
            <p className="tiny">Token / Calls</p>
          </div>
          <div className="usage-chart usage-chart-large" aria-label="最近七天 Token 消耗">
            {usage.daily.map((point) => (
              <div className="usage-column" key={point.label}>
                <span className="usage-bar" style={{ height: `${Math.max(7, (point.totalTokens / maxTokens) * 150)}px` }} title={`${point.totalTokens} tokens / ${point.calls} calls`} />
                <strong>{point.totalTokens ? `${Math.round(point.totalTokens / 100) / 10}k` : "0"}</strong>
                <small>{point.label}</small>
              </div>
            ))}
          </div>
        </GlassCard>
        <GlassCard strong className="token-card">
          <p className="section-title">Token 构成</p>
          <div className="donut-layout">
            <div className="token-donut" style={{ background: `conic-gradient(${gradient})` }}>
              <span>{usage.totalTokens.toLocaleString()}</span>
            </div>
            <div className="token-legend">
              {tokenSegments.map((segment, index) => (
                <p key={segment.label}><i className={`legend-color color-${index + 1}`} />{segment.label}<strong>{segment.value.toLocaleString()}</strong></p>
              ))}
            </div>
          </div>
        </GlassCard>
        <GlassCard strong className="provider-card">
          <p className="section-title">服务商分布</p>
          {usage.byProvider.length ? usage.byProvider.map((provider) => (
            <div className="provider-usage" key={provider.provider}>
              <div className="between tiny"><span>{provider.provider}</span><span>{provider.calls} 次 · ${provider.costEstimate.toFixed(2)}</span></div>
              <div className="provider-track"><span style={{ width: `${(provider.totalTokens / providerMax) * 100}%` }} /></div>
              <p className="tiny">{provider.totalTokens.toLocaleString()} tokens</p>
            </div>
          )) : <p className="muted">暂无调用记录，运行 Agent 任务后将在此显示分布。</p>}
        </GlassCard>
        <GlassCard strong className="quality-card">
          <p className="section-title">服务质量</p>
          <div className="quality-grid">
            <div className="quality-ring" style={{ "--meter": `${usage.successRate}%` } as CSSProperties}>
              <strong>{usage.successRate}%</strong><span>成功率</span>
            </div>
            <div className="quality-details">
              <UsageMetric label="缓存复用" value={`${usage.cachedInputTokens.toLocaleString()} tokens`} />
              <UsageMetric label="推理消耗" value={`${usage.reasoningTokens.toLocaleString()} tokens`} />
            </div>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}

function UsageMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="usage-metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
