export function isValidDiagramTitle(title: string) {
  return title.trim().length > 0 && title.trim().length <= 120;
}

export function isLikelyDrawioXml(xml: string) {
  const trimmed = xml.trim();
  return trimmed.startsWith("<mxfile") || trimmed.includes("<mxGraphModel");
}
