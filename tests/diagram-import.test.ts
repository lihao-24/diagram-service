import { describe, expect, it } from "vitest";
import { parseImportCandidate } from "@/lib/diagrams/import";

describe("parseImportCandidate", () => {
  it("accepts drawio xml and infers title", () => {
    const result = parseImportCandidate({
      fileName: "architecture.drawio",
      fileSize: 128,
      text: "<mxfile><diagram></diagram></mxfile>",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.title).toBe("architecture");
      expect(result.xml).toContain("<mxfile");
    }
  });

  it("rejects empty files", () => {
    const result = parseImportCandidate({ fileName: "empty.xml", fileSize: 0, text: "" });
    expect(result.ok).toBe(false);
  });
});
