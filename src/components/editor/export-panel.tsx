import { Button } from "@/components/ui/button";

type ExportPanelProps = {
  onExport?: (format: "xml" | "svg") => void;
};

export function ExportPanel({ onExport }: ExportPanelProps) {
  return (
    <div className="export-panel" aria-label="导出选项">
      <article className="export-panel__row">
        <div>
          <strong>.drawio / .xml</strong>
          <p>保留可编辑源文件</p>
        </div>
        <Button onClick={() => onExport?.("xml")} variant="secondary">
          导出
        </Button>
      </article>
      <article className="export-panel__row">
        <div>
          <strong>SVG</strong>
          <p>用于文档、网页和预览</p>
        </div>
        <Button onClick={() => onExport?.("svg")} variant="secondary">
          导出
        </Button>
      </article>
    </div>
  );
}
