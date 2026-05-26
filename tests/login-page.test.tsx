import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import LoginPage from "@/app/login/page";

vi.mock("@/lib/auth/session", () => ({
  getAuthenticatedUser: vi.fn(async () => null),
}));

describe("LoginPage", () => {
  it("renders a reusable Supabase password login form", async () => {
    render(await LoginPage({}));

    expect(screen.getByRole("heading", { name: "登录后管理你的图表" })).toBeInTheDocument();
    expect(screen.getByLabelText("邮箱地址")).toBeInTheDocument();
    expect(screen.getByLabelText("密码")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "登录" })).toBeInTheDocument();
  });
});
