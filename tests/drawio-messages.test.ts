import { describe, expect, it } from "vitest";

import { isDrawioMessage } from "@/lib/drawio/messages";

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
});
