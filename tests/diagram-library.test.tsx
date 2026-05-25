import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DiagramLibrary } from "@/components/diagrams/diagram-library";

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
  it("renders library title, search, new action, and cards", () => {
    render(<DiagramLibrary diagrams={diagrams} userEmail="hao@example.com" />);
    expect(screen.getByRole("heading", { name: "图表库" })).toBeInTheDocument();
    expect(screen.getByPlaceholderText("搜索图表标题")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /新建/ })).toBeInTheDocument();
    expect(screen.getByText("系统架构图")).toBeInTheDocument();
  });

  it("renders empty state", () => {
    render(<DiagramLibrary diagrams={[]} userEmail="hao@example.com" />);
    expect(screen.getByText("还没有图表")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "新建空白图表" })).toBeInTheDocument();
  });
});
