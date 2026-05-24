"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { api, authMode } from "@/lib/api/client";
import { useSessionStore } from "@/lib/stores/session";
import { Button, Field, Input } from "@/components/ui";

const authSchema = z.object({
  displayName: z.string().min(2, "名称至少 2 个字符"),
  email: z.email("请输入有效邮箱"),
  password: z.string().min(8, "密码至少 8 位"),
});

type AuthValues = z.infer<typeof authSchema>;

export function AuthForm({
  mode,
  destination = "/projects",
  onModeChange,
}: {
  mode: "login" | "register";
  destination?: string;
  onModeChange: (mode: "login" | "register") => void;
}) {
  const router = useRouter();
  const signIn = useSessionStore((state) => state.signIn);
  const [requestError, setRequestError] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AuthValues>({
    resolver: zodResolver(authSchema),
    defaultValues: {
      displayName: mode === "login" ? "Demo User" : "",
      email: mode === "login" ? "student@reqpilot.dev" : "",
      password: mode === "login" ? "demo1234" : "",
    },
  });

  async function onSubmit(values: AuthValues) {
    setRequestError(undefined);
    try {
      const session =
        mode === "login"
          ? await api.auth.login(values.email, values.password)
          : await api.auth.register(values.displayName, values.email, values.password);
      signIn(session);
      router.replace(destination);
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : "认证失败，请稍后重试");
    }
  }

  return (
    <div className="auth-panel-content" key={mode}>
      <h1>{mode === "login" ? "欢迎回来" : "创建工作空间"}</h1>
      <p className="muted">
        {mode === "login" ? "登录后继续你的需求设计与原型生成流程。" : "注册后将自动创建你的个人项目空间。"}
      </p>
      <form className="auth-form" onSubmit={handleSubmit(onSubmit)}>
        {mode === "register" ? (
          <Field label="显示名称" error={errors.displayName?.message}>
            <Input placeholder="你的名称" autoFocus {...register("displayName")} />
          </Field>
        ) : null}
        <Field label="邮箱" error={errors.email?.message}>
          <Input type="email" autoFocus={mode === "login"} autoComplete="email" placeholder="you@example.com" {...register("email")} />
        </Field>
        <Field label="密码" error={errors.password?.message}>
          <Input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} {...register("password")} />
        </Field>
        {requestError ? <p className="error-text">{requestError}</p> : null}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "正在处理..." : mode === "login" ? "登录并继续" : "注册并继续"}
        </Button>
      </form>
      <div className="divider" />
      <p className="auth-switch">
        {mode === "login" ? "还没有账号？" : "已有账号？"}
        <button className="auth-switch-button" type="button" onClick={() => onModeChange(mode === "login" ? "register" : "login")}>
          {mode === "login" ? "前往注册" : "返回登录"}
        </button>
      </p>
      <p className="tiny auth-security-note">
        {authMode === "api" ? "密码通过安全接口校验，登录状态由 HttpOnly Cookie 管理。" : "演示模式账号：student@reqpilot.dev / demo1234"}
      </p>
    </div>
  );
}
