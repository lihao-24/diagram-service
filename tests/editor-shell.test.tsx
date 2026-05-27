import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EditorShell } from "@/components/editor/editor-shell";

const fetchMock = vi.fn();
const pushMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
}));

describe("EditorShell", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    pushMock.mockReset();
    refreshMock.mockReset();
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ id: "v2", xml: "<mxfile>restored</mxfile>" }),
    });
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("confirm", vi.fn(() => true));
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("renders topbar and drawio iframe", () => {
    render(
      <EditorShell
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile></mxfile>"
        currentVersionCreatedAt={null}
        versions={[]}
        draft={null}
      />,
    );

    expect(screen.getByRole("link", { name: "图表库" })).toBeInTheDocument();
    expect(screen.getByText("系统架构图")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "保存版本" })).toBeInTheDocument();
    expect(screen.getByTitle("draw.io editor")).toBeInTheDocument();
  });

  it("renames the diagram from the editor title", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ id: "d1", title: "新标题" }),
    });

    render(
      <EditorShell
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile></mxfile>"
        currentVersionCreatedAt={null}
        versions={[]}
        draft={null}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "重命名图表：系统架构图" }));
    fireEvent.change(screen.getByLabelText("图表标题"), { target: { value: "新标题" } });

    await act(async () => {
      fireEvent.keyDown(screen.getByLabelText("图表标题"), { key: "Enter" });
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/diagrams/d1",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ title: "新标题" }),
      }),
    );
    expect(screen.getByRole("button", { name: "重命名图表：新标题" })).toBeInTheDocument();
  });

  it("shows an error when renaming fails", async () => {
    fetchMock.mockResolvedValueOnce({ ok: false });

    render(
      <EditorShell
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile></mxfile>"
        currentVersionCreatedAt={null}
        versions={[]}
        draft={null}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "重命名图表：系统架构图" }));
    fireEvent.change(screen.getByLabelText("图表标题"), { target: { value: "新标题" } });

    await act(async () => {
      fireEvent.blur(screen.getByLabelText("图表标题"));
    });

    expect(screen.getByText("重命名失败，请重试。")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "重命名图表：系统架构图" })).toBeInTheDocument();
  });

  it("ignores messages from windows other than the drawio iframe", async () => {
    render(
      <EditorShell
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile></mxfile>"
        currentVersionCreatedAt={null}
        versions={[]}
        draft={null}
      />,
    );

    window.dispatchEvent(
      new MessageEvent("message", {
        origin: window.location.origin,
        source: window,
        data: { event: "autosave", xml: "<mxfile>outside</mxfile>" },
      }),
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1600);
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not autosave unchanged xml", async () => {
    render(
      <EditorShell
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile></mxfile>"
        currentVersionCreatedAt={null}
        versions={[]}
        draft={null}
      />,
    );

    window.dispatchEvent(
      new MessageEvent("message", {
        origin: window.location.origin,
        source: (screen.getByTitle("draw.io editor") as HTMLIFrameElement).contentWindow,
        data: { event: "autosave", xml: "<mxfile></mxfile>" },
      }),
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1600);
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("loads the initial xml when drawio reports init", () => {
    render(
      <EditorShell
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile>saved</mxfile>"
        currentVersionCreatedAt={null}
        versions={[]}
        draft={null}
      />,
    );

    const iframe = screen.getByTitle("draw.io editor") as HTMLIFrameElement;
    const postMessage = vi.spyOn(iframe.contentWindow!, "postMessage");

    window.dispatchEvent(
      new MessageEvent("message", {
        origin: window.location.origin,
        source: iframe.contentWindow,
        data: { event: "init" },
      }),
    );

    expect(postMessage).toHaveBeenCalledWith(
      JSON.stringify({ action: "load", xml: "<mxfile>saved</mxfile>" }),
      window.location.origin,
    );
  });

  it("retries loading xml after iframe load if drawio init is missed", async () => {
    render(
      <EditorShell
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile>saved</mxfile>"
        currentVersionCreatedAt={null}
        versions={[]}
        draft={null}
      />,
    );

    const iframe = screen.getByTitle("draw.io editor") as HTMLIFrameElement;
    const postMessage = vi.spyOn(iframe.contentWindow!, "postMessage");

    fireEvent.load(iframe);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });

    expect(postMessage).toHaveBeenCalledWith(
      JSON.stringify({ action: "load", xml: "<mxfile>saved</mxfile>" }),
      window.location.origin,
    );
  });

  it("starts loading xml after mount if iframe load and drawio init are both missed", async () => {
    render(
      <EditorShell
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile>saved</mxfile>"
        currentVersionCreatedAt={null}
        versions={[]}
        draft={null}
      />,
    );

    const iframe = screen.getByTitle("draw.io editor") as HTMLIFrameElement;
    const postMessage = vi.spyOn(iframe.contentWindow!, "postMessage");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });

    expect(postMessage).toHaveBeenCalledWith(
      JSON.stringify({ action: "load", xml: "<mxfile>saved</mxfile>" }),
      window.location.origin,
    );
  });

  it("loads restored xml into state and iframe after restore", async () => {
    render(
      <EditorShell
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile>current</mxfile>"
        currentVersionCreatedAt={null}
        versions={[
          {
            id: "v2",
            versionNumber: 2,
            saveReason: "manual",
            createdAt: "2026-05-25T12:00:00.000Z",
          },
          {
            id: "v1",
            versionNumber: 1,
            saveReason: "initial",
            createdAt: "2026-05-25T11:00:00.000Z",
          },
        ]}
        draft={{
          id: "draft-1",
          diagramId: "d1",
          xml: "<mxfile>stale-draft</mxfile>",
          clientSessionId: "session-1",
          createdAt: "2026-05-25T12:30:00.000Z",
        }}
      />,
    );

    const iframe = screen.getByTitle("draw.io editor") as HTMLIFrameElement;
    const postMessage = vi.spyOn(iframe.contentWindow!, "postMessage");

    fireEvent.click(screen.getByRole("button", { name: "打开图表工具" }));
    await act(async () => {
      fireEvent.click(screen.getAllByRole("button", { name: "恢复为新版本" })[1]!);
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/diagrams/d1/versions/v1/restore", {
      method: "POST",
    });
    expect(iframe).toHaveAttribute("data-initial-xml", "<mxfile>restored</mxfile>");
    expect(postMessage).toHaveBeenCalledWith(
      JSON.stringify({ action: "load", xml: "<mxfile>restored</mxfile>" }),
      window.location.origin,
    );
  });

  it("aborts an in-flight draft save before restore", async () => {
    const signals: AbortSignal[] = [];
    fetchMock.mockImplementation((url: string, init?: RequestInit) => {
      if (url.endsWith("/draft")) {
        return new Promise(() => {
          if (init?.signal) {
            signals.push(init.signal);
          }
        });
      }

      return Promise.resolve({
        ok: true,
        json: async () => ({ id: "v2", xml: "<mxfile>restored</mxfile>" }),
      });
    });

    render(
      <EditorShell
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile>current</mxfile>"
        currentVersionCreatedAt={null}
        versions={[
          {
            id: "v2",
            versionNumber: 2,
            saveReason: "manual",
            createdAt: "2026-05-25T12:00:00.000Z",
          },
          {
            id: "v1",
            versionNumber: 1,
            saveReason: "initial",
            createdAt: "2026-05-25T11:00:00.000Z",
          },
        ]}
        draft={null}
      />,
    );

    window.dispatchEvent(
      new MessageEvent("message", {
        origin: window.location.origin,
        source: (screen.getByTitle("draw.io editor") as HTMLIFrameElement).contentWindow,
        data: { event: "autosave", xml: "<mxfile>draft</mxfile>" },
      }),
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1600);
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/diagrams/d1/draft",
      expect.objectContaining({ signal: signals[0] }),
    );
    expect(signals[0]?.aborted).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "打开图表工具" }));
    await act(async () => {
      fireEvent.click(screen.getAllByRole("button", { name: "恢复为新版本" })[1]!);
    });

    expect(signals[0]?.aborted).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith("/api/diagrams/d1/versions/v1/restore", {
      method: "POST",
    });
  });

  it("uses explicit restore confirmation copy", async () => {
    const confirmMock = vi.fn(() => false);
    vi.stubGlobal("confirm", confirmMock);

    render(
      <EditorShell
        currentVersionCreatedAt="2026-05-25T10:00:00.000Z"
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile></mxfile>"
        versions={[
          { id: "v2", versionNumber: 2, saveReason: "manual", createdAt: "2026-05-25T10:05:00.000Z" },
          { id: "v1", versionNumber: 1, saveReason: "manual", createdAt: "2026-05-25T10:00:00.000Z" },
        ]}
        draft={null}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "打开图表工具" }));
    fireEvent.click(screen.getAllByRole("button", { name: "恢复为新版本" })[1]!);

    expect(confirmMock).toHaveBeenCalledWith("恢复这个版本？会基于该版本创建一个新版本，不会覆盖当前历史。");
  });

  it("shows a low-frequency delete entry in editor tools", () => {
    render(
      <EditorShell
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile></mxfile>"
        currentVersionCreatedAt={null}
        versions={[]}
        draft={null}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "打开图表工具" }));

    expect(screen.getByRole("button", { name: "删除图表" })).toBeInTheDocument();
  });

  it("deletes the diagram from editor tools after confirmation", async () => {
    const confirmMock = vi.fn(() => true);
    vi.stubGlobal("confirm", confirmMock);

    render(
      <EditorShell
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile></mxfile>"
        currentVersionCreatedAt={null}
        versions={[]}
        draft={null}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "打开图表工具" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "删除图表" }));
    });

    expect(confirmMock).toHaveBeenCalledWith(
      "删除“系统架构图”？此操作会删除图表和版本历史，无法在当前版本中恢复。",
    );
    expect(fetchMock).toHaveBeenCalledWith("/api/diagrams/d1", { method: "DELETE" });
    expect(pushMock).toHaveBeenCalledWith("/diagrams");
  });

  it("does not delete the diagram when editor tools confirmation is canceled", async () => {
    const confirmMock = vi.fn(() => false);
    vi.stubGlobal("confirm", confirmMock);

    render(
      <EditorShell
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile></mxfile>"
        currentVersionCreatedAt={null}
        versions={[]}
        draft={null}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "打开图表工具" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "删除图表" }));
    });

    expect(confirmMock).toHaveBeenCalledWith(
      "删除“系统架构图”？此操作会删除图表和版本历史，无法在当前版本中恢复。",
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("prompts when a newer draft exists", () => {
    render(
      <EditorShell
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile>saved</mxfile>"
        currentVersionCreatedAt="2026-05-25T10:00:00.000Z"
        versions={[]}
        draft={{
          id: "draft-1",
          diagramId: "d1",
          xml: "<mxfile>draft</mxfile>",
          clientSessionId: "s1",
          createdAt: "2026-05-25T10:05:00.000Z",
        }}
      />,
    );

    expect(screen.getByText("发现未保存草稿")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "继续编辑草稿" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "使用上次保存版本" })).toBeInTheDocument();
  });

  it("uses the saved version when an older draft exists", () => {
    render(
      <EditorShell
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile>saved</mxfile>"
        currentVersionCreatedAt="2026-05-25T10:05:00.000Z"
        versions={[]}
        draft={{
          id: "draft-1",
          diagramId: "d1",
          xml: "<mxfile>stale-draft</mxfile>",
          clientSessionId: "s1",
          createdAt: "2026-05-25T10:00:00.000Z",
        }}
      />,
    );

    expect(screen.queryByText("发现未保存草稿")).not.toBeInTheDocument();
    expect(screen.getByTitle("draw.io editor")).toHaveAttribute("data-initial-xml", "<mxfile>saved</mxfile>");
  });

  it("discards a newer draft and reloads the saved version", async () => {
    render(
      <EditorShell
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile>saved</mxfile>"
        currentVersionCreatedAt="2026-05-25T10:00:00.000Z"
        versions={[]}
        draft={{
          id: "draft-1",
          diagramId: "d1",
          xml: "<mxfile>draft</mxfile>",
          clientSessionId: "s1",
          createdAt: "2026-05-25T10:05:00.000Z",
        }}
      />,
    );

    const iframe = screen.getByTitle("draw.io editor") as HTMLIFrameElement;
    const postMessage = vi.spyOn(iframe.contentWindow!, "postMessage");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "使用上次保存版本" }));
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/diagrams/d1/draft", { method: "DELETE" });
    expect(iframe).toHaveAttribute("data-initial-xml", "<mxfile>saved</mxfile>");
    expect(postMessage).toHaveBeenCalledWith(
      JSON.stringify({ action: "load", xml: "<mxfile>saved</mxfile>" }),
      window.location.origin,
    );
    expect(screen.queryByText("发现未保存草稿")).not.toBeInTheDocument();
  });

  it("keeps the draft choice open when discarding the draft fails", async () => {
    fetchMock.mockResolvedValueOnce({ ok: false });
    render(
      <EditorShell
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile>saved</mxfile>"
        currentVersionCreatedAt="2026-05-25T10:00:00.000Z"
        versions={[]}
        draft={{
          id: "draft-1",
          diagramId: "d1",
          xml: "<mxfile>draft</mxfile>",
          clientSessionId: "s1",
          createdAt: "2026-05-25T10:05:00.000Z",
        }}
      />,
    );

    const iframe = screen.getByTitle("draw.io editor") as HTMLIFrameElement;
    const postMessage = vi.spyOn(iframe.contentWindow!, "postMessage");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "使用上次保存版本" }));
    });

    expect(screen.getByText("发现未保存草稿")).toBeInTheDocument();
    expect(screen.getByText("草稿处理失败，请重试。")).toBeInTheDocument();
    expect(iframe).toHaveAttribute("data-initial-xml", "<mxfile>draft</mxfile>");
    expect(postMessage).not.toHaveBeenCalled();
  });

  it("keeps the draft choice open when discarding the draft rejects", async () => {
    fetchMock.mockRejectedValueOnce(new Error("network"));
    render(
      <EditorShell
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile>saved</mxfile>"
        currentVersionCreatedAt="2026-05-25T10:00:00.000Z"
        versions={[]}
        draft={{
          id: "draft-1",
          diagramId: "d1",
          xml: "<mxfile>draft</mxfile>",
          clientSessionId: "s1",
          createdAt: "2026-05-25T10:05:00.000Z",
        }}
      />,
    );

    const iframe = screen.getByTitle("draw.io editor") as HTMLIFrameElement;
    const postMessage = vi.spyOn(iframe.contentWindow!, "postMessage");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "使用上次保存版本" }));
    });

    expect(screen.getByText("发现未保存草稿")).toBeInTheDocument();
    expect(screen.getByText("草稿处理失败，请重试。")).toBeInTheDocument();
    expect(iframe).toHaveAttribute("data-initial-xml", "<mxfile>draft</mxfile>");
    expect(postMessage).not.toHaveBeenCalled();
  });

  it("skips preview export when saving while a user svg export is running", async () => {
    render(
      <EditorShell
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile></mxfile>"
        currentVersionCreatedAt={null}
        versions={[]}
        draft={null}
      />,
    );

    const iframe = screen.getByTitle("draw.io editor") as HTMLIFrameElement;
    const postMessage = vi.spyOn(iframe.contentWindow!, "postMessage");

    fireEvent.click(screen.getByRole("button", { name: "打开图表工具" }));
    fireEvent.click(screen.getByRole("tab", { name: "导出" }));
    fireEvent.click(within(screen.getByText("SVG").closest("article")!).getByRole("button", { name: "导出" }));

    expect(postMessage).toHaveBeenCalledTimes(1);
    expect(postMessage).toHaveBeenCalledWith(
      JSON.stringify({ action: "export", format: "svg", xml: "<mxfile></mxfile>" }),
      window.location.origin,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "保存版本" }));
    });

    expect(postMessage).toHaveBeenCalledTimes(2);
    expect(postMessage).toHaveBeenCalledWith(
      JSON.stringify({ action: "export", format: "xml" }),
      window.location.origin,
    );

    await act(async () => {
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: window.location.origin,
          source: iframe.contentWindow,
          data: JSON.stringify({ event: "export", format: "xml", xml: "<mxfile>current</mxfile>" }),
        }),
      );
    });

    expect(postMessage).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/diagrams/d1/versions",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ xml: "<mxfile>current</mxfile>" }),
      }),
    );
  });

  it("requests current drawio xml before saving a manual version", async () => {
    render(
      <EditorShell
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile>initial</mxfile>"
        currentVersionCreatedAt={null}
        versions={[]}
        draft={null}
      />,
    );

    const iframe = screen.getByTitle("draw.io editor") as HTMLIFrameElement;
    const postMessage = vi.spyOn(iframe.contentWindow!, "postMessage");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "保存版本" }));
    });

    expect(postMessage).toHaveBeenCalledWith(
      JSON.stringify({ action: "export", format: "xml" }),
      window.location.origin,
    );

    await act(async () => {
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: window.location.origin,
          source: iframe.contentWindow,
          data: JSON.stringify({ event: "export", format: "xml", xml: "<mxfile>current</mxfile>" }),
        }),
      );
    });

    expect(postMessage).toHaveBeenCalledWith(
      JSON.stringify({ action: "export", format: "svg", xml: "<mxfile>current</mxfile>" }),
      window.location.origin,
    );

    await act(async () => {
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: window.location.origin,
          source: iframe.contentWindow,
          data: JSON.stringify({ event: "export", format: "svg", data: "<svg />" }),
        }),
      );
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/diagrams/d1/versions",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ xml: "<mxfile>current</mxfile>", svg: "<svg />" }),
      }),
    );
  });
});
