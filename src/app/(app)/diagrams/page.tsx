import { DiagramLibrary } from "@/components/diagrams/diagram-library";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { getDatabase } from "@/lib/db/connection";
import { createDiagramRepository } from "@/lib/diagrams/repository";

export default async function DiagramsPage() {
  const user = await requireAuthenticatedUser();
  const repo = createDiagramRepository(getDatabase());
  const diagrams = repo.listDiagrams({ userId: user.id, query: "" });

  return <DiagramLibrary diagrams={diagrams} userEmail={user.email} />;
}
