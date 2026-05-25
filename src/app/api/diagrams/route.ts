import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { getDatabase } from "@/lib/db/connection";
import { createDiagramRepository } from "@/lib/diagrams/repository";
import { isValidDiagramTitle } from "@/lib/diagrams/validation";

const EMPTY_XML =
  '<mxfile><diagram name="Page-1"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/></root></mxGraphModel></diagram></mxfile>';

function fallbackTitle() {
  return `未命名图表 ${new Date().toISOString().slice(0, 16).replace("T", " ")}`;
}

async function readJsonObject(request: Request) {
  try {
    const body = (await request.json()) as unknown;
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export async function POST(request: Request) {
  const user = await requireAuthenticatedUser();
  const body = await readJsonObject(request);

  const title =
    typeof body.title === "string" && isValidDiagramTitle(body.title)
      ? body.title.trim()
      : fallbackTitle();
  const xml = typeof body.xml === "string" ? body.xml : EMPTY_XML;
  const repo = createDiagramRepository(getDatabase());
  const diagram = repo.createBlankDiagram({ userId: user.id, title, xml });
  return NextResponse.json(diagram, { status: 201 });
}
