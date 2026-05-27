import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildXmlDownload } from "@/lib/diagrams/export";
import { writeSvgPreview } from "@/lib/diagrams/preview-storage";

describe("buildXmlDownload", () => {
  it("returns a safe filename and xml content", () => {
    const download = buildXmlDownload({ title: "系统/架构图", xml: "<mxfile></mxfile>" });
    expect(download.fileName).toBe("系统-架构图.drawio");
    expect(download.content).toBe("<mxfile></mxfile>");
  });
});

describe("writeSvgPreview", () => {
  it("writes svg preview under data dir and returns public path", () => {
    const dataDir = mkdtempSync(join(tmpdir(), "diagram-preview-"));
    const result = writeSvgPreview({
      dataDir,
      diagramId: "diagram-1",
      versionId: "version-1",
      svg: "<svg><rect /></svg>",
    });

    expect(result.publicPath).toBe("/api/diagrams/diagram-1/previews/version-1.svg");
    expect(readFileSync(result.filePath, "utf8")).toBe("<svg><rect /></svg>");
  });
});
