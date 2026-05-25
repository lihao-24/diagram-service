"use client";

import { useState } from "react";
import { Drawer } from "@/components/ui/drawer";
import { Tabs } from "@/components/ui/tabs";
import { ExportPanel } from "@/components/editor/export-panel";
import { VersionHistory } from "@/components/editor/version-history";
import type { DiagramVersion } from "@/lib/diagrams/types";

type EditorToolsDrawerProps = {
  currentXml: string;
  currentVersionId: string | null;
  open: boolean;
  svgExportStatus: "idle" | "exporting" | "failed";
  title: string;
  versions: DiagramVersion[];
  onClose: () => void;
  onRequestSvgExport: () => void;
  onRestoreVersion: (versionId: string) => Promise<void>;
};

type ToolsTab = "versions" | "export";

export function EditorToolsDrawer({
  currentXml,
  currentVersionId,
  open,
  svgExportStatus,
  title,
  versions,
  onClose,
  onRequestSvgExport,
  onRestoreVersion,
}: EditorToolsDrawerProps) {
  const [tab, setTab] = useState<ToolsTab>("versions");

  return (
    <Drawer open={open} onClose={onClose} title="图表工具">
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          {
            value: "versions",
            label: "版本历史",
            content: (
              <VersionHistory
                currentVersionId={currentVersionId}
                onRestoreVersion={onRestoreVersion}
                versions={versions}
              />
            ),
          },
          {
            value: "export",
            label: "导出",
            content: (
              <ExportPanel
                currentXml={currentXml}
                svgStatus={svgExportStatus}
                title={title}
                onRequestSvgExport={onRequestSvgExport}
              />
            ),
          },
        ]}
      />
    </Drawer>
  );
}
