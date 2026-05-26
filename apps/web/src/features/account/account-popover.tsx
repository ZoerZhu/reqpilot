"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, ChevronRight, LogOut, SlidersHorizontal, UserRound } from "lucide-react";

import type { User } from "@/lib/api/contracts";

const accountLinks = [
  { href: "/account/profile", label: "个人账户", icon: UserRound },
  { href: "/account/models", label: "模型配置", icon: SlidersHorizontal },
  { href: "/account/usage", label: "调用统计", icon: Activity },
];

export function AccountPopover({
  open,
  user,
  onClose,
  onLogout,
}: {
  open: boolean;
  user: User;
  onClose: () => void;
  onLogout: () => void;
}) {
  const pathname = usePathname();

  return (
    <section className={`account-menu glass-strong ${open ? "open" : ""}`} aria-label="账户菜单" aria-hidden={!open} inert={!open}>
      <div className="account-menu-user">
        <span className="avatar">{user.displayName.slice(0, 1).toUpperCase()}</span>
        <span className="account-identity">
          <strong>{user.displayName}</strong>
          <span>{user.email}</span>
        </span>
      </div>
      <div className="account-menu-divider" />
      <nav className="account-menu-links">
        {accountLinks.map(({ href, label, icon: Icon }) => (
          <Link className={`account-menu-link ${pathname === href ? "active" : ""}`} href={href} key={href} onClick={onClose}>
            <Icon size={17} />
            <span>{label}</span>
            <ChevronRight className="account-menu-arrow" size={15} />
          </Link>
        ))}
      </nav>
      <div className="account-menu-divider" />
      <button className="account-menu-link" type="button" onClick={onLogout}>
        <LogOut size={17} />
        <span>退出登录</span>
      </button>
    </section>
  );
}
