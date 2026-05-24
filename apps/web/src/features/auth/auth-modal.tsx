"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

import { AuthForm } from "@/features/auth/auth-form";

type AuthMode = "login" | "register";

export function AuthModal({
  mode,
  destination,
  onClose,
  onModeChange,
}: {
  mode: AuthMode;
  destination: string;
  onClose: () => void;
  onModeChange: (mode: AuthMode) => void;
}) {
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);

  const dismiss = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    window.setTimeout(onClose, 250);
  }, [onClose]);

  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        dismiss();
      }
    }
    document.addEventListener("keydown", closeOnEscape);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.style.overflow = "";
    };
  }, [dismiss]);

  return (
    <div className={`auth-modal-backdrop ${closing ? "closing" : ""}`} onMouseDown={dismiss} role="presentation">
      <section className="auth-modal-sheet glass-strong" role="dialog" aria-modal="true" aria-label={mode === "login" ? "登录" : "注册"} onMouseDown={(event) => event.stopPropagation()}>
        <header className="auth-modal-top">
          <div className="brand">
            <span className="brand-mark">R</span>
            ReqPilot
          </div>
          <button className="auth-close" type="button" aria-label="关闭" onClick={dismiss}>
            <X size={17} />
          </button>
        </header>
        <AuthForm key={mode} mode={mode} destination={destination} onModeChange={onModeChange} />
      </section>
    </div>
  );
}
