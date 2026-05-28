"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { GripHorizontal, Maximize2 } from "lucide-react";

const VIEWPORT_GAP = 16;

export function DraggableFloatingPanel({
  title,
  onRestore,
  children,
  wide = false,
}: {
  title: string;
  onRestore: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const panelRef = useRef<HTMLElement>(null);
  const dragRef = useRef<{ id: number; offX: number; offY: number } | null>(null);
  const rafRef = useRef(0);
  const priorBodyStyles = useRef({ overflow: "", userSelect: "", touchAction: "" });

  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  const clampPosition = useCallback((x: number, y: number) => {
    const el = panelRef.current;
    const width = el?.offsetWidth ?? (wide ? 520 : 354);
    const height = el?.offsetHeight ?? 200;
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = document.documentElement.clientHeight;
    const maxX = Math.max(VIEWPORT_GAP, viewportWidth - width - VIEWPORT_GAP);
    const maxY = Math.max(VIEWPORT_GAP, viewportHeight - height - VIEWPORT_GAP);
    return {
      x: Math.max(VIEWPORT_GAP, Math.min(x, maxX)),
      y: Math.max(VIEWPORT_GAP, Math.min(y, maxY)),
    };
  }, [wide]);

  const cleanup = useCallback(() => {
    dragRef.current = null;
    cancelAnimationFrame(rafRef.current);
    document.body.style.overflow = priorBodyStyles.current.overflow;
    document.body.style.userSelect = priorBodyStyles.current.userSelect;
    document.body.style.touchAction = priorBodyStyles.current.touchAction;
  }, []);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if ((e.target as HTMLElement).closest("button, select, input, textarea")) return;
      const el = panelRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      dragRef.current = {
        id: e.pointerId,
        offX: e.clientX - r.left,
        offY: e.clientY - r.top,
      };
      priorBodyStyles.current = {
        overflow: document.body.style.overflow,
        userSelect: document.body.style.userSelect,
        touchAction: document.body.style.touchAction,
      };
      document.body.style.overflow = "hidden";
      document.body.style.userSelect = "none";
      document.body.style.touchAction = "none";
      e.currentTarget.setPointerCapture(e.pointerId);
      e.preventDefault();
    },
    [],
  );

  useEffect(() => {
    function onPointerMove(e: globalThis.PointerEvent) {
      const d = dragRef.current;
      if (!d || d.id !== e.pointerId) return;

      if (e.buttons === 0) {
        cleanup();
        return;
      }

      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        setPos(clampPosition(e.clientX - d.offX, e.clientY - d.offY));
      });
    }

    function endDrag(e: globalThis.PointerEvent) {
      if (!dragRef.current || dragRef.current.id !== e.pointerId) return;
      cleanup();
    }

    function keepInsideViewport() {
      setPos((current) => current && clampPosition(current.x, current.y));
    }

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    window.addEventListener("resize", keepInsideViewport);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
      window.removeEventListener("resize", keepInsideViewport);
      cleanup();
    };
  }, [clampPosition, cleanup]);

  return (
    <section
      ref={panelRef}
      className={`floating-panel glass-strong ${wide ? "floating-panel-wide" : ""}`}
      role="dialog"
      aria-label={`${title}浮窗`}
      style={pos !== null ? { left: pos.x, top: pos.y } : { right: VIEWPORT_GAP, top: wide ? VIEWPORT_GAP : 96 }}
    >
      <header className="floating-handle" onPointerDown={onPointerDown}>
        <GripHorizontal size={16} />
        <strong>{title}</strong>
        <button className="icon-circle" type="button" aria-label={`展开${title}`} onClick={onRestore}>
          <Maximize2 size={14} />
        </button>
      </header>
      <div className="floating-content">{children}</div>
    </section>
  );
}
