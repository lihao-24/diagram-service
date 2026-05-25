import { Button } from "@/components/ui/button";
import type { DiagramVersion } from "@/lib/diagrams/types";

type VersionHistoryProps = {
  currentVersionId: string | null;
  versions: DiagramVersion[];
  onRestoreVersion?: (versionId: string) => void;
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

export function VersionHistory({ currentVersionId, versions, onRestoreVersion }: VersionHistoryProps) {
  if (versions.length === 0) {
    return <p className="editor-tools-empty">暂无版本历史</p>;
  }

  return (
    <div className="version-history" aria-label="版本历史列表">
      {versions.map((version) => {
        const isCurrent = version.id === currentVersionId;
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
            </div>
            <Button
              disabled={isCurrent}
              onClick={() => onRestoreVersion?.(version.id)}
              variant="secondary"
            >
              恢复为新版本
            </Button>
          </article>
        );
      })}
    </div>
  );
}
