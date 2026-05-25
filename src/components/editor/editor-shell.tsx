"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { EditorToolsDrawer } from "@/components/editor/editor-tools-drawer";
import { SaveStatus, type SaveStatusValue } from "@/components/editor/save-status";
import type { DiagramDraft, DiagramVersion } from "@/lib/diagrams/types";
import { buildDrawioEditorUrl } from "@/lib/drawio/editor-url";
import { isAllowedDrawioOrigin, isDrawioMessage } from "@/lib/drawio/messages";

type EditorShellProps = {
  diagramId: string;
  title: string;
  initialXml: string;
  versions: DiagramVersion[];
  draft: DiagramDraft | null;
};

export function EditorShell({ diagramId, title, initialXml, versions, draft }: EditorShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatusValue>(draft ? "draft-saved" : "version-saved");
  const editorUrl = useMemo(() => buildDrawioEditorUrl(), []);
  const currentVersionId = versions[0]?.id ?? null;

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (!isAllowedDrawioOrigin(event.origin, window.location.origin) || !isDrawioMessage(event.data)) {
        return;
      }

      if (event.data.event === "autosave") {
        setSaveStatus("dirty");
      }

      if (event.data.event === "save") {
        setSaveStatus("dirty");
      }
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  return (
    <div className="editor-shell" data-diagram-id={diagramId}>
      <header className="editor-topbar">
        <div className="editor-topbar__left">
          <Link className="editor-topbar__back" href="/diagrams">
            图表库
          </Link>
          <h1>{title}</h1>
        </div>

        <div className="editor-topbar__actions">
          <SaveStatus value={saveStatus} />
          <Button variant="primary" onClick={() => setSaveStatus("version-saved")}>
            保存版本
          </Button>
          <IconButton ariaLabel="打开图表工具" onClick={() => setDrawerOpen(true)}>
            ⋯
          </IconButton>
        </div>
      </header>

      <main className="editor-frame-wrap">
        <iframe
          className="editor-frame"
          title="draw.io editor"
          src={editorUrl}
          data-initial-xml={initialXml}
        />
      </main>

      <EditorToolsDrawer
        currentVersionId={currentVersionId}
        open={drawerOpen}
        versions={versions}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}
