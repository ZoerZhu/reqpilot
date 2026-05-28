import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DraggableFloatingPanel } from "@/features/account/draggable-floating-panel";

afterEach(() => {
  vi.restoreAllMocks();
  delete (HTMLElement.prototype as { setPointerCapture?: unknown }).setPointerCapture;
});

describe("DraggableFloatingPanel", () => {
  it("keeps a wide panel inside the visible viewport while dragging", () => {
    Object.defineProperty(document.documentElement, "clientWidth", { configurable: true, value: 800 });
    Object.defineProperty(document.documentElement, "clientHeight", { configurable: true, value: 600 });
    Object.defineProperty(HTMLElement.prototype, "setPointerCapture", { configurable: true, value: vi.fn() });
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback: FrameRequestCallback) => {
      callback(0);
      return 1;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => undefined);

    render(
      <DraggableFloatingPanel title="调用统计" wide onRestore={vi.fn()}>
        metrics
      </DraggableFloatingPanel>,
    );

    const panel = screen.getByRole("dialog", { name: "调用统计浮窗" });
    Object.defineProperty(panel, "offsetWidth", { configurable: true, value: 520 });
    Object.defineProperty(panel, "offsetHeight", { configurable: true, value: 400 });
    vi.spyOn(panel, "getBoundingClientRect").mockReturnValue({
      bottom: 416,
      height: 400,
      left: 264,
      right: 784,
      top: 16,
      width: 520,
      x: 264,
      y: 16,
      toJSON: () => undefined,
    });

    const handle = panel.querySelector("header");
    expect(handle).not.toBeNull();
    expect(panel).toHaveStyle({ right: "16px", top: "16px" });

    fireEvent.pointerDown(handle!, { pointerId: 8, clientX: 300, clientY: 30, buttons: 1 });
    fireEvent.pointerMove(window, { pointerId: 8, clientX: 1000, clientY: 1000, buttons: 1 });
    expect(panel).toHaveStyle({ left: "264px", top: "184px" });

    fireEvent.pointerMove(window, { pointerId: 8, clientX: -100, clientY: -100, buttons: 1 });
    expect(panel).toHaveStyle({ left: "16px", top: "16px" });

    fireEvent.pointerUp(window, { pointerId: 8 });
    expect(document.body.style.overflow).toBe("");
  });
});
