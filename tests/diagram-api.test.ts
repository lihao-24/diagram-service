import { beforeEach, describe, expect, it, vi } from "vitest";
import { isLikelyDrawioXml, isValidDiagramTitle } from "@/lib/diagrams/validation";

const deleteDraft = vi.fn();
const createVersion = vi.fn();
const updateVersionPreview = vi.fn();
const writeSvgPreview = vi.fn();

vi.mock("@/lib/auth/session", () => ({
  requireAuthenticatedUser: vi.fn(async () => ({ id: "user-1", email: "user@example.com" })),
}));

vi.mock("@/lib/env", () => ({
  readServerEnv: vi.fn(() => ({ dataDir: "/tmp/diagram-service-test" })),
}));

vi.mock("@/lib/db/connection", () => ({
  getDatabase: vi.fn(() => ({ database: true })),
}));

vi.mock("@/lib/diagrams/repository", () => ({
  createDiagramRepository: vi.fn(() => ({ createVersion, deleteDraft, updateVersionPreview })),
}));

vi.mock("@/lib/diagrams/preview-storage", () => ({
  writeSvgPreview,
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

describe("diagram versions API", () => {
  beforeEach(() => {
    createVersion.mockReset();
    updateVersionPreview.mockReset();
    writeSvgPreview.mockReset();
  });

  it("stores a provided svg preview for a new manual version", async () => {
    vi.resetModules();
    createVersion.mockReturnValue({ id: "version-1", versionNumber: 2 });
    writeSvgPreview.mockReturnValue({
      filePath: "/tmp/diagram-service-test/previews/d1/version-1.svg",
      publicPath: "/api/diagrams/d1/previews/version-1.svg",
    });
    const { POST } = await import("@/app/api/diagrams/[diagramId]/versions/route");

    const response = await POST(
      new Request("http://localhost/api/diagrams/d1/versions", {
        method: "POST",
        body: JSON.stringify({ xml: "<mxfile></mxfile>", svg: "<svg><rect /></svg>" }),
      }),
      {
        params: Promise.resolve({ diagramId: "d1" }),
      },
    );

    await expect(response.json()).resolves.toEqual({
      id: "version-1",
      versionNumber: 2,
      svgPreviewPath: "/api/diagrams/d1/previews/version-1.svg",
    });
    expect(response.status).toBe(201);
    expect(writeSvgPreview).toHaveBeenCalledWith({
      dataDir: "/tmp/diagram-service-test",
      diagramId: "d1",
      versionId: "version-1",
      svg: "<svg><rect /></svg>",
    });
    expect(updateVersionPreview).toHaveBeenCalledWith({
      userId: "user-1",
      diagramId: "d1",
      versionId: "version-1",
      svgPreviewPath: "/api/diagrams/d1/previews/version-1.svg",
    });
  });

  it("keeps the manual version save successful when svg preview writing fails", async () => {
    vi.resetModules();
    createVersion.mockReturnValue({ id: "version-1", versionNumber: 2 });
    writeSvgPreview.mockImplementation(() => {
      throw new Error("preview disk unavailable");
    });
    const { POST } = await import("@/app/api/diagrams/[diagramId]/versions/route");

    const response = await POST(
      new Request("http://localhost/api/diagrams/d1/versions", {
        method: "POST",
        body: JSON.stringify({ xml: "<mxfile></mxfile>", svg: "<svg><rect /></svg>" }),
      }),
      {
        params: Promise.resolve({ diagramId: "d1" }),
      },
    );

    await expect(response.json()).resolves.toEqual({
      id: "version-1",
      versionNumber: 2,
      svgPreviewPath: null,
    });
    expect(response.status).toBe(201);
    expect(updateVersionPreview).not.toHaveBeenCalled();
  });
});
