import { AppShell } from "@/components/app/app-shell";
import { DiagramCard } from "@/components/diagrams/diagram-card";
import { EmptyState } from "@/components/diagrams/empty-state";
import { NewDiagramMenu } from "@/components/diagrams/new-diagram-menu";
import type { DiagramSummary } from "@/lib/diagrams/types";
import Link from "next/link";

type DiagramLibraryProps = {
  diagrams: DiagramSummary[];
  query?: string;
  userEmail: string | null;
};

export function DiagramLibrary({ diagrams, query = "", userEmail }: DiagramLibraryProps) {
  const hasQuery = query.trim().length > 0;

  return (
    <AppShell userEmail={userEmail}>
      <main className="library-page">
        <section className="library-heading">
          <div>
            <h1>图表库</h1>
            <p>管理、导入和打开你的 draw.io 图表</p>
          </div>
          <form className="library-actions" action="/diagrams" role="search">
            <input aria-label="搜索图表标题" name="q" placeholder="搜索图表标题" defaultValue={query} />
            <button className="ui-button ui-button--secondary" type="submit">
              搜索
            </button>
            <NewDiagramMenu />
          </form>
        </section>
        {diagrams.length === 0 && hasQuery ? (
          <section className="empty-state">
            <h2>没有匹配的图表</h2>
            <p>换一个标题关键词再试。</p>
            <Link className="ui-button ui-button--secondary" href="/diagrams">
              清空搜索
            </Link>
          </section>
        ) : diagrams.length === 0 ? (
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
