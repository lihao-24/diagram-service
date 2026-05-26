import { CreateBlankDiagramButton } from "@/components/diagrams/create-blank-diagram-button";
import { ImportDiagramButton } from "@/components/diagrams/import-diagram-button";

export function EmptyState() {
  return (
    <section className="empty-state">
      <div className="empty-state__preview paper-grid" aria-hidden="true">
        <div />
      </div>
      <div>
        <h2>还没有图表</h2>
        <p>从空白画布开始，或导入现有 draw.io 文件。</p>
      </div>
      <div className="empty-state__actions">
        <CreateBlankDiagramButton>新建空白图表</CreateBlankDiagramButton>
        <ImportDiagramButton className="ui-button ui-button--secondary">导入文件</ImportDiagramButton>
      </div>
    </section>
  );
}
