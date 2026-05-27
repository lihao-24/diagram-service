import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { getDatabase } from "@/lib/db/connection";
import { createDiagramRepository } from "@/lib/diagrams/repository";
import { readServerEnv } from "@/lib/env";

type RouteContext = {
  params: Promise<{ diagramId: string; versionId: string }>;
};

function notFound() {
  return NextResponse.json({ error: "Preview not found" }, { status: 404 });
}

export async function GET(_request: Request, context: RouteContext) {
  const user = await requireAuthenticatedUser();
  const { diagramId, versionId: versionFileName } = await context.params;
  if (!versionFileName.endsWith(".svg")) {
    return notFound();
  }

  const versionId = versionFileName.slice(0, -4);
  if (!versionId) {
    return notFound();
  }

  const repo = createDiagramRepository(getDatabase());
  const preview = repo.getVersionPreview({ userId: user.id, diagramId, versionId });

  if (!preview?.svgPreviewPath) {
    return notFound();
  }

  const filePath = join(readServerEnv().dataDir, "previews", diagramId, `${versionId}.svg`);
  let svg: string;
  try {
    svg = await readFile(filePath, "utf8");
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
      return notFound();
    }
    throw error;
  }

  return new Response(svg, {
    headers: {
      "Cache-Control": "private, max-age=60",
      "Content-Type": "image/svg+xml; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
