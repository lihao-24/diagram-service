import { isLikelyDrawioXml } from "@/lib/diagrams/validation";

export type ImportCandidate =
  | { ok: true; fileName: string; fileSize: number; title: string; xml: string }
  | { ok: false; fileName: string; fileSize: number; error: "empty" | "unsupported" };

export function inferTitleFromFileName(fileName: string) {
  return fileName.replace(/\.(drawio|xml)$/i, "").trim() || "未命名图表";
}

export function parseImportCandidate(input: {
  fileName: string;
  fileSize: number;
  text: string;
}): ImportCandidate {
  const text = input.text.trim();
  if (!text) {
    return { ok: false, fileName: input.fileName, fileSize: input.fileSize, error: "empty" };
  }
  if (!isLikelyDrawioXml(text)) {
    return { ok: false, fileName: input.fileName, fileSize: input.fileSize, error: "unsupported" };
  }
  return {
    ok: true,
    fileName: input.fileName,
    fileSize: input.fileSize,
    title: inferTitleFromFileName(input.fileName),
    xml: text,
  };
}
