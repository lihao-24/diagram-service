import Database from "better-sqlite3";
import { describe, expect, it } from "vitest";
import { runMigrations } from "@/lib/db/migrate";
import { createDiagramRepository } from "@/lib/diagrams/repository";

describe("diagram repository", () => {
  it("creates a diagram with an initial manual version", () => {
    const db = new Database(":memory:");
    runMigrations(db);
    const repo = createDiagramRepository(db);

    const diagram = repo.createBlankDiagram({
      userId: "user-1",
      title: "未命名图表 2026-05-25 21:30",
      xml: "<mxfile></mxfile>",
    });

    const diagrams = repo.listDiagrams({ userId: "user-1", query: "" });
    expect(diagrams).toHaveLength(1);
    expect(diagrams[0]?.id).toBe(diagram.id);
    expect(diagrams[0]?.currentVersionNumber).toBe(1);
  });

  it("stores one autosave draft per diagram", () => {
    const db = new Database(":memory:");
    runMigrations(db);
    const repo = createDiagramRepository(db);
    const diagram = repo.createBlankDiagram({
      userId: "user-1",
      title: "Draft",
      xml: "<mxfile></mxfile>",
    });

    repo.saveDraft({
      userId: "user-1",
      diagramId: diagram.id,
      xml: "<mxfile>one</mxfile>",
      clientSessionId: "a",
    });
    repo.saveDraft({
      userId: "user-1",
      diagramId: diagram.id,
      xml: "<mxfile>two</mxfile>",
      clientSessionId: "a",
    });

    const draft = repo.getDraft({ userId: "user-1", diagramId: diagram.id });
    expect(draft?.xml).toBe("<mxfile>two</mxfile>");
  });

  it("does not create a version for another user's diagram", () => {
    const db = new Database(":memory:");
    runMigrations(db);
    const repo = createDiagramRepository(db);
    const diagram = repo.createBlankDiagram({
      userId: "user-1",
      title: "Owned",
      xml: "<mxfile></mxfile>",
    });

    expect(() =>
      repo.createVersion({
        userId: "user-2",
        diagramId: diagram.id,
        xml: "<mxfile>cross-user</mxfile>",
        saveReason: "manual",
      }),
    ).toThrow("Diagram not found");

    expect(repo.listVersions({ userId: "user-1", diagramId: diagram.id })).toHaveLength(1);
  });

  it("loads editable diagram data only for the owner", () => {
    const db = new Database(":memory:");
    runMigrations(db);
    const repo = createDiagramRepository(db);
    const diagram = repo.createBlankDiagram({
      userId: "user-1",
      title: "Editable",
      xml: "<mxfile>one</mxfile>",
    });

    repo.createVersion({
      userId: "user-1",
      diagramId: diagram.id,
      xml: "<mxfile>two</mxfile>",
      saveReason: "manual",
    });
    repo.saveDraft({
      userId: "user-1",
      diagramId: diagram.id,
      xml: "<mxfile>draft</mxfile>",
      clientSessionId: "session-1",
    });

    const editable = repo.getDiagramForEdit({ userId: "user-1", diagramId: diagram.id });

    expect(editable?.title).toBe("Editable");
    expect(editable?.xml).toBe("<mxfile>two</mxfile>");
    expect(editable?.versions.map((version) => version.versionNumber)).toEqual([2, 1]);
    expect(editable?.draft?.xml).toBe("<mxfile>draft</mxfile>");
    expect(repo.getDiagramForEdit({ userId: "user-2", diagramId: diagram.id })).toBeNull();
  });

  it("returns current version timestamp for edit conflict checks", () => {
    const db = new Database(":memory:");
    runMigrations(db);
    const repo = createDiagramRepository(db);
    const userId = "user-1";
    const created = repo.createBlankDiagram({ userId, title: "A", xml: "<mxfile>v1</mxfile>" });
    const edit = repo.getDiagramForEdit({ userId, diagramId: created.id });

    expect(edit?.currentVersionCreatedAt).toEqual(expect.any(String));
  });

  it("renames a diagram for its owner", () => {
    const db = new Database(":memory:");
    runMigrations(db);
    const repo = createDiagramRepository(db);
    const created = repo.createBlankDiagram({
      userId: "user-1",
      title: "旧标题",
      xml: "<mxfile>v1</mxfile>",
    });

    const renamed = repo.renameDiagram({
      userId: "user-1",
      diagramId: created.id,
      title: "新标题",
    });

    expect(renamed.title).toBe("新标题");
    expect(repo.getDiagramForEdit({ userId: "user-1", diagramId: created.id })?.title).toBe("新标题");
    expect(() =>
      repo.renameDiagram({
        userId: "user-2",
        diagramId: created.id,
        title: "越权标题",
      }),
    ).toThrow("Diagram not found");
  });

  it("deletes an autosave draft", () => {
    const db = new Database(":memory:");
    runMigrations(db);
    const repo = createDiagramRepository(db);
    const userId = "user-1";
    const created = repo.createBlankDiagram({ userId, title: "A", xml: "<mxfile>v1</mxfile>" });
    repo.saveDraft({ userId, diagramId: created.id, xml: "<mxfile>draft</mxfile>", clientSessionId: "s1" });

    repo.deleteDraft({ userId, diagramId: created.id });

    expect(repo.getDraft({ userId, diagramId: created.id })).toBeNull();
  });

  function restoreFixture() {
    const db = new Database(":memory:");
    runMigrations(db);
    const repo = createDiagramRepository(db);
    const userId = "owner";
    const first = repo.createBlankDiagram({ userId, title: "Target", xml: "original" });
    const scope = { userId, diagramId: first.id };
    repo.createVersion({ ...scope, xml: "current", saveReason: "manual" });
    repo.saveDraft({ ...scope, xml: "unsaved", clientSessionId: "editor" });
    return { db, repo, scope, versionId: first.currentVersionId };
  }

  it("rolls back the new version, current XML, pointer and draft when draft deletion fails", () => {
    const { db, repo, scope, versionId } = restoreFixture();
    try {
      const before = repo.getDiagramForEdit(scope);
      db.exec(`CREATE TRIGGER reject_delete BEFORE DELETE ON diagram_autosaves
               BEGIN SELECT RAISE(ABORT, 'draft delete failed'); END`);
      expect(() => repo.restoreVersion({ ...scope, versionId })).toThrow("draft delete failed");
      expect(repo.getDiagramForEdit(scope)).toEqual(before);
    } finally {
      db.close();
    }
  });

  it("appends consecutive restores without overwriting history or changing another diagram", () => {
    const { db, repo, scope, versionId } = restoreFixture();
    try {
      const sibling = repo.createBlankDiagram({ userId: scope.userId, title: "Sibling", xml: "sibling" });
      const other = { ...scope, diagramId: sibling.id };
      repo.saveDraft({ ...other, xml: "other draft", clientSessionId: "other editor" });
      const siblingBefore = repo.getDiagramForEdit(other);
      const history = () => db.prepare("SELECT * FROM diagram_versions WHERE diagram_id = ? ORDER BY version_number").all(scope.diagramId);
      for (const versionNumber of [3, 4]) {
        const previous = history();
        const restored = repo.restoreVersion({ ...scope, versionId });
        expect(restored).toEqual({ id: expect.any(String), versionNumber, xml: "original" });
        expect(history()).toEqual([...previous, expect.objectContaining({ id: restored.id, save_reason: "restore", version_number: versionNumber })]);
        expect(repo.getDiagramForEdit(scope)).toMatchObject({ currentVersionId: restored.id, xml: "original", draft: null });
        expect(repo.getDiagramForEdit(other)).toEqual(siblingBefore);
      }
    } finally {
      db.close();
    }
  });
});
