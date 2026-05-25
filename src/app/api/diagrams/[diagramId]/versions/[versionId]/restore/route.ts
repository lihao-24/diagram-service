import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { getDatabase } from "@/lib/db/connection";
import { createDiagramRepository } from "@/lib/diagrams/repository";

type RouteContext = {
  params: Promise<{ diagramId: string; versionId: string }>;
};

function notFound(message: string) {
  return NextResponse.json({ error: message }, { status: 404 });
}

export async function POST(_request: Request, context: RouteContext) {
  const user = await requireAuthenticatedUser();
  const { diagramId, versionId } = await context.params;
  const repo = createDiagramRepository(getDatabase());

  try {
    const version = repo.restoreVersion({ userId: user.id, diagramId, versionId });
    return NextResponse.json(version, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "Version not found") {
      return notFound("Version not found");
    }
    throw error;
  }
}
