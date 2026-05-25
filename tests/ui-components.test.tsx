import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { Menu } from "@/components/ui/menu";
import { Tabs } from "@/components/ui/tabs";

describe("ui primitives", () => {
  it("renders primary button with accessible name", () => {
    render(<Button variant="primary">保存版本</Button>);
    expect(screen.getByRole("button", { name: "保存版本" })).toHaveAttribute("type", "button");
  });

  it("renders icon button with aria label", () => {
    render(<IconButton ariaLabel="更多操作">...</IconButton>);
    expect(screen.getByRole("button", { name: "更多操作" })).toHaveAttribute("type", "button");
  });

  it("lets callers override button type", () => {
    render(<Button type="submit">提交</Button>);
    expect(screen.getByRole("button", { name: "提交" })).toHaveAttribute("type", "submit");
  });

  it("lets callers override icon button type", () => {
    render(
      <IconButton ariaLabel="提交图标" type="submit">
        ...
      </IconButton>,
    );
    expect(screen.getByRole("button", { name: "提交图标" })).toHaveAttribute("type", "submit");
  });

  it("renders menu as disclosure buttons without aria menu roles", () => {
    render(
      <Menu label="更多操作" items={[{ label: "删除", onSelect: vi.fn() }]}>
        ...
      </Menu>,
    );

    expect(screen.getByLabelText("更多操作")).toBeInTheDocument();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.queryByRole("menuitem")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "删除" })).not.toHaveAttribute("role", "menuitem");
  });

  it("links dialog title and description with generated ids", () => {
    render(
      <>
        <Dialog open onClose={vi.fn()} title="删除图表" description="此操作无法撤销">
          内容
        </Dialog>
        <Dialog open onClose={vi.fn()} title="导出图表" description="选择导出格式">
          内容
        </Dialog>
      </>,
    );

    const dialogs = screen.getAllByRole("dialog");
    expect(dialogs[0]).toHaveAccessibleName("删除图表");
    expect(dialogs[0]).toHaveAccessibleDescription("此操作无法撤销");
    expect(dialogs[1]).toHaveAccessibleName("导出图表");
    expect(dialogs[1]).toHaveAccessibleDescription("选择导出格式");
    expect(dialogs[0].getAttribute("aria-labelledby")).not.toBe(dialogs[1].getAttribute("aria-labelledby"));
  });

  it("links tabs to panels and supports keyboard switching", () => {
    const onChange = vi.fn();
    render(
      <Tabs
        value="draft"
        onChange={onChange}
        items={[
          { value: "draft", label: "草稿", content: "草稿内容" },
          { value: "history", label: "历史", content: "历史内容" },
          { value: "export", label: "导出", content: "导出内容" },
        ]}
      />,
    );

    const draftTab = screen.getByRole("tab", { name: "草稿" });
    const historyTab = screen.getByRole("tab", { name: "历史" });
    const exportTab = screen.getByRole("tab", { name: "导出" });
    const panel = screen.getByRole("tabpanel");

    expect(draftTab).toHaveAttribute("aria-controls", panel.id);
    expect(panel).toHaveAttribute("aria-labelledby", draftTab.id);

    fireEvent.keyDown(draftTab, { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith("history");

    fireEvent.keyDown(draftTab, { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith("export");

    fireEvent.keyDown(historyTab, { key: "Home" });
    expect(onChange).toHaveBeenLastCalledWith("draft");

    fireEvent.keyDown(historyTab, { key: "End" });
    expect(onChange).toHaveBeenLastCalledWith("export");

    expect(historyTab).toHaveAttribute("aria-controls");
    expect(exportTab).toHaveAttribute("aria-controls");
  });
});
