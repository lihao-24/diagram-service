import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EditorShell } from "@/components/editor/editor-shell";

describe("EditorShell", () => {
  it("renders topbar and drawio iframe", () => {
    render(
      <EditorShell
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile></mxfile>"
        versions={[]}
        draft={null}
      />,
    );

    expect(screen.getByRole("link", { name: "图表库" })).toBeInTheDocument();
    expect(screen.getByText("系统架构图")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "保存版本" })).toBeInTheDocument();
    expect(screen.getByTitle("draw.io editor")).toBeInTheDocument();
  });
});
