import { describe, expect, it } from "vitest";
import { isLikelyDrawioXml, isValidDiagramTitle } from "@/lib/diagrams/validation";

describe("diagram validation", () => {
  it("accepts a non-empty title", () => {
    expect(isValidDiagramTitle("系统架构图")).toBe(true);
  });

  it("rejects empty titles", () => {
    expect(isValidDiagramTitle("   ")).toBe(false);
  });

  it("accepts drawio xml sources", () => {
    expect(isLikelyDrawioXml("<mxfile></mxfile>")).toBe(true);
    expect(isLikelyDrawioXml("<root><mxGraphModel /></root>")).toBe(true);
  });

  it("rejects unrelated text as drawio xml", () => {
    expect(isLikelyDrawioXml("<svg></svg>")).toBe(false);
    expect(isLikelyDrawioXml("not xml")).toBe(false);
  });
});
