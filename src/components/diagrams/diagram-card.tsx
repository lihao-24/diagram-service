import type { DiagramSummary } from "@/lib/diagrams/types";
import { IconButton } from "@/components/ui/icon-button";

type DiagramCardProps = {
  diagram: DiagramSummary;
};

function formatUpdatedAt(value: string) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function DiagramCard({ diagram }: DiagramCardProps) {
  return (
    <article className="diagram-card">
      <a className="diagram-card__open" href={`/diagrams/${diagram.id}`} aria-label={`打开 ${diagram.title}`}>
        <div className={diagram.svgPreviewPath ? "diagram-card__preview" : "diagram-card__preview paper-grid"}>
          {diagram.svgPreviewPath ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={diagram.svgPreviewPath} alt="" />
          ) : (
            <div className="diagram-card__placeholder" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
          )}
        </div>
      </a>
      <div className="diagram-card__body">
        <div className="diagram-card__meta">
          <h2>
            <a href={`/diagrams/${diagram.id}`}>{diagram.title}</a>
          </h2>
          <p>
            更新于 {formatUpdatedAt(diagram.updatedAt)}
            {diagram.currentVersionNumber ? ` · v${diagram.currentVersionNumber}` : ""}
          </p>
        </div>
        <IconButton ariaLabel={`${diagram.title} 更多操作`} className="diagram-card__menu-button">
          ⋯
        </IconButton>
      </div>
    </article>
  );
}
