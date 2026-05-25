import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { getDatabase } from "@/lib/db/connection";
import { createDiagramRepository } from "@/lib/diagrams/repository";

type RouteContext = {
  params: Promise<{ diagramId: string }>;
};

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await requireAuthenticatedUser();
  const { diagramId } = await context.params;
  const repo = createDiagramRepository(getDatabase());
  repo.deleteDiagram({ userId: user.id, diagramId });
  return NextResponse.json({ ok: true });
}
