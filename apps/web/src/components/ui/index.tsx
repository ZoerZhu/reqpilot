"use client";

import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import clsx from "clsx";

export function Button({
  className,
  variant = "primary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
}) {
  return <button className={clsx("btn", `btn-${variant}`, className)} {...props} />;
}

export function GlassCard({ children, className, strong = false }: { children: ReactNode; className?: string; strong?: boolean }) {
  return <section className={clsx(strong ? "glass-strong" : "glass", "surface", className)}>{children}</section>;
}

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {error ? <span className="error-text">{error}</span> : null}
    </label>
  );
}

export function Input({ icon, ...props }: InputHTMLAttributes<HTMLInputElement> & { icon?: ReactNode }) {
  if (icon) {
    return (
      <div className="input-with-icon">
        <span className="input-icon">{icon}</span>
        <input className={clsx("input", props.className)} {...props} />
      </div>
    );
  }
  return <input className={clsx("input", props.className)} {...props} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={clsx("textarea", props.className)} {...props} />;
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "success" | "warning" }) {
  return (
    <span className={clsx("badge", tone !== "neutral" && `badge-${tone}`)}>
      <span className="dot" />
      {children}
    </span>
  );
}

export function Progress({ value }: { value: number }) {
  return (
    <div className="progress" aria-label={`进度 ${value}%`}>
      <div className="progress-bar" style={{ width: `${value}%` }} />
    </div>
  );
}

export function LoadingCards({ count = 3 }: { count?: number }) {
  return (
    <div className="card-grid">
      {Array.from({ length: count }, (_, index) => (
        <div className="skeleton" key={index} />
      ))}
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <div>
        <h3 className="section-title">{title}</h3>
        <p className="muted">{description}</p>
        {action ? <div className="action-row" style={{ justifyContent: "center", marginTop: 18 }}>{action}</div> : null}
      </div>
    </div>
  );
}

export function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="modal glass-strong" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(event) => event.stopPropagation()}>
        <div className="between">
          <h2 className="section-title" style={{ marginBottom: 0 }}>{title}</h2>
          <Button variant="ghost" onClick={onClose} aria-label="关闭">关闭</Button>
        </div>
        <div className="divider" />
        {children}
      </section>
    </div>
  );
}
