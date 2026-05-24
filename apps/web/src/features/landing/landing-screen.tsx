"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Braces, GitBranch, ShieldCheck } from "lucide-react";

import { AuthModal } from "@/features/auth/auth-modal";
import { useSessionStore } from "@/lib/stores/session";

type OpenAuth = { mode: "login" | "register"; destination: string } | undefined;

export function LandingScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const session = useSessionStore((state) => state.session);
  const requestedMode = searchParams.get("auth") === "register" ? "register" : searchParams.get("auth") === "login" ? "login" : undefined;
  const requestedDestination = searchParams.get("next") ?? "/projects";
  const [openAuth, setOpenAuth] = useState<OpenAuth>(
    requestedMode ? { mode: requestedMode, destination: requestedDestination } : undefined,
  );

  function requireAuth(destination: string, mode: "login" | "register" = "login") {
    if (session) {
      router.push(destination);
      return;
    }
    setOpenAuth({ mode, destination });
  }

  return (
    <main className="page">
      <nav className="landing-nav glass">
        <Link className="brand" href="/">
          <span className="brand-mark">R</span>
          ReqPilot
        </Link>
        <div className="nav-actions">
          <Link className="btn btn-ghost" href="#capabilities">产品能力</Link>
          <button className="btn btn-secondary" onClick={() => requireAuth("/projects")}>登录</button>
          <button className="btn btn-primary" onClick={() => requireAuth("/projects/new")}>开始设计</button>
        </div>
      </nav>

      <section className="hero">
        <div className="eyebrow">AI 驱动的需求工程工作台</div>
        <h1>从模糊想法，到可验证的产品原型</h1>
        <p className="hero-description">
          将自然语言需求转换为统一蓝图、用户故事、ER 设计、OpenAPI 与安全可交互原型。
          每次生成都有确认、追踪与版本依据。
        </p>
        <div className="action-row hero-actions">
          <button className="btn btn-primary" onClick={() => requireAuth("/projects/new", "register")}>
            创建第一个项目 <ArrowRight size={16} />
          </button>
          <button className="btn btn-secondary" onClick={() => requireAuth("/projects")}>查看演示工作台</button>
        </div>
      </section>

      <section className="preview glass-strong" aria-label="工作台预览">
        <div className="preview-window">
          <aside className="preview-side">
            <div className="brand"><span className="brand-mark">R</span> ReqPilot</div>
            {["项目概览", "需求与范围", "生成运行", "设计工作台", "版本对比", "导出中心"].map((item, index) => (
              <div className={`preview-link ${index === 3 ? "active" : ""}`} key={item}>{item}</div>
            ))}
          </aside>
          <div className="preview-main">
            <header className="preview-header">
              <div>
                <p className="tiny">校园招聘简历投递系统 / v2</p>
                <h2>设计工作台</h2>
                <p className="muted">所有页面动作均已映射到生成 API</p>
              </div>
              <span className="badge badge-success"><span className="dot" />质量评分 96</span>
            </header>
            <div className="metric-row">
              <div className="metric"><span className="tiny">用户故事</span><strong className="metric-value">12</strong></div>
              <div className="metric"><span className="tiny">领域实体</span><strong className="metric-value">08</strong></div>
              <div className="metric"><span className="tiny">API 操作</span><strong className="metric-value">17</strong></div>
            </div>
            <div className="pipeline">
              {["范围确认", "统一蓝图", "一致性校验", "交互原型"].map((item) => (
                <div className="pipeline-step" key={item}><strong>{item}</strong><span className="tiny">已通过</span></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="feature-section" id="capabilities">
        <div className="feature-grid">
          <article className="feature-card glass">
            <span className="icon-box"><GitBranch size={19} /></span>
            <h3>统一蓝图</h3>
            <p>先生成可验证的结构化中间模型，再派生故事、数据、接口与页面，避免产物矛盾。</p>
          </article>
          <article className="feature-card glass">
            <span className="icon-box"><ShieldCheck size={19} /></span>
            <h3>安全原型</h3>
            <p>只渲染白名单 UISpec，不执行模型输出代码；预览行为保持安全且可追溯。</p>
          </article>
          <article className="feature-card glass">
            <span className="icon-box"><Braces size={19} /></span>
            <h3>工程交付</h3>
            <p>查看生成 OpenAPI、代码骨架和 Markdown 设计包，作为后续真实开发的起点。</p>
          </article>
        </div>
      </section>
      {openAuth ? (
        <AuthModal
          mode={openAuth.mode}
          destination={openAuth.destination}
          onModeChange={(mode) => setOpenAuth((previous) => previous ? { ...previous, mode } : undefined)}
          onClose={() => {
            setOpenAuth(undefined);
            if (requestedMode) router.replace("/");
          }}
        />
      ) : null}
    </main>
  );
}
