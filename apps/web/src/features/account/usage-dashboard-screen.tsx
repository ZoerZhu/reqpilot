"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, Minimize2 } from "lucide-react";

import { Button, GlassCard } from "@/components/ui";
import { DraggableFloatingPanel } from "@/features/account/draggable-floating-panel";
import { api } from "@/lib/api/client";
import type { ModelUsage, UsageSummary } from "@/lib/api/contracts";

export function UsageDashboardScreen() {
  const [usage, setUsage] = useState<UsageSummary>();
  const [minimized, setMinimized] = useState(false);
  const [message, setMessage] = useState<string>();
  const [viewMode, setViewMode] = useState<"all" | "model">("all");
  const [selectedModelIdx, setSelectedModelIdx] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const maxTokens = useMemo(() => Math.max(...(usage?.daily.map((point) => point.totalTokens) ?? [1]), 1), [usage]);
  const activeDaily = viewMode === "all" ? usage?.daily : usage?.byModel[selectedModelIdx]?.daily;
  const activeMaxTokens = useMemo(
    () => Math.max(...(activeDaily?.map((point) => point.totalTokens) ?? [1]), 1),
    [activeDaily],
  );

  function navigateModel(direction: -1 | 1) {
    if (!usage || !usage.byModel.length) return;
    if (viewMode === "all") {
      setViewMode("model");
      setSelectedModelIdx(direction === 1 ? 0 : usage.byModel.length - 1);
      return;
    }
    const next = selectedModelIdx + direction;
    if (next < 0 || next >= usage.byModel.length) {
      setViewMode("all");
    } else {
      setSelectedModelIdx(next);
    }
  }

  function selectFromDropdown(value: string) {
    setDropdownOpen(false);
    if (value === "all") {
      setViewMode("all");
      return;
    }
    const idx = usage?.byModel.findIndex((m) => m.model === value) ?? -1;
    if (idx >= 0) {
      setViewMode("model");
      setSelectedModelIdx(idx);
    }
  }

  const currentModel = viewMode === "all" ? null : usage?.byModel[selectedModelIdx] ?? null;

  const floatingUsage: UsageSummary | ModelUsage | undefined =
    viewMode === "all" ? usage : currentModel ?? undefined;

  return (
    <>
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
          <GlassCard strong className="floating-placeholder">
            <p className="section-title">调用统计已缩为浮窗</p>
            <p className="muted">浮窗展示关键消耗指标与趋势图表，支持全体/单模型切换。</p>
          </GlassCard>
        ) : null}
      </section>
      {usage && minimized ? (
        <UsageFloatingPanel
          usage={usage}
          floatingUsage={floatingUsage!}
          viewMode={viewMode}
          selectedModelIdx={selectedModelIdx}
          dropdownOpen={dropdownOpen}
          dropdownRef={dropdownRef}
          activeMaxTokens={activeMaxTokens}
          onRestore={() => setMinimized(false)}
          onNavigate={navigateModel}
          onSelectDropdown={selectFromDropdown}
          onToggleDropdown={() => setDropdownOpen((prev) => !prev)}
        />
      ) : null}
    </>
  );
}

function UsageFloatingPanel({
  usage,
  floatingUsage,
  viewMode,
  selectedModelIdx,
  dropdownOpen,
  dropdownRef,
  activeMaxTokens,
  onRestore,
  onNavigate,
  onSelectDropdown,
  onToggleDropdown,
}: {
  usage: UsageSummary;
  floatingUsage: UsageSummary | ModelUsage;
  viewMode: "all" | "model";
  selectedModelIdx: number;
  dropdownOpen: boolean;
  dropdownRef: React.RefObject<HTMLDivElement | null>;
  activeMaxTokens: number;
  onRestore: () => void;
  onNavigate: (dir: -1 | 1) => void;
  onSelectDropdown: (value: string) => void;
  onToggleDropdown: () => void;
}) {
  const totalTokens = floatingUsage.totalTokens;
  const isAll = viewMode === "all";
  const label = isAll ? "全部模型" : usage.byModel[selectedModelIdx]?.model ?? "";
  const modelCount = usage.byModel.length;
  const calls = isAll ? (floatingUsage as UsageSummary).totalCalls : (floatingUsage as ModelUsage).calls;
  const costValue = isAll ? (floatingUsage as UsageSummary).estimatedCostUsd : (floatingUsage as ModelUsage).costEstimate;

  const billableInput = Math.max(floatingUsage.inputTokens - floatingUsage.cachedInputTokens, 0);
  const tokenSegments = [
    { label: "输入", value: billableInput },
    { label: "缓存输入", value: floatingUsage.cachedInputTokens },
    { label: "输出", value: floatingUsage.outputTokens },
    { label: "推理", value: floatingUsage.reasoningTokens },
  ];
  const segmentTotal = Math.max(tokenSegments.reduce((t, s) => t + s.value, 0), 1);
  let cursor = 0;
  const gradient = tokenSegments
    .map((seg) => {
      const start = cursor;
      cursor += (seg.value / segmentTotal) * 100;
      const colors = ["#111112", "#515258", "#8d8e93", "#c7c8cb"];
      return `${colors[tokenSegments.indexOf(seg)]} ${start}% ${cursor}%`;
    })
    .join(", ");

  const isSummary = "byProvider" in floatingUsage;

  return (
    <DraggableFloatingPanel title="调用统计" wide onRestore={onRestore}>
      <div className="floating-model-nav" ref={dropdownRef}>
        <button className="floating-nav-arrow" type="button" aria-label="上一个" onClick={() => onNavigate(-1)} disabled={isAll && modelCount === 0}>
          <ChevronLeft size={16} />
        </button>
        <div className="floating-model-selector">
          <button className="floating-model-select-btn" type="button" onClick={onToggleDropdown}>
            <span>{label}</span>
            <span className="floating-model-count">{isAll ? `共 ${modelCount} 个模型` : `${selectedModelIdx + 1}/${modelCount}`}</span>
          </button>
          {dropdownOpen ? (
            <div className="floating-model-dropdown">
              <button
                className={`floating-model-option ${isAll ? "active" : ""}`}
                type="button"
                onClick={() => onSelectDropdown("all")}
              >
                全部模型
              </button>
              {usage.byModel.map((model, idx) => (
                <button
                  key={model.model}
                  className={`floating-model-option ${!isAll && idx === selectedModelIdx ? "active" : ""}`}
                  type="button"
                  onClick={() => onSelectDropdown(model.model)}
                >
                  {model.model}
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <button className="floating-nav-arrow" type="button" aria-label="下一个" onClick={() => onNavigate(1)} disabled={isAll && modelCount === 0}>
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="floating-usage-metrics">
        <UsageMetric label="总 Token" value={totalTokens.toLocaleString()} />
        <UsageMetric label="调用次数" value={String(calls)} />
        <UsageMetric label="命中率" value={`${floatingUsage.cacheHitRate}%`} />
        <UsageMetric label="成功率" value={`${floatingUsage.successRate}%`} />
        <UsageMetric label="平均耗时" value={`${floatingUsage.averageLatencyMs} ms`} />
        <UsageMetric label="费用" value={`$${costValue.toFixed(2)}`} />
      </div>
      <div className="floating-usage-section">
        <p className="section-title">近 7 天消耗趋势</p>
        <div className="floating-usage-chart" aria-label="最近七天 Token 消耗">
          {(floatingUsage.daily ?? []).map((point) => (
            <div className="floating-chart-column" key={point.label}>
              <span
                className="floating-chart-bar"
                style={{ height: `${Math.max(6, (point.totalTokens / activeMaxTokens) * 80)}px` }}
                title={`${point.totalTokens} tokens / ${point.calls} calls`}
              />
              <strong>{point.totalTokens ? `${Math.round(point.totalTokens / 100) / 10}k` : "0"}</strong>
              <small>{point.label}</small>
            </div>
          ))}
        </div>
      </div>
      <div className="floating-usage-section floating-donut-section">
        <p className="section-title">Token 构成</p>
        <div className="floating-donut-row">
          <div className="floating-donut" style={{ background: `conic-gradient(${gradient})` }}>
            <span>{totalTokens.toLocaleString()}</span>
          </div>
          <div className="floating-legend">
            {tokenSegments.map((seg, i) => (
              <p key={seg.label}><i className={`legend-color color-${i + 1}`} />{seg.label}<strong>{seg.value.toLocaleString()}</strong></p>
            ))}
          </div>
        </div>
      </div>
      {isSummary ? (
        <div className="floating-usage-section">
          <p className="section-title">服务商分布</p>
          {(floatingUsage as UsageSummary).byProvider.length ? (floatingUsage as UsageSummary).byProvider
            .sort((a, b) => b.totalTokens - a.totalTokens)
            .map((provider) => {
              const pMax = Math.max(...(floatingUsage as UsageSummary).byProvider.map((p) => p.totalTokens), 1);
              return (
                <div className="provider-usage" key={provider.provider}>
                  <div className="between tiny"><span>{provider.provider}</span><span>{provider.calls} 次 · ${provider.costEstimate.toFixed(2)}</span></div>
                  <div className="provider-track"><span style={{ width: `${(provider.totalTokens / pMax) * 100}%` }} /></div>
                  <p className="tiny">{provider.totalTokens.toLocaleString()} tokens</p>
                </div>
              );
            }) : <p className="muted">暂无调用记录</p>}
        </div>
      ) : null}
    </DraggableFloatingPanel>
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
