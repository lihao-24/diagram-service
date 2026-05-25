export type SaveReason = "manual" | "restore" | "import" | "initial";

export type DiagramSummary = {
  id: string;
  title: string;
  updatedAt: string;
  currentVersionId: string | null;
  currentVersionNumber: number | null;
  svgPreviewPath: string | null;
};

export type DiagramDraft = {
  id: string;
  diagramId: string;
  xml: string;
  clientSessionId: string;
  createdAt: string;
};

export type DiagramVersion = {
  id: string;
  versionNumber: number;
  saveReason: SaveReason;
  createdAt: string;
};

export type DiagramForEdit = {
  id: string;
  title: string;
  xml: string;
  currentVersionId: string | null;
  versions: DiagramVersion[];
  draft: DiagramDraft | null;
};
