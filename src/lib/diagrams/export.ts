export function safeFileName(title: string) {
  return title.trim().replace(/[\\/:*?"<>|]+/g, "-") || "diagram";
}

export function buildXmlDownload(input: { title: string; xml: string }) {
  return {
    fileName: `${safeFileName(input.title)}.drawio`,
    content: input.xml,
    mimeType: "application/xml;charset=utf-8",
  };
}
