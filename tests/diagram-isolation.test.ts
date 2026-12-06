import Database from "better-sqlite3";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getDatabase } from "@/lib/db/connection";
import { runMigrations } from "@/lib/db/migrate";
import { createDiagramRepository } from "@/lib/diagrams/repository";
import { POST as create } from "@/app/api/diagrams/route";
import { PATCH as rename, DELETE as remove } from "@/app/api/diagrams/[diagramId]/route";
import { POST as writeDraft, DELETE as discardDraft } from "@/app/api/diagrams/[diagramId]/draft/route";
import { GET as versions, POST as save } from "@/app/api/diagrams/[diagramId]/versions/route";
import { POST as restore } from "@/app/api/diagrams/[diagramId]/versions/[versionId]/restore/route";
import { GET as preview } from "@/app/api/diagrams/[diagramId]/previews/[versionId]/route";

vi.mock("@/lib/db/connection", () => ({ getDatabase: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ requireAuthenticatedUser: async () => ({ id: "reader" }) }));

let db: Database.Database;
let repo: ReturnType<typeof createDiagramRepository>;
let diagramId: string;
let versionId: string;
const scope = () => ({ userId: "reader", diagramId });
const params = () => ({ params: Promise.resolve({ diagramId, versionId }) });
function request(method: string, body?: object) {
  return new Request("http://localhost/api/diagrams?userId=owner", {
    method,
    ...(body && { body: JSON.stringify({ ...body, userId: "owner", user_id: "owner" }) }),
  });
}
function snapshot() {
  return ["diagrams", "diagram_versions", "diagram_autosaves"].map((table) =>
    db.prepare(`SELECT * FROM ${table} ORDER BY id`).all(),
  );
}

beforeEach(() => {
  db = new Database(":memory:");
  runMigrations(db);
  vi.mocked(getDatabase).mockReturnValue(db);
  repo = createDiagramRepository(db);
  const diagram = repo.createBlankDiagram({ userId: "owner", title: "private title", xml: "<mxfile>private</mxfile>" });
  diagramId = diagram.id;
  versionId = diagram.currentVersionId;
  repo.saveDraft({ userId: "owner", diagramId, xml: "private draft", clientSessionId: "owner-session" });
  repo.updateVersionPreview({ userId: "owner", diagramId, versionId, svgPreviewPath: "owner-preview" });
});
afterEach(() => db.close());

it("uses only the authenticated owner when creating a diagram", async () => {
  const response = await create(request("POST", { title: "owned by reader" }));
  expect(response.status).toBe(201);
  const { id } = await response.json();
  expect(repo.getDiagramForEdit({ userId: "owner", diagramId: id })).toBeNull();
  expect(repo.getDiagramForEdit({ userId: "reader", diagramId: id })).not.toBeNull();
});

it("isolates list, editor, draft, version and preview repository reads and preview updates", () => {
  const before = snapshot();
  expect(repo.listDiagrams({ userId: "reader", query: "private" })).toEqual([]);
  expect(repo.getDiagramForEdit(scope())).toBeNull();
  expect(repo.getDraft(scope())).toBeNull();
  expect(repo.listVersions(scope())).toEqual([]);
  expect(repo.getVersionPreview({ ...scope(), versionId })).toBeNull();
  repo.updateVersionPreview({ ...scope(), versionId, svgPreviewPath: "reader-preview" });
  expect(snapshot()).toEqual(before);
});

const forbiddenBody = { xml: "<mxfile>reader</mxfile>", clientSessionId: "reader-session" };
it.each([
  ["draft write", () => writeDraft(request("POST", forbiddenBody), params()), 404],
  ["draft discard", () => discardDraft(request("DELETE"), params()), 200],
  ["manual save", () => save(request("POST", forbiddenBody), params()), 404],
  ["history", () => versions(request("GET"), params()), 200],
  ["restore", () => restore(request("POST", {}), params()), 404],
  ["preview", () => preview(request("GET"), { params: Promise.resolve({ diagramId, versionId: `${versionId}.svg` }) }), 404],
  ["delete", () => remove(request("DELETE"), params()), 200],
] as const)("%s cannot access or change another owner's data", async (name, call, status) => {
  const before = snapshot();
  const response = await call();
  expect(response.status).toBe(status);
  if (name === "history") expect(await response.json()).toEqual([]);
  else expect(await response.text()).not.toMatch(/private|owner-preview/);
  expect(snapshot()).toEqual(before);
});

it("refuses a rename by a non-owner without modifying any records", async () => {
  const before = snapshot();
  await expect(rename(request("PATCH", { title: "reader title" }), params())).rejects.toThrow("Diagram not found");
  expect(snapshot()).toEqual(before);
});

it.each(["different diagram", "soft-deleted diagram"])("rejects restores for a %s with zero writes", (scenario) => {
  const owned = { userId: "owner", diagramId };
  const sibling = repo.createBlankDiagram({ userId: owned.userId, title: "other", xml: "other XML" });
  const requestedVersion = scenario === "different diagram" ? sibling.currentVersionId : versionId;
  if (scenario === "soft-deleted diagram") repo.deleteDiagram(owned);
  const before = snapshot();
  expect(() => repo.restoreVersion({ ...owned, versionId: requestedVersion })).toThrow("Version not found");
  expect(snapshot()).toEqual(before);
});
