import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { getDatabase } from "@/lib/db/connection";
import { writeSvgPreview } from "@/lib/diagrams/preview-storage";
import { createDiagramRepository } from "@/lib/diagrams/repository";
import { readServerEnv } from "@/lib/env";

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

export async function GET(_request: Request, context: RouteContext) {
  const user = await requireAuthenticatedUser();
  const { diagramId } = await context.params;
  const repo = createDiagramRepository(getDatabase());
  const versions = repo.listVersions({ userId: user.id, diagramId });
  return NextResponse.json(versions);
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

  const svg = typeof body.svg === "string" && body.svg.trim().startsWith("<svg") ? body.svg : null;
  const repo = createDiagramRepository(getDatabase());
  try {
    const version = repo.createVersion({
      userId: user.id,
      diagramId,
      xml: body.xml,
      saveReason: "manual",
    });
    let svgPreviewPath: string | null = null;

    if (svg) {
      try {
        const preview = writeSvgPreview({
          dataDir: readServerEnv().dataDir,
          diagramId,
          versionId: version.id,
          svg,
        });
        repo.updateVersionPreview({
          userId: user.id,
          diagramId,
          versionId: version.id,
          svgPreviewPath: preview.publicPath,
        });
        svgPreviewPath = preview.publicPath;
      } catch (error) {
        console.error("Failed to store version svg preview", error);
      }
    }

    return NextResponse.json({ ...version, svgPreviewPath }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "Diagram not found") {
      return notFound("Diagram not found");
    }
    throw error;
  }
}
