"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

type CreateBlankDiagramButtonProps = {
  children: React.ReactNode;
  className?: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  menuItem?: boolean;
  onCreated?: () => void;
};

export function CreateBlankDiagramButton({
  children,
  className = "",
  variant = "primary",
  menuItem = false,
  onCreated,
}: CreateBlankDiagramButtonProps) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);

  async function handleCreate() {
    if (creating) return;
    setCreating(true);
    try {
      const response = await fetch("/api/diagrams", {
        method: "POST",
      });

      if (!response.ok) {
        return;
      }

      const diagram = (await response.json()) as { id: string };
      onCreated?.();
      router.refresh();
      router.push(`/diagrams/${diagram.id}`);
    } finally {
      setCreating(false);
    }
  }

  if (menuItem) {
    return (
      <button className={className} disabled={creating} onClick={handleCreate} type="button">
        {creating ? "创建中" : children}
      </button>
    );
  }

  return (
    <Button variant={variant} className={className} disabled={creating} onClick={handleCreate}>
      {creating ? "创建中" : children}
    </Button>
  );
}
