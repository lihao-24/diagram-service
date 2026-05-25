import { describe, expect, it } from "vitest";

import { isDrawioMessage, parseDrawioMessage } from "@/lib/drawio/messages";

describe("isDrawioMessage", () => {
  it("accepts known drawio events", () => {
    expect(isDrawioMessage({ event: "save", xml: "<mxfile></mxfile>" })).toBe(
      true,
    );
  });

  it("rejects unknown messages", () => {
    expect(
      isDrawioMessage({ event: "unknown", xml: "<mxfile></mxfile>" }),
    ).toBe(false);
  });

  it("parses proto=json string messages", () => {
    expect(
      parseDrawioMessage(JSON.stringify({ event: "autosave", xml: "<mxfile>draft</mxfile>" })),
    ).toEqual({ event: "autosave", xml: "<mxfile>draft</mxfile>" });
  });

  it("ignores invalid proto=json string messages", () => {
    expect(parseDrawioMessage("{not-json")).toBeNull();
    expect(parseDrawioMessage(JSON.stringify({ event: "unknown" }))).toBeNull();
  });
});
