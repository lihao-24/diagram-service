import { describe, expect, it } from "vitest";
import { buildXmlDownload } from "@/lib/diagrams/export";

describe("buildXmlDownload", () => {
  it("returns a safe filename and xml content", () => {
    const download = buildXmlDownload({ title: "系统/架构图", xml: "<mxfile></mxfile>" });
    expect(download.fileName).toBe("系统-架构图.drawio");
    expect(download.content).toBe("<mxfile></mxfile>");
  });
});
