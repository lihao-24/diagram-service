import { Button } from "@/components/ui/button";
import { buildXmlDownload } from "@/lib/diagrams/export";

type ExportPanelProps = {
  currentXml: string;
  svgStatus: "idle" | "exporting" | "failed";
  title: string;
  onRequestSvgExport: () => void;
};

function downloadFile(input: { content: string; fileName: string; mimeType: string }) {
  const blob = new Blob([input.content], { type: input.mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = input.fileName;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function svgStatusLabel(status: ExportPanelProps["svgStatus"]) {
  if (status === "exporting") return "导出中";
  if (status === "failed") return "导出失败，请重试。";
  return null;
}

export function ExportPanel({ currentXml, svgStatus, title, onRequestSvgExport }: ExportPanelProps) {
  function handleXmlExport() {
    downloadFile(buildXmlDownload({ title, xml: currentXml }));
  }

  return (
    <div className="export-panel" aria-label="导出选项">
      <article className="export-panel__row">
        <div>
          <strong>.drawio / .xml</strong>
          <p>保留可编辑源文件</p>
        </div>
        <Button onClick={handleXmlExport} variant="secondary">
          导出
        </Button>
      </article>
      <article className="export-panel__row">
        <div>
          <strong>SVG</strong>
          <p>{svgStatusLabel(svgStatus) ?? "用于文档、网页和预览"}</p>
        </div>
        <Button disabled={svgStatus === "exporting"} onClick={onRequestSvgExport} variant="secondary">
          {svgStatus === "exporting" ? "导出中" : "导出"}
        </Button>
      </article>
    </div>
  );
}
