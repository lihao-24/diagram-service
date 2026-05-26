"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImportDrawer } from "@/components/diagrams/import-drawer";
import { parseImportCandidate, type ImportCandidate } from "@/lib/diagrams/import";

type ImportDiagramButtonProps = {
  children: React.ReactNode;
  className?: string;
  menuItem?: boolean;
};

export function ImportDiagramButton({ children, className = "", menuItem = false }: ImportDiagramButtonProps) {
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
      <button
        className={menuItem ? className : className || "ui-button ui-button--secondary"}
        onClick={() => fileInputRef.current?.click()}
        type="button"
      >
        {children}
      </button>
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
