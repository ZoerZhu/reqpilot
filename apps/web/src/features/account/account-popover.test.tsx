import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AccountPopover } from "@/features/account/account-popover";

vi.mock("next/navigation", () => ({ usePathname: () => "/account/models" }));

describe("AccountPopover", () => {
  it("offers account page navigation and logout from the compact menu", () => {
    const onClose = vi.fn();
    const onLogout = vi.fn();
    render(
      <AccountPopover
        open
        user={{ id: "user_1", email: "student@example.com", displayName: "学生用户" }}
        onClose={onClose}
        onLogout={onLogout}
      />,
    );

    expect(screen.getByText("student@example.com")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "个人账户" })).toHaveAttribute("href", "/account/profile");
    expect(screen.getByRole("link", { name: "模型配置" })).toHaveClass("active");
    const usageLink = screen.getByRole("link", { name: "调用统计" });
    usageLink.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(usageLink);
    expect(onClose).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "退出登录" }));
    expect(onLogout).toHaveBeenCalled();
  });
});
