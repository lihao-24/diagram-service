import { notFound } from "next/navigation";
import { EditorShell } from "@/components/editor/editor-shell";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { getDiagramRepository } from "@/lib/diagrams/repository";

export default async function DiagramEditorPage({
  params,
}: {
  params: Promise<{ diagramId: string }>;
}) {
  const user = await requireAuthenticatedUser();
  const { diagramId } = await params;
  const repo = getDiagramRepository();
  const diagram = repo.getDiagramForEdit({ userId: user.id, diagramId });

  if (!diagram) notFound();

  return (
    <EditorShell
      diagramId={diagram.id}
      title={diagram.title}
      initialXml={diagram.xml}
      currentVersionCreatedAt={diagram.currentVersionCreatedAt}
      versions={diagram.versions}
      draft={diagram.draft}
    />
  );
}
