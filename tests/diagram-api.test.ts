import { beforeEach, describe, expect, it, vi } from "vitest";
import { isLikelyDrawioXml, isValidDiagramTitle } from "@/lib/diagrams/validation";

const deleteDraft = vi.fn();

vi.mock("@/lib/auth/session", () => ({
  requireAuthenticatedUser: vi.fn(async () => ({ id: "user-1", email: "user@example.com" })),
}));

vi.mock("@/lib/db/connection", () => ({
  getDatabase: vi.fn(() => ({ database: true })),
}));

vi.mock("@/lib/diagrams/repository", () => ({
  createDiagramRepository: vi.fn(() => ({ deleteDraft })),
}));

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

describe("diagram draft API", () => {
  beforeEach(() => {
    deleteDraft.mockReset();
  });

  it("deletes the authenticated user's draft", async () => {
    vi.resetModules();
    const { DELETE } = await import("@/app/api/diagrams/[diagramId]/draft/route");

    const response = await DELETE(new Request("http://localhost/api/diagrams/d1/draft"), {
      params: Promise.resolve({ diagramId: "d1" }),
    });

    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(deleteDraft).toHaveBeenCalledWith({ userId: "user-1", diagramId: "d1" });
  });
});
