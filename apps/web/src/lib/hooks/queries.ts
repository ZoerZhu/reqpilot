"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { CreateProjectInput, ExportPackage, ProjectUpdateInput, StartRunInput } from "@/lib/api/contracts";
import { api, dataMode, resolveEventUrl } from "@/lib/api/client";

export const queryKeys = {
  projects: ["projects"] as const,
  project: (id: string) => ["project", id] as const,
  requirements: (id: string) => ["requirements", id] as const,
  run: (id: string) => ["run", id] as const,
  artifacts: (id: string) => ["artifacts", id] as const,
  feedback: (id: string) => ["feedback", id] as const,
};

export function useProjects() {
  return useQuery({ queryKey: queryKeys.projects, queryFn: () => api.projects.list() });
}

export function useProject(projectId: string) {
  return useQuery({
    queryKey: queryKeys.project(projectId),
    queryFn: () => api.projects.get(projectId),
    enabled: Boolean(projectId),
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateProjectInput) => api.projects.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.projects }),
  });
}

export function useUpdateProject(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ProjectUpdateInput) => api.projects.update(projectId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.projects });
      queryClient.invalidateQueries({ queryKey: queryKeys.project(projectId) });
    },
  });
}

export function useRequirements(projectId: string) {
  return useQuery({
    queryKey: queryKeys.requirements(projectId),
    queryFn: () => api.requirements.list(projectId),
    enabled: Boolean(projectId),
  });
}

export function useRequirementDiff(projectId: string, fromVersionId?: string, toVersionId?: string) {
  return useQuery({
    queryKey: ["requirement-diff", projectId, fromVersionId, toVersionId] as const,
    queryFn: () => api.requirements.diff(projectId, fromVersionId!, toVersionId!),
    enabled: Boolean(projectId && fromVersionId && toVersionId && fromVersionId !== toVersionId),
  });
}

export function useSaveRequirement(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (rawRequirement: string) => api.requirements.create(projectId, rawRequirement),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.requirements(projectId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.project(projectId) });
    },
  });
}

export function useActivateRequirement(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (requirementVersionId: string) => api.requirements.activate(projectId, requirementVersionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.requirements(projectId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.project(projectId) });
    },
  });
}

export function useArtifacts(projectId: string) {
  return useQuery({
    queryKey: queryKeys.artifacts(projectId),
    queryFn: () => api.artifacts.getBundle(projectId),
    enabled: Boolean(projectId),
    retry: false,
  });
}

export function useRun(runId: string) {
  return useQuery({
    queryKey: queryKeys.run(runId),
    queryFn: () => api.runs.get(runId),
    enabled: Boolean(runId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "succeeded" || status === "failed" || status === "cancelled" ? false : 700;
    },
  });
}

export function useRunEvents(runId: string, active: boolean) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (dataMode !== "api" || !active || !runId) return;
    const events = new EventSource(resolveEventUrl(`/generation-runs/${runId}/events`), { withCredentials: true });
    const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.run(runId) });
    ["step.started", "gate.waiting", "artifact.ready", "run.completed"].forEach((name) =>
      events.addEventListener(name, refresh),
    );
    events.onerror = refresh;
    return () => events.close();
  }, [active, queryClient, runId]);
}

export function useStartRun(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: StartRunInput) => api.runs.start(projectId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.project(projectId) }),
  });
}

export function useFeedback(projectId: string) {
  return useQuery({
    queryKey: queryKeys.feedback(projectId),
    queryFn: () => api.feedback.list(projectId),
    enabled: Boolean(projectId),
  });
}

export function useCreateFeedback(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ content, baselineVersionNo }: { content: string; baselineVersionNo: number }) =>
      api.feedback.create(projectId, content, baselineVersionNo),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.feedback(projectId) }),
  });
}

export function useApplyFeedback(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (feedbackId: string) => api.feedback.apply(feedbackId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.feedback(projectId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.project(projectId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.requirements(projectId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.artifacts(projectId) });
    },
  });
}

export function useCreateExport(projectId: string) {
  return useMutation({
    mutationFn: ({ format, versionNo }: { format: ExportPackage["format"]; versionNo: number }) =>
      api.exports.create(projectId, format, versionNo),
  });
}
