import { describe, expect, it } from "vitest";

import { buildDrawioEditorUrl } from "@/lib/drawio/editor-url";
import { isDrawioMessage, parseDrawioMessage } from "@/lib/drawio/messages";

describe("buildDrawioEditorUrl", () => {
  it("loads the vendored drawio index explicitly", () => {
    expect(buildDrawioEditorUrl()).toBe(
      "/drawio/index.html?embed=1&proto=json&lang=zh&spin=1&saveAndExit=0&noSaveBtn=1",
    );
  });
});

describe("isDrawioMessage", () => {
  it("accepts known drawio events", () => {
    expect(isDrawioMessage({ event: "save", xml: "<mxfile></mxfile>" })).toBe(
      true,
    );
  });

  it("accepts drawio load acknowledgements", () => {
    expect(isDrawioMessage({ event: "load" })).toBe(true);
  });

  it("accepts drawio xml export events", () => {
    expect(isDrawioMessage({ event: "export", format: "xml", xml: "<mxfile>current</mxfile>" })).toBe(true);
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
