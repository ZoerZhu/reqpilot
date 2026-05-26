"use client";

import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { GripHorizontal, Maximize2 } from "lucide-react";

export function DraggableFloatingPanel({
  title,
  onRestore,
  children,
}: {
  title: string;
  onRestore: () => void;
  children: ReactNode;
}) {
  const [position, setPosition] = useState<{ x?: number; y: number }>({ y: 96 });
  const dragging = useRef<{ pointerId: number; x: number; y: number; left: number; top: number } | undefined>(undefined);

  function startDrag(event: PointerEvent<HTMLElement>) {
    if ((event.target as HTMLElement).closest("button")) return;
    const bounds = event.currentTarget.parentElement?.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragging.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      left: bounds?.left ?? 24,
      top: bounds?.top ?? position.y,
    };
  }

  function moveDrag(event: PointerEvent<HTMLElement>) {
    if (dragging.current?.pointerId !== event.pointerId) return;
    const nextX = dragging.current.left + event.clientX - dragging.current.x;
    const nextY = dragging.current.top + event.clientY - dragging.current.y;
    setPosition({
      x: Math.min(Math.max(16, nextX), Math.max(16, window.innerWidth - 370)),
      y: Math.min(Math.max(16, nextY), Math.max(16, window.innerHeight - 180)),
    });
  }

  function endDrag(event: PointerEvent<HTMLElement>) {
    if (dragging.current?.pointerId !== event.pointerId) return;
    dragging.current = undefined;
    event.currentTarget.releasePointerCapture(event.pointerId);
  }

  const panelPosition = position.x === undefined ? { right: 24, top: position.y } : { left: position.x, top: position.y };

  return (
    <section className="floating-panel glass-strong" role="dialog" aria-label={`${title}浮窗`} style={panelPosition as CSSProperties}>
      <header className="floating-handle" onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}>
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
