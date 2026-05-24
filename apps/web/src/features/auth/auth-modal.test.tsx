import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AuthModal } from "@/features/auth/auth-modal";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

describe("AuthModal", () => {
  it("switches from login to registration within the modal", () => {
    const onModeChange = vi.fn();
    render(<AuthModal mode="login" destination="/projects" onClose={vi.fn()} onModeChange={onModeChange} />);

    expect(screen.getByRole("dialog", { name: "登录" })).toBeInTheDocument();
    expect(screen.getByText("还没有账号？")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "前往注册" }));
    expect(onModeChange).toHaveBeenCalledWith("register");
  });

  it("delays close callback while the exit animation runs", () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    render(<AuthModal mode="register" destination="/projects/new" onClose={onClose} onModeChange={vi.fn()} />);

    fireEvent.mouseDown(screen.getByRole("dialog", { name: "注册" }).parentElement!);
    fireEvent.mouseDown(screen.getByRole("dialog", { name: "注册" }).parentElement!);
    expect(onClose).not.toHaveBeenCalled();
    vi.advanceTimersByTime(250);
    expect(onClose).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });
});
