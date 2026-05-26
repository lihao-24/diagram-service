import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { getDatabase } from "@/lib/db/connection";
import { createDiagramRepository } from "@/lib/diagrams/repository";

type RouteContext = {
  params: Promise<{ diagramId: string }>;
};

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

function notFound(message: string) {
  return NextResponse.json({ error: message }, { status: 404 });
}

async function readJsonObject(request: Request) {
  try {
    const body = (await request.json()) as unknown;
    return body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request, context: RouteContext) {
  const user = await requireAuthenticatedUser();
  const { diagramId } = await context.params;
  const body = await readJsonObject(request);
  if (!body) {
    return badRequest("Invalid JSON body");
  }

  if (typeof body.xml !== "string") {
    return badRequest("xml is required");
  }
  if (typeof body.clientSessionId !== "string" || body.clientSessionId.trim().length === 0) {
    return badRequest("clientSessionId is required");
  }

  const repo = createDiagramRepository(getDatabase());
  try {
    const draft = repo.saveDraft({
      userId: user.id,
      diagramId,
      xml: body.xml,
      clientSessionId: body.clientSessionId.trim(),
    });
    return NextResponse.json({
      id: draft.id,
      diagramId: draft.diagramId,
      clientSessionId: draft.clientSessionId,
      createdAt: draft.createdAt,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Diagram not found") {
      return notFound("Diagram not found");
    }
    throw error;
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await requireAuthenticatedUser();
  const { diagramId } = await context.params;
  const repo = createDiagramRepository(getDatabase());
  repo.deleteDraft({ userId: user.id, diagramId });
  return NextResponse.json({ ok: true });
}
