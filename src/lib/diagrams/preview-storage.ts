import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export function writeSvgPreview(input: {
  dataDir: string;
  diagramId: string;
  versionId: string;
  svg: string;
}) {
  const previewDir = join(input.dataDir, "previews", input.diagramId);
  mkdirSync(previewDir, { recursive: true });

  const filePath = join(previewDir, `${input.versionId}.svg`);
  writeFileSync(filePath, input.svg, "utf8");

  return {
    filePath,
    publicPath: `/api/diagrams/${input.diagramId}/previews/${input.versionId}.svg`,
  };
}
