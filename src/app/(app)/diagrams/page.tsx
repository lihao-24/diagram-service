import { DiagramLibrary } from "@/components/diagrams/diagram-library";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { getDatabase } from "@/lib/db/connection";
import { createDiagramRepository } from "@/lib/diagrams/repository";

type DiagramsPageProps = {
  searchParams?: Promise<{
    q?: string;
  }>;
};

export default async function DiagramsPage({ searchParams }: DiagramsPageProps) {
  const user = await requireAuthenticatedUser();
  const params = await searchParams;
  const query = typeof params?.q === "string" ? params.q.trim() : "";
  const repo = createDiagramRepository(getDatabase());
  const diagrams = repo.listDiagrams({ userId: user.id, query });

  return <DiagramLibrary diagrams={diagrams} userEmail={user.email} query={query} />;
}
