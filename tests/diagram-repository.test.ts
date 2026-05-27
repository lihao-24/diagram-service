import Database from "better-sqlite3";
import { describe, expect, it } from "vitest";
import { runMigrations } from "@/lib/db/migrate";
import { createDiagramRepository } from "@/lib/diagrams/repository";
import type { DiagramVersion } from "@/lib/diagrams/types";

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

  it("clears stale draft after restoring a version", () => {
    const db = new Database(":memory:");
    runMigrations(db);
    const repo = createDiagramRepository(db);
    const diagram = repo.createBlankDiagram({
      userId: "user-1",
      title: "Restore",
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
      xml: "<mxfile>stale-draft</mxfile>",
      clientSessionId: "session-1",
    });

    const initialVersion = (repo
      .listVersions({ userId: "user-1", diagramId: diagram.id }) as DiagramVersion[])
      .find((version) => version.versionNumber === 1);

    const restored = repo.restoreVersion({
      userId: "user-1",
      diagramId: diagram.id,
      versionId: initialVersion!.id,
    });

    expect(restored.xml).toBe("<mxfile>one</mxfile>");
    expect(repo.getDraft({ userId: "user-1", diagramId: diagram.id })).toBeNull();
    expect(repo.getDiagramForEdit({ userId: "user-1", diagramId: diagram.id })?.xml).toBe(
      "<mxfile>one</mxfile>",
    );
  });
});
