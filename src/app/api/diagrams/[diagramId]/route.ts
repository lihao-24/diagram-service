import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { getDatabase } from "@/lib/db/connection";
import { createDiagramRepository } from "@/lib/diagrams/repository";
import { isValidDiagramTitle } from "@/lib/diagrams/validation";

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

async function readJsonObject(request: Request) {
  try {
    const body = (await request.json()) as unknown;
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const user = await requireAuthenticatedUser();
  const { diagramId } = await context.params;
  const body = await readJsonObject(request);
  const title = typeof body.title === "string" ? body.title.trim() : "";

  if (!isValidDiagramTitle(title)) {
    return NextResponse.json({ error: "Invalid title" }, { status: 400 });
  }

  const repo = createDiagramRepository(getDatabase());
  const diagram = repo.renameDiagram({ userId: user.id, diagramId, title });
  return NextResponse.json(diagram);
}
