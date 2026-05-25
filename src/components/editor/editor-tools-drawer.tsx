"use client";

import { useState } from "react";
import { Drawer } from "@/components/ui/drawer";
import { Tabs } from "@/components/ui/tabs";
import { ExportPanel } from "@/components/editor/export-panel";
import { VersionHistory } from "@/components/editor/version-history";
import type { DiagramVersion } from "@/lib/diagrams/types";

type EditorToolsDrawerProps = {
  currentVersionId: string | null;
  open: boolean;
  versions: DiagramVersion[];
  onClose: () => void;
  onExport?: (format: "xml" | "svg") => void;
  onRestoreVersion?: (versionId: string) => void;
};

type ToolsTab = "versions" | "export";

export function EditorToolsDrawer({
  currentVersionId,
  open,
  versions,
  onClose,
  onExport,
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
                versions={versions}
                onRestoreVersion={onRestoreVersion}
              />
            ),
          },
          {
            value: "export",
            label: "导出",
            content: <ExportPanel onExport={onExport} />,
          },
        ]}
      />
    </Drawer>
  );
}
