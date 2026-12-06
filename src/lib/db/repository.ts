import type Database from "better-sqlite3";
import { randomUUID } from "node:crypto";
import type { DiagramDraft, DiagramForEdit, DiagramSummary, DiagramVersion, SaveReason } from "@/lib/diagrams/types";

type CreateDiagramInput = { userId: string; title: string; xml: string };
type DiagramInput = { userId: string; diagramId: string };
type RenameDiagramInput = DiagramInput & { title: string };
type DraftInput = DiagramInput & { xml: string; clientSessionId: string };
type VersionInput = DiagramInput & { xml: string; saveReason: SaveReason };

function nowIso() {
  return new Date().toISOString();
}

function seedE2EDiagram(db: Database.Database, userId: string) {
  if (process.env.E2E_AUTH_BYPASS !== "1" || userId !== "e2e-user") {
    return;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("E2E_AUTH_BYPASS cannot be enabled in production");
  }

  const diagram = db.prepare("SELECT id FROM diagrams WHERE id = 'test-diagram'").get();
  if (diagram) return;

  const createdAt = nowIso();
  db.transaction(() => {
    db.prepare(
      `
      INSERT INTO diagrams (id, user_id, title, created_at, updated_at)
      VALUES ('test-diagram', @userId, 'E2E Test Diagram', @createdAt, @createdAt)
    `,
    ).run({ userId, createdAt });

    db.prepare(
      `
      INSERT INTO diagram_versions (id, diagram_id, version_number, xml, save_reason, created_at)
      VALUES ('test-diagram-version-1', 'test-diagram', 1, '<mxfile></mxfile>', 'initial', @createdAt)
    `,
    ).run({ createdAt });

    db.prepare(
      `
      UPDATE diagrams
      SET current_version_id = 'test-diagram-version-1'
      WHERE id = 'test-diagram'
    `,
    ).run();
  })();
}

export function createDiagramRepository(db: Database.Database) {
  return {
    listDiagrams(input: { userId: string; query: string }): DiagramSummary[] {
      seedE2EDiagram(db, input.userId);
      return db
        .prepare(
          `
          SELECT
            d.id,
            d.title,
            d.updated_at AS updatedAt,
            d.current_version_id AS currentVersionId,
            v.version_number AS currentVersionNumber,
            v.svg_preview_path AS svgPreviewPath
          FROM diagrams d
          LEFT JOIN diagram_versions v ON v.id = d.current_version_id
          WHERE d.user_id = @userId
            AND d.deleted_at IS NULL
            AND d.title LIKE @query
          ORDER BY d.updated_at DESC
        `,
        )
        .all({ userId: input.userId, query: `%${input.query}%` }) as DiagramSummary[];
    },

    createBlankDiagram(input: CreateDiagramInput) {
      const create = db.transaction(() => {
        const diagramId = randomUUID();
        const versionId = randomUUID();
        const createdAt = nowIso();

        db.prepare(
          `
          INSERT INTO diagrams (id, user_id, title, created_at, updated_at)
          VALUES (@diagramId, @userId, @title, @createdAt, @createdAt)
        `,
        ).run({ diagramId, userId: input.userId, title: input.title, createdAt });

        db.prepare(
          `
          INSERT INTO diagram_versions (id, diagram_id, version_number, xml, save_reason, created_at)
          VALUES (@versionId, @diagramId, 1, @xml, 'initial', @createdAt)
        `,
        ).run({ versionId, diagramId, xml: input.xml, createdAt });

        db.prepare(
          `
          UPDATE diagrams
          SET current_version_id = @versionId
          WHERE id = @diagramId
        `,
        ).run({ versionId, diagramId });

        return { id: diagramId, title: input.title, currentVersionId: versionId };
      });

      return create();
    },

    getDraft(input: DiagramInput): DiagramDraft | null {
      return (
        (db
          .prepare(
            `
            SELECT
              a.id,
              a.diagram_id AS diagramId,
              a.xml,
              a.client_session_id AS clientSessionId,
              a.created_at AS createdAt
            FROM diagram_autosaves a
            JOIN diagrams d ON d.id = a.diagram_id
            WHERE d.id = @diagramId
              AND d.user_id = @userId
              AND d.deleted_at IS NULL
          `,
          )
          .get(input) as DiagramDraft | undefined) ?? null
      );
    },

    getDiagramForEdit(input: DiagramInput): DiagramForEdit | null {
      seedE2EDiagram(db, input.userId);
      const diagram = db
        .prepare(
          `
          SELECT
            d.id,
            d.title,
            d.current_version_id AS currentVersionId,
            v.created_at AS currentVersionCreatedAt,
            v.xml
          FROM diagrams d
          LEFT JOIN diagram_versions v ON v.id = d.current_version_id
          WHERE d.id = @diagramId
            AND d.user_id = @userId
            AND d.deleted_at IS NULL
        `,
        )
        .get(input) as
        | {
            id: string;
            title: string;
            currentVersionId: string | null;
            currentVersionCreatedAt: string | null;
            xml: string | null;
          }
        | undefined;

      if (!diagram || diagram.xml === null) return null;

      return {
        id: diagram.id,
        title: diagram.title,
        xml: diagram.xml,
        currentVersionId: diagram.currentVersionId,
        currentVersionCreatedAt: diagram.currentVersionCreatedAt,
        versions: this.listVersions(input),
        draft: this.getDraft(input),
      };
    },

    renameDiagram(input: RenameDiagramInput) {
      const updatedAt = nowIso();
      const result = db
        .prepare(
          `
          UPDATE diagrams
          SET title = @title, updated_at = @updatedAt
          WHERE id = @diagramId
            AND user_id = @userId
            AND deleted_at IS NULL
        `,
        )
        .run({ ...input, updatedAt });

      if (result.changes === 0) throw new Error("Diagram not found");

      return { id: input.diagramId, title: input.title };
    },

    saveDraft(input: DraftInput): DiagramDraft {
      const diagram = db
        .prepare(
          `
          SELECT id
          FROM diagrams
          WHERE id = @diagramId
            AND user_id = @userId
            AND deleted_at IS NULL
        `,
        )
        .get(input);

      if (!diagram) throw new Error("Diagram not found");

      const id = randomUUID();
      const createdAt = nowIso();
      db.prepare(
        `
        INSERT INTO diagram_autosaves (id, diagram_id, xml, client_session_id, created_at)
        VALUES (@id, @diagramId, @xml, @clientSessionId, @createdAt)
        ON CONFLICT(diagram_id) DO UPDATE SET
          id = excluded.id,
          xml = excluded.xml,
          client_session_id = excluded.client_session_id,
          created_at = excluded.created_at
      `,
      ).run({
        id,
        diagramId: input.diagramId,
        xml: input.xml,
        clientSessionId: input.clientSessionId,
        createdAt,
      });

      const draft = this.getDraft({ userId: input.userId, diagramId: input.diagramId });
      if (!draft) throw new Error("Draft was not saved");
      return draft;
    },

    deleteDraft(input: DiagramInput): void {
      db.prepare(
        `
        DELETE FROM diagram_autosaves
        WHERE diagram_id IN (
          SELECT id FROM diagrams
          WHERE id = @diagramId
            AND user_id = @userId
            AND deleted_at IS NULL
        )
      `,
      ).run(input);
    },

    createVersion(input: VersionInput) {
      const create = db.transaction(() => {
        const versionId = randomUUID();
        const createdAt = nowIso();
        const diagram = db
          .prepare(
            `
            SELECT id
            FROM diagrams
            WHERE id = @diagramId
              AND user_id = @userId
              AND deleted_at IS NULL
          `,
          )
          .get(input);

        if (!diagram) throw new Error("Diagram not found");

        const row = db
          .prepare(
            `
            SELECT COALESCE(MAX(version_number), 0) + 1 AS nextVersion
            FROM diagram_versions
            WHERE diagram_id = @diagramId
          `,
          )
          .get({ diagramId: input.diagramId }) as { nextVersion: number };

        db.prepare(
          `
          INSERT INTO diagram_versions (id, diagram_id, version_number, xml, save_reason, created_at)
          VALUES (@versionId, @diagramId, @versionNumber, @xml, @saveReason, @createdAt)
        `,
        ).run({
          versionId,
          diagramId: input.diagramId,
          versionNumber: row.nextVersion,
          xml: input.xml,
          saveReason: input.saveReason,
          createdAt,
        });

        db.prepare(
          `
          UPDATE diagrams
          SET current_version_id = @versionId, updated_at = @createdAt
          WHERE id = @diagramId
        `,
        ).run({
          versionId,
          createdAt,
          diagramId: input.diagramId,
        });

        return { id: versionId, versionNumber: row.nextVersion };
      });

      return create();
    },

    updateVersionPreview(input: { userId: string; diagramId: string; versionId: string; svgPreviewPath: string }) {
      db.prepare(
        `
        UPDATE diagram_versions
        SET svg_preview_path = @svgPreviewPath
        WHERE id = @versionId
          AND diagram_id IN (
            SELECT id FROM diagrams
            WHERE id = @diagramId
              AND user_id = @userId
              AND deleted_at IS NULL
          )
      `,
      ).run(input);
    },

    getVersionPreview(input: DiagramInput & { versionId: string }): { svgPreviewPath: string | null } | null {
      return (
        (db
          .prepare(
            `
            SELECT v.svg_preview_path AS svgPreviewPath
            FROM diagram_versions v
            JOIN diagrams d ON d.id = v.diagram_id
            WHERE v.id = @versionId
              AND d.id = @diagramId
              AND d.user_id = @userId
              AND d.deleted_at IS NULL
          `,
          )
          .get(input) as { svgPreviewPath: string | null } | undefined) ?? null
      );
    },

    listVersions(input: DiagramInput): DiagramVersion[] {
      return db
        .prepare(
          `
          SELECT
            v.id,
            v.version_number AS versionNumber,
            v.save_reason AS saveReason,
            v.created_at AS createdAt
          FROM diagram_versions v
          JOIN diagrams d ON d.id = v.diagram_id
          WHERE d.id = @diagramId
            AND d.user_id = @userId
            AND d.deleted_at IS NULL
          ORDER BY v.version_number DESC
        `,
        )
        .all(input) as DiagramVersion[];
    },

    restoreVersion(input: DiagramInput & { versionId: string }) {
      const restore = db.transaction(() => {
        const version = db
          .prepare(
            `
            SELECT v.xml
            FROM diagram_versions v
            JOIN diagrams d ON d.id = v.diagram_id
            WHERE v.id = @versionId
              AND d.id = @diagramId
              AND d.user_id = @userId
              AND d.deleted_at IS NULL
          `,
          )
          .get(input) as { xml: string } | undefined;

        if (!version) throw new Error("Version not found");

        const restoredVersion = this.createVersion({
          userId: input.userId,
          diagramId: input.diagramId,
          xml: version.xml,
          saveReason: "restore",
        });

        db.prepare(
          `
          DELETE FROM diagram_autosaves
          WHERE diagram_id = @diagramId
        `,
        ).run({ diagramId: input.diagramId });

        return { ...restoredVersion, xml: version.xml };
      });

      return restore();
    },

    deleteDiagram(input: DiagramInput): void {
      db.prepare(
        `
        UPDATE diagrams
        SET deleted_at = @deletedAt
        WHERE id = @diagramId
          AND user_id = @userId
          AND deleted_at IS NULL
      `,
      ).run({ ...input, deletedAt: nowIso() });
    },
  };
}
