"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { EditorToolsDrawer } from "@/components/editor/editor-tools-drawer";
import { SaveStatus, type SaveStatusValue } from "@/components/editor/save-status";
import { safeFileName } from "@/lib/diagrams/export";
import type { DiagramDraft, DiagramVersion } from "@/lib/diagrams/types";
import { buildDrawioEditorUrl } from "@/lib/drawio/editor-url";
import { isAllowedDrawioOrigin, parseDrawioMessage } from "@/lib/drawio/messages";
import { Dialog } from "@/components/ui/dialog";

type EditorShellProps = {
  diagramId: string;
  title: string;
  initialXml: string;
  currentVersionCreatedAt: string | null;
  versions: DiagramVersion[];
  draft: DiagramDraft | null;
};

export function EditorShell({ diagramId, title, initialXml, currentVersionCreatedAt, versions, draft }: EditorShellProps) {
  const router = useRouter();
  const draftIsNewer =
    draft && currentVersionCreatedAt
      ? new Date(draft.createdAt).getTime() > new Date(currentVersionCreatedAt).getTime()
      : false;
  const shouldUseDraft = Boolean(draft && (!currentVersionCreatedAt || draftIsNewer));
  const initialEditorXml = shouldUseDraft && draft ? draft.xml : initialXml;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showDraftChoice, setShowDraftChoice] = useState(Boolean(draftIsNewer));
  const [draftChoiceError, setDraftChoiceError] = useState<string | null>(null);
  const [diagramTitle, setDiagramTitle] = useState(title);
  const [titleDraft, setTitleDraft] = useState(title);
  const [titleEditing, setTitleEditing] = useState(false);
  const [titleSaving, setTitleSaving] = useState(false);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatusValue>(shouldUseDraft ? "draft-saved" : "version-saved");
  const [currentXml, setCurrentXml] = useState(initialEditorXml);
  const [svgExportStatus, setSvgExportStatus] = useState<"idle" | "exporting" | "failed">("idle");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const editorUrl = useMemo(() => buildDrawioEditorUrl(), []);
  const currentVersionId = versions[0]?.id ?? null;
  const clientSessionId = useMemo(() => crypto.randomUUID(), []);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const latestXmlRef = useRef(initialEditorXml);
  const lastPersistedXmlRef = useRef(initialEditorXml);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autosaveAbortRef = useRef<AbortController | null>(null);
  const draftRequestIdRef = useRef(0);
  const editorReadyRef = useRef(false);
  const loadRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const xmlExportRequestRef = useRef<{
    reject: () => void;
    resolve: (xml: string) => void;
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);
  const previewExportRequestRef = useRef<{
    reject: () => void;
    resolve: (svg: string) => void;
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);

  function downloadFile(input: { content: string; fileName: string; mimeType: string }) {
    const blob = new Blob([input.content], { type: input.mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = input.fileName;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  const postDrawioMessage = useCallback((message: Record<string, unknown>) => {
    iframeRef.current?.contentWindow?.postMessage(JSON.stringify(message), window.location.origin);
  }, []);

  const cancelLoadRetry = useCallback(() => {
    if (loadRetryTimerRef.current) {
      clearTimeout(loadRetryTimerRef.current);
      loadRetryTimerRef.current = null;
    }
  }, []);

  const syncCurrentXml = useCallback((xml: string) => {
    latestXmlRef.current = xml;
    setCurrentXml(xml);
  }, []);

  const loadXmlIntoEditor = useCallback((xml: string) => {
    syncCurrentXml(xml);
    postDrawioMessage({ action: "load", xml });
  }, [postDrawioMessage, syncCurrentXml]);

  const scheduleInitialLoadRetry = useCallback(() => {
    cancelLoadRetry();

    let attempts = 0;
    const retry = () => {
      if (editorReadyRef.current) {
        loadRetryTimerRef.current = null;
        return;
      }

      postDrawioMessage({ action: "load", xml: latestXmlRef.current });
      attempts += 1;

      if (attempts < 8) {
        loadRetryTimerRef.current = setTimeout(retry, 500);
      } else {
        loadRetryTimerRef.current = null;
      }
    };

    loadRetryTimerRef.current = setTimeout(retry, 500);
  }, [cancelLoadRetry, postDrawioMessage]);

  const scheduleDraftSave = useCallback(
    (xml: string) => {
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
      }

      setSaveStatus("dirty");
      autosaveTimerRef.current = setTimeout(async () => {
        const requestId = draftRequestIdRef.current + 1;
        draftRequestIdRef.current = requestId;
        autosaveAbortRef.current?.abort();
        const abortController = new AbortController();
        autosaveAbortRef.current = abortController;
        setSaveStatus("saving-draft");

        try {
          const response = await fetch(`/api/diagrams/${diagramId}/draft`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ xml, clientSessionId }),
            signal: abortController.signal,
          });

          if (!response.ok) {
            throw new Error("Failed to save draft");
          }

          if (draftRequestIdRef.current === requestId) {
            lastPersistedXmlRef.current = xml;
            setSaveStatus("draft-saved");
          }
        } catch {
          if (draftRequestIdRef.current === requestId) {
            setSaveStatus("draft-failed");
          }
        } finally {
          if (draftRequestIdRef.current === requestId) {
            autosaveAbortRef.current = null;
          }
        }
      }, 1500);
    },
    [clientSessionId, diagramId],
  );

  const cancelDraftSave = useCallback(() => {
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }
    autosaveAbortRef.current?.abort();
    autosaveAbortRef.current = null;
    draftRequestIdRef.current += 1;
  }, []);

  const handleEditorFrameLoad = useCallback(() => {
    editorReadyRef.current = false;
    scheduleInitialLoadRetry();
  }, [scheduleInitialLoadRetry]);

  const requestCurrentXmlExport = useCallback(() => {
    return new Promise<string>((resolve, reject) => {
      const editorWindow = iframeRef.current?.contentWindow;
      if (!editorWindow) {
        reject();
        return;
      }

      xmlExportRequestRef.current?.reject();

      const timer = setTimeout(() => {
        xmlExportRequestRef.current = null;
        reject();
      }, 3000);

      xmlExportRequestRef.current = {
        resolve: (xml: string) => {
          clearTimeout(timer);
          xmlExportRequestRef.current = null;
          resolve(xml);
        },
        reject: () => {
          clearTimeout(timer);
          xmlExportRequestRef.current = null;
          reject();
        },
        timer,
      };

      editorWindow.postMessage(
        JSON.stringify({
          action: "export",
          format: "xml",
        }),
        window.location.origin,
      );
    });
  }, []);

  const requestPreviewSvgExport = useCallback(() => {
    return new Promise<string>((resolve, reject) => {
      if (svgExportStatus === "exporting") {
        reject();
        return;
      }

      const editorWindow = iframeRef.current?.contentWindow;
      if (!editorWindow) {
        reject();
        return;
      }

      previewExportRequestRef.current?.reject();

      const timer = setTimeout(() => {
        previewExportRequestRef.current = null;
        reject();
      }, 3000);

      previewExportRequestRef.current = {
        resolve: (svg: string) => {
          clearTimeout(timer);
          previewExportRequestRef.current = null;
          resolve(svg);
        },
        reject: () => {
          clearTimeout(timer);
          previewExportRequestRef.current = null;
          reject();
        },
        timer,
      };

      editorWindow.postMessage(
        JSON.stringify({
          action: "export",
          format: "svg",
          xml: latestXmlRef.current,
        }),
        window.location.origin,
      );
    });
  }, [svgExportStatus]);

  async function handleManualSave() {
    cancelDraftSave();

    setSaveStatus("saving-version");

    try {
      const currentXml = await requestCurrentXmlExport();
      syncCurrentXml(currentXml);
      let svg: string | null = null;
      try {
        svg = await requestPreviewSvgExport();
      } catch {
        svg = null;
      }

      const response = await fetch(`/api/diagrams/${diagramId}/versions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ xml: currentXml, svg: svg ?? undefined }),
      });

      if (!response.ok) {
        throw new Error("Failed to save version");
      }

      setSaveStatus("version-saved");
      lastPersistedXmlRef.current = currentXml;
      router.refresh();
    } catch {
      setSaveStatus("version-failed");
    }
  }

  function cancelTitleEdit() {
    setTitleDraft(diagramTitle);
    setTitleEditing(false);
    setTitleError(null);
  }

  async function commitTitleEdit() {
    const nextTitle = titleDraft.trim();
    if (titleSaving) return;
    if (!nextTitle || nextTitle.length > 120) {
      setTitleError("标题不能为空，且不能超过 120 个字符。");
      return;
    }
    if (nextTitle === diagramTitle) {
      cancelTitleEdit();
      return;
    }

    setTitleSaving(true);
    setTitleError(null);

    try {
      const response = await fetch(`/api/diagrams/${diagramId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title: nextTitle }),
      });

      if (!response.ok) {
        throw new Error("Failed to rename diagram");
      }

      const renamed = (await response.json()) as { title?: unknown };
      const savedTitle = typeof renamed.title === "string" ? renamed.title : nextTitle;
      setDiagramTitle(savedTitle);
      setTitleDraft(savedTitle);
      setTitleEditing(false);
      router.refresh();
    } catch {
      setTitleDraft(diagramTitle);
      setTitleEditing(false);
      setTitleError("重命名失败，请重试。");
    } finally {
      setTitleSaving(false);
    }
  }

  async function handleRestoreVersion(versionId: string) {
    cancelDraftSave();

    const response = await fetch(`/api/diagrams/${diagramId}/versions/${versionId}/restore`, {
      method: "POST",
    });

    if (!response.ok) {
      throw new Error("Failed to restore version");
    }

    const restored = (await response.json()) as { xml?: unknown };
    if (typeof restored.xml === "string") {
      lastPersistedXmlRef.current = restored.xml;
      loadXmlIntoEditor(restored.xml);
      setSaveStatus("version-saved");
    }

    router.refresh();
  }

  async function handleDeleteDiagram() {
    if (!window.confirm(`删除“${title}”？此操作会删除图表和版本历史，无法在当前版本中恢复。`)) {
      return;
    }

    setDeleteError(null);

    try {
      const response = await fetch(`/api/diagrams/${diagramId}`, { method: "DELETE" });
      if (!response.ok) {
        throw new Error("Failed to delete diagram");
      }

      router.push("/diagrams");
    } catch {
      setDeleteError("删除失败，请重试。");
    }
  }

  function requestSvgExport() {
    if (previewExportRequestRef.current) {
      return;
    }

    setSvgExportStatus("exporting");
    postDrawioMessage({ action: "export", format: "svg", xml: latestXmlRef.current });
  }

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      const message = parseDrawioMessage(event.data);
      if (
        event.source !== iframeRef.current?.contentWindow ||
        !isAllowedDrawioOrigin(event.origin, window.location.origin) ||
        !message
      ) {
        return;
      }

      if (message.event === "init") {
        editorReadyRef.current = false;
        loadXmlIntoEditor(latestXmlRef.current);
      }

      if (message.event === "load") {
        editorReadyRef.current = true;
        cancelLoadRetry();
      }

      if (message.event === "autosave") {
        editorReadyRef.current = true;
        cancelLoadRetry();

        if (message.xml === latestXmlRef.current && message.xml === lastPersistedXmlRef.current) {
          return;
        }

        syncCurrentXml(message.xml);
        scheduleDraftSave(message.xml);
      }

      if (message.event === "save") {
        editorReadyRef.current = true;
        cancelLoadRetry();
        syncCurrentXml(message.xml);
        setSaveStatus("dirty");
      }

      if (message.event === "export" && message.format === "xml") {
        if (xmlExportRequestRef.current) {
          xmlExportRequestRef.current.resolve(message.xml);
        }
      }

      if (message.event === "export" && message.format === "svg") {
        if (previewExportRequestRef.current) {
          previewExportRequestRef.current.resolve(message.data);
          return;
        }

        downloadFile({
          fileName: `${safeFileName(title)}.svg`,
          content: message.data,
          mimeType: "image/svg+xml;charset=utf-8",
        });
        setSvgExportStatus("idle");
      }
    }

    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
      cancelLoadRetry();
      cancelDraftSave();
      xmlExportRequestRef.current?.reject();
      previewExportRequestRef.current?.reject();
    };
  }, [cancelDraftSave, cancelLoadRetry, loadXmlIntoEditor, scheduleDraftSave, syncCurrentXml, title]);

  useEffect(() => {
    if (svgExportStatus !== "exporting") return;

    const timer = setTimeout(() => {
      setSvgExportStatus("failed");
    }, 10000);

    return () => clearTimeout(timer);
  }, [svgExportStatus]);

  useEffect(() => {
    scheduleInitialLoadRetry();
    return cancelLoadRetry;
  }, [cancelLoadRetry, scheduleInitialLoadRetry]);

  return (
    <div className="editor-shell" data-diagram-id={diagramId}>
      <header className="editor-topbar">
        <div className="editor-topbar__left">
          <Link className="editor-topbar__back" href="/diagrams">
            图表库
          </Link>
          <div className="editor-title">
            {titleEditing ? (
              <input
                aria-label="图表标题"
                autoFocus
                className="editor-title__input"
                disabled={titleSaving}
                maxLength={120}
                value={titleDraft}
                onBlur={commitTitleEdit}
                onChange={(event) => setTitleDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void commitTitleEdit();
                  }
                  if (event.key === "Escape") {
                    event.preventDefault();
                    cancelTitleEdit();
                  }
                }}
              />
            ) : (
              <button
                aria-label={`重命名图表：${diagramTitle}`}
                className="editor-title__button"
                type="button"
                onClick={() => {
                  setTitleDraft(diagramTitle);
                  setTitleEditing(true);
                  setTitleError(null);
                }}
              >
                {diagramTitle}
              </button>
            )}
            {titleError ? <span className="editor-title__error">{titleError}</span> : null}
          </div>
        </div>

        <div className="editor-topbar__actions">
          <SaveStatus value={saveStatus} />
          <Button variant="primary" onClick={handleManualSave}>
            保存版本
          </Button>
          <IconButton ariaLabel="打开图表工具" onClick={() => setDrawerOpen(true)}>
            ⋯
          </IconButton>
        </div>
      </header>

      <main className="editor-frame-wrap">
        <iframe
          ref={iframeRef}
          className="editor-frame"
          title="draw.io editor"
          src={editorUrl}
          data-initial-xml={currentXml}
          onLoad={handleEditorFrameLoad}
        />
      </main>

      <Dialog open={showDraftChoice} onClose={() => setShowDraftChoice(false)} title="发现未保存草稿">
        <p>草稿比上次保存版本更新。你可以继续草稿，或丢弃草稿并使用上次保存版本。</p>
        {draftChoiceError ? <p className="dialog-error">{draftChoiceError}</p> : null}
        <div className="dialog-actions">
          <Button
            onClick={() => {
              setDraftChoiceError(null);
              setShowDraftChoice(false);
            }}
            variant="primary"
          >
            继续编辑草稿
          </Button>
          <Button
            onClick={async () => {
              try {
                const response = await fetch(`/api/diagrams/${diagramId}/draft`, { method: "DELETE" });
                if (!response.ok) {
                  throw new Error("Failed to delete draft");
                }

                setDraftChoiceError(null);
                loadXmlIntoEditor(initialXml);
                lastPersistedXmlRef.current = initialXml;
                setSaveStatus("version-saved");
                setShowDraftChoice(false);
                router.refresh();
              } catch {
                setDraftChoiceError("草稿处理失败，请重试。");
              }
            }}
            variant="secondary"
          >
            使用上次保存版本
          </Button>
        </div>
      </Dialog>

      <EditorToolsDrawer
        currentXml={currentXml}
        currentVersionId={currentVersionId}
        open={drawerOpen}
        svgExportStatus={svgExportStatus}
        title={title}
        versions={versions}
        deleteError={deleteError}
        onClose={() => setDrawerOpen(false)}
        onDeleteDiagram={handleDeleteDiagram}
        onRequestSvgExport={requestSvgExport}
        onRestoreVersion={handleRestoreVersion}
      />
    </div>
  );
}
