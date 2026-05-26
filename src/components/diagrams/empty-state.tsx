import { CreateBlankDiagramButton } from "@/components/diagrams/create-blank-diagram-button";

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
      <CreateBlankDiagramButton>新建空白图表</CreateBlankDiagramButton>
    </section>
  );
}
