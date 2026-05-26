import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DiagramLibrary } from "@/components/diagrams/diagram-library";

const fetchMock = vi.fn();

const diagrams = [
  {
    id: "d1",
    title: "系统架构图",
    updatedAt: "2026-05-25T13:30:00.000Z",
    currentVersionId: "v1",
    currentVersionNumber: 1,
    svgPreviewPath: null,
  },
];

describe("DiagramLibrary", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it("renders library title, search, new action, cards, and logout", () => {
    render(<DiagramLibrary diagrams={diagrams} userEmail="hao@example.com" />);
    expect(screen.getByRole("heading", { name: "图表库" })).toBeInTheDocument();
    expect(screen.getByPlaceholderText("搜索图表标题")).toBeInTheDocument();
    expect(screen.getByLabelText("新建图表菜单")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "退出登录" })).toBeInTheDocument();
    expect(screen.getByText("系统架构图")).toBeInTheDocument();
  });

  it("renders user menu with account and logout action", () => {
    render(<DiagramLibrary diagrams={diagrams} userEmail="hao@example.com" query="" />);

    expect(screen.getByLabelText("用户菜单")).toBeInTheDocument();
    expect(screen.getByText("hao@example.com")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "退出登录" })).toBeInTheDocument();
  });

  it("renders empty state with a working create action", () => {
    render(<DiagramLibrary diagrams={[]} userEmail="hao@example.com" />);
    expect(screen.getByText("还没有图表")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "新建空白图表" })).toBeInTheDocument();
  });

  it("renders empty state import action", () => {
    render(<DiagramLibrary diagrams={[]} userEmail="hao@example.com" query="" />);

    const emptyState = screen.getByText("还没有图表").closest("section");
    expect(emptyState).not.toBeNull();
    expect(within(emptyState as HTMLElement).getByRole("button", { name: "导入文件" })).toBeInTheDocument();
  });

  it("renders a search form with the current query", () => {
    render(<DiagramLibrary diagrams={diagrams} userEmail="hao@example.com" query="系统" />);

    expect(screen.getByRole("search")).toBeInTheDocument();
    expect(screen.getByLabelText("搜索图表标题")).toHaveValue("系统");
    expect(screen.getByRole("button", { name: "搜索" })).toBeInTheDocument();
  });

  it("renders search empty state with clear action", () => {
    render(<DiagramLibrary diagrams={[]} userEmail="hao@example.com" query="不存在" />);

    expect(screen.getByText("没有匹配的图表")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "清空搜索" })).toHaveAttribute("href", "/diagrams");
  });

  it("opens new diagram menu with blank and import actions", async () => {
    render(<DiagramLibrary diagrams={diagrams} userEmail="hao@example.com" />);

    fireEvent.click(screen.getByLabelText("新建图表菜单"));

    expect(screen.getByRole("button", { name: "空白图表" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "导入文件" })).toBeInTheDocument();
  });

  it("renders delete action in diagram card menu", () => {
    render(<DiagramLibrary diagrams={diagrams} userEmail="hao@example.com" query="" />);

    fireEvent.click(screen.getByRole("button", { name: "系统架构图 更多操作" }));

    expect(screen.getByRole("button", { name: "删除图表" })).toBeInTheDocument();
  });

  it("deletes a diagram from the card menu", async () => {
    fetchMock.mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    render(<DiagramLibrary diagrams={diagrams} userEmail="hao@example.com" query="" />);

    fireEvent.click(screen.getByRole("button", { name: "系统架构图 更多操作" }));
    fireEvent.click(screen.getByRole("button", { name: "删除图表" }));
    fireEvent.click(screen.getByRole("button", { name: "删除图表" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/diagrams/d1", { method: "DELETE" });
    });
  });

  it("shows a failure message when deleting a diagram fails", async () => {
    fetchMock.mockRejectedValue(new Error("Network error"));
    vi.stubGlobal("fetch", fetchMock);
    render(<DiagramLibrary diagrams={diagrams} userEmail="hao@example.com" query="" />);

    fireEvent.click(screen.getByRole("button", { name: "系统架构图 更多操作" }));
    fireEvent.click(screen.getByRole("button", { name: "删除图表" }));
    fireEvent.click(screen.getByRole("button", { name: "删除图表" }));

    expect(await screen.findByText("删除失败，请重试。")).toBeInTheDocument();
  });

  it("creates a blank diagram from the empty state", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ id: "new-diagram" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<DiagramLibrary diagrams={[]} userEmail="hao@example.com" />);

    fireEvent.click(screen.getByRole("button", { name: "新建空白图表" }));

    expect(fetchMock).toHaveBeenCalledWith("/api/diagrams", { method: "POST" });
    expect(await screen.findByRole("button", { name: "创建中" })).toBeInTheDocument();
  });
});
