"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import type { ImportCandidate } from "@/lib/diagrams/import";

type CreateMode = "open" | "library";

type ImportDrawerProps = {
  open: boolean;
  candidate: ImportCandidate | null;
  creating?: boolean;
  onClose: () => void;
  onCreate: (input: { title: string; xml: string; mode: CreateMode }) => void | Promise<void>;
};

type ImportDrawerContentProps = {
  candidate: ImportCandidate | null;
  creating: boolean;
  onCreate: (input: { title: string; xml: string; mode: CreateMode }) => void | Promise<void>;
};

function formatFileSize(fileSize: number) {
  if (fileSize < 1024) return `${fileSize} B`;
  if (fileSize < 1024 * 1024) return `${(fileSize / 1024).toFixed(1)} KB`;
  return `${(fileSize / 1024 / 1024).toFixed(1)} MB`;
}

function statusText(candidate: ImportCandidate | null) {
  if (!candidate) return "请选择 draw.io XML 文件";
  if (candidate.ok) return "解析完成，准备导入";
  if (candidate.error === "empty") return "文件为空，无法导入";
  return "暂不支持该文件内容";
}

function ImportDrawerContent({ candidate, creating, onCreate }: ImportDrawerContentProps) {
  const [title, setTitle] = useState(candidate?.ok ? candidate.title : "");
  const canCreate = Boolean(candidate?.ok && title.trim() && !creating);

  async function handleCreate(mode: CreateMode) {
    if (!candidate?.ok || !title.trim()) return;
    await onCreate({ title: title.trim(), xml: candidate.xml, mode });
  }

  return (
    <div className="import-drawer">
      <div className={candidate?.ok ? "import-drawer__status" : "import-drawer__status import-drawer__status--error"}>
        {statusText(candidate)}
      </div>

      <div className="import-drawer__preview paper-grid" aria-label="导入预览">
        <div className="diagram-card__placeholder" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </div>

      <dl className="import-drawer__meta">
        <div>
          <dt>文件名</dt>
          <dd>{candidate?.fileName ?? "未选择"}</dd>
        </div>
        <div>
          <dt>大小</dt>
          <dd>{candidate ? formatFileSize(candidate.fileSize) : "-"}</dd>
        </div>
      </dl>

      <label className="import-drawer__field">
        <span>图表标题</span>
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          disabled={!candidate?.ok || creating}
          maxLength={120}
          placeholder="输入图表标题"
        />
      </label>

      <div className="import-drawer__actions">
        <Button variant="primary" disabled={!canCreate} onClick={() => handleCreate("open")}>
          创建并打开
        </Button>
        <Button disabled={!canCreate} onClick={() => handleCreate("library")}>
          创建到图表库
        </Button>
      </div>
    </div>
  );
}

export function ImportDrawer({ open, candidate, creating = false, onClose, onCreate }: ImportDrawerProps) {
  const candidateKey = candidate ? `${candidate.fileName}:${candidate.fileSize}:${candidate.ok}` : "empty";

  return (
    <Drawer open={open} onClose={onClose} title="导入图表">
      <ImportDrawerContent key={candidateKey} candidate={candidate} creating={creating} onCreate={onCreate} />
    </Drawer>
  );
}
