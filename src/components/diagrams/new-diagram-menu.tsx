"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CreateBlankDiagramButton } from "@/components/diagrams/create-blank-diagram-button";
import { ImportDrawer } from "@/components/diagrams/import-drawer";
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
      <details className="ui-menu">
        <summary className="ui-button ui-button--primary new-diagram-button" aria-label="新建图表菜单">
          <span aria-hidden="true">+</span>
          新建
        </summary>
        <div className="ui-menu__content">
          <CreateBlankDiagramButton className="ui-menu__item" menuItem>
            空白图表
          </CreateBlankDiagramButton>
          <button className="ui-menu__item" onClick={() => fileInputRef.current?.click()} type="button">
            导入文件
          </button>
        </div>
      </details>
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
