"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { DiagramVersion } from "@/lib/diagrams/types";

type VersionHistoryProps = {
  currentVersionId: string | null;
  onRestoreVersion: (versionId: string) => Promise<void>;
  versions: DiagramVersion[];
};

function formatSavedTime(value: string) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function sourceLabel(source: DiagramVersion["saveReason"]) {
  const labels: Record<DiagramVersion["saveReason"], string> = {
    initial: "初始版本",
    manual: "手动保存",
    restore: "恢复生成",
    import: "导入创建",
  };
  return labels[source];
}

export function VersionHistory({ currentVersionId, onRestoreVersion, versions }: VersionHistoryProps) {
  const [restoringVersionId, setRestoringVersionId] = useState<string | null>(null);
  const [failedVersionId, setFailedVersionId] = useState<string | null>(null);

  async function restoreVersion(versionId: string) {
    if (!window.confirm("恢复这个版本？会基于该版本创建一个新版本，不会覆盖当前历史。")) return;

    setRestoringVersionId(versionId);
    setFailedVersionId(null);

    try {
      await onRestoreVersion(versionId);
    } catch {
      setFailedVersionId(versionId);
    } finally {
      setRestoringVersionId(null);
    }
  }

  if (versions.length === 0) {
    return <p className="editor-tools-empty">暂无版本历史</p>;
  }

  return (
    <div className="version-history" aria-label="版本历史列表">
      {versions.map((version) => {
        const isCurrent = version.id === currentVersionId;
        const isRestoring = version.id === restoringVersionId;
        return (
          <article className="version-history__row" key={version.id}>
            <div className="version-history__main">
              <div className="version-history__title">
                <strong>v{version.versionNumber}</strong>
                {isCurrent ? <span>当前</span> : null}
              </div>
              <p>
                {formatSavedTime(version.createdAt)} · {sourceLabel(version.saveReason)}
              </p>
              {failedVersionId === version.id ? <p>恢复失败，请重试。</p> : null}
            </div>
            <Button
              disabled={isCurrent || isRestoring}
              onClick={() => restoreVersion(version.id)}
              variant="secondary"
            >
              {isRestoring ? "恢复中" : "恢复为新版本"}
            </Button>
          </article>
        );
      })}
    </div>
  );
}
