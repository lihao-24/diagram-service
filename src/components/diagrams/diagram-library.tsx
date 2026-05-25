import { AppShell } from "@/components/app/app-shell";
import { DiagramCard } from "@/components/diagrams/diagram-card";
import { EmptyState } from "@/components/diagrams/empty-state";
import { NewDiagramMenu } from "@/components/diagrams/new-diagram-menu";
import type { DiagramSummary } from "@/lib/diagrams/types";

type DiagramLibraryProps = {
  diagrams: DiagramSummary[];
  userEmail: string | null;
};

export function DiagramLibrary({ diagrams, userEmail }: DiagramLibraryProps) {
  return (
    <AppShell userEmail={userEmail}>
      <main className="library-page">
        <section className="library-heading">
          <div>
            <h1>图表库</h1>
            <p>管理、导入和打开你的 draw.io 图表</p>
          </div>
          <div className="library-actions">
            <input aria-label="搜索图表标题" placeholder="搜索图表标题" />
            <NewDiagramMenu />
          </div>
        </section>
        {diagrams.length === 0 ? (
          <EmptyState />
        ) : (
          <section className="diagram-grid" aria-label="图表列表">
            {diagrams.map((diagram) => (
              <DiagramCard key={diagram.id} diagram={diagram} />
            ))}
          </section>
        )}
      </main>
    </AppShell>
  );
}
