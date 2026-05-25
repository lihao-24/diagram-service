"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImportDrawer } from "@/components/diagrams/import-drawer";
import { Button } from "@/components/ui/button";
import { Menu } from "@/components/ui/menu";
import { parseImportCandidate, type ImportCandidate } from "@/lib/diagrams/import";

export function NewDiagramMenu() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [candidate, setCandidate] = useState<ImportCandidate | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const text = await file.text();
    setCandidate(parseImportCandidate({ fileName: file.name, fileSize: file.size, text }));
    setDrawerOpen(true);
  }

  async function handleCreate(input: { title: string; xml: string; mode: "open" | "library" }) {
    setCreating(true);
    try {
      const response = await fetch("/api/diagrams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: input.title, xml: input.xml }),
      });

      if (!response.ok) {
        return;
      }

      const diagram = (await response.json()) as { id: string };
      setDrawerOpen(false);
      router.refresh();
      if (input.mode === "open") {
        router.push(`/diagrams/${diagram.id}`);
      }
    } finally {
      setCreating(false);
    }
  }

  return (
    <>
      <Menu
        label="新建图表菜单"
        items={[
          { label: "空白图表", onSelect: () => undefined },
          { label: "导入文件", onSelect: () => fileInputRef.current?.click() },
        ]}
      >
        <Button variant="primary" className="new-diagram-button">
          <span aria-hidden="true">+</span>
          新建
        </Button>
      </Menu>
      <input
        ref={fileInputRef}
        className="new-diagram-menu__file-input"
        aria-label="导入文件"
        type="file"
        accept=".drawio,.xml"
        onChange={handleFileChange}
      />
      <ImportDrawer
        open={drawerOpen}
        candidate={candidate}
        creating={creating}
        onClose={() => setDrawerOpen(false)}
        onCreate={handleCreate}
      />
    </>
  );
}
