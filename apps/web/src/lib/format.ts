import type { ProjectStatus, RunStatus } from "@/lib/api/contracts";

export function formatDate(date: string) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

export const projectStatusLabel: Record<ProjectStatus, string> = {
  draft: "草稿",
  generating: "生成中",
  ready: "已就绪",
  iterating: "迭代中",
  archived: "已归档",
};

export const runStatusLabel: Record<RunStatus, string> = {
  queued: "等待执行",
  running: "生成中",
  awaiting_confirmation: "等待确认",
  partially_completed: "部分完成",
  succeeded: "生成完成",
  failed: "生成失败",
  cancelled: "已取消",
};
