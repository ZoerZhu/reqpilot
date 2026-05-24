"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRightFromLine,
  Boxes,
  Download,
  FileDiff,
  FolderKanban,
  LayoutDashboard,
  PencilRuler,
  Waypoints,
} from "lucide-react";

import { Button } from "@/components/ui";
import { api, authMode, dataMode } from "@/lib/api/client";
import { useSessionStore } from "@/lib/stores/session";

const baseLinks = [{ href: "/projects", label: "所有项目", icon: FolderKanban }];

function isActive(pathname: string, href: string) {
  const isNestedProjectRoute = href.split("/").length > 3;
  return pathname === href || (isNestedProjectRoute && pathname.startsWith(href));
}

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const session = useSessionStore((state) => state.session);
  const hydrated = useSessionStore((state) => state.hydrated);
  const signIn = useSessionStore((state) => state.signIn);
  const signOut = useSessionStore((state) => state.signOut);
  const [checkingIdentity, setCheckingIdentity] = useState(authMode === "api");
  const [redirectingHome, setRedirectingHome] = useState(false);
  const projectMatch = pathname.match(/^\/projects\/([^/]+)/);
  const projectId = projectMatch?.[1] && projectMatch[1] !== "new" ? projectMatch[1] : undefined;
  const projectLinks = projectId
    ? [
        { href: `/projects/${projectId}`, label: "项目概览", icon: LayoutDashboard },
        { href: `/projects/${projectId}/requirements`, label: "需求与范围", icon: PencilRuler },
        { href: `/projects/${projectId}/studio`, label: "设计工作台", icon: Boxes },
        { href: `/projects/${projectId}/versions`, label: "版本与反馈", icon: FileDiff },
        { href: `/projects/${projectId}/exports`, label: "导出中心", icon: Download },
      ]
    : [];

  useEffect(() => {
    if (!hydrated || redirectingHome || authMode === "api") return;
    if (!session) router.replace(`/?auth=login&next=${encodeURIComponent(pathname)}`);
  }, [hydrated, pathname, redirectingHome, router, session]);

  useEffect(() => {
    if (!hydrated || redirectingHome || authMode !== "api") return;
    api.auth.me()
      .then((user) => signIn({ user }))
      .catch(() => {
        signOut();
        router.replace(`/?auth=login&next=${encodeURIComponent(pathname)}`);
      })
      .finally(() => setCheckingIdentity(false));
  }, [hydrated, pathname, redirectingHome, router, signIn, signOut]);

  if (!hydrated || checkingIdentity || !session) {
    return (
      <div className="auth-wrap">
        <div className="skeleton" style={{ width: 360 }} />
      </div>
    );
  }

  return (
    <div className="workspace">
      <aside className="workspace-sidebar">
        <Link className="brand sidebar-brand" href="/projects">
          <span className="brand-mark">R</span> ReqPilot
        </Link>
        <nav className="sidebar-group">
          <p className="sidebar-label">Workspace</p>
          {baseLinks.map(({ href, label, icon: Icon }) => (
            <Link className={`sidebar-link ${isActive(pathname, href) ? "active" : ""}`} href={href} key={href}>
              <Icon size={17} /> {label}
            </Link>
          ))}
          <Link className={`sidebar-link ${pathname === "/projects/new" ? "active" : ""}`} href="/projects/new">
            <Waypoints size={17} /> 新建项目
          </Link>
        </nav>
        {projectLinks.length ? (
          <nav className="sidebar-group">
            <p className="sidebar-label">Current Project</p>
            {projectLinks.map(({ href, label, icon: Icon }) => (
              <Link className={`sidebar-link ${isActive(pathname, href) ? "active" : ""}`} href={href} key={href}>
                <Icon size={17} /> {label}
              </Link>
            ))}
          </nav>
        ) : null}
        <section className="sidebar-account glass">
          <span className="avatar">{session.user.displayName.slice(0, 1).toUpperCase()}</span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="tiny" style={{ color: "var(--ink)" }}>{session.user.displayName}</div>
            <div className="tiny">{authMode === "api" ? "Secure session" : dataMode === "mock" ? "Demo data" : "API connected"}</div>
          </div>
          <button
            className="btn btn-ghost"
            style={{ height: 34, padding: 6 }}
            aria-label="退出登录"
            onClick={() => {
              setRedirectingHome(true);
              void api.auth.logout().catch(() => undefined);
              signOut();
              router.replace("/");
            }}
          >
            <ArrowRightFromLine size={15} />
          </button>
        </section>
      </aside>
      <main className="workspace-content">
        <header className="topbar">
          <p className="breadcrumb">ReqPilot / 产品设计空间</p>
          <Button variant="secondary" onClick={() => router.push("/projects/new")}>新建项目</Button>
        </header>
        {children}
      </main>
    </div>
  );
}
