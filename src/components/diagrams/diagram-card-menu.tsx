"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";

type DiagramCardMenuProps = {
  diagramId: string;
  title: string;
};

export function DiagramCardMenu({ diagramId, title }: DiagramCardMenuProps) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [failed, setFailed] = useState(false);

  async function deleteDiagram() {
    setDeleting(true);
    setFailed(false);
    try {
      const response = await fetch(`/api/diagrams/${diagramId}`, { method: "DELETE" });
      if (!response.ok) {
        setFailed(true);
        return;
      }
      setConfirmOpen(false);
      router.refresh();
    } catch {
      setFailed(true);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="diagram-card-menu">
      <IconButton
        ariaLabel={`${title} 更多操作`}
        className="diagram-card__menu-button"
        onClick={() => setMenuOpen((value) => !value)}
      >
        ⋯
      </IconButton>
      {menuOpen ? (
        <div className="ui-menu__content diagram-card-menu__content">
          <button
            className="ui-menu__item ui-menu__item--danger"
            onClick={() => {
              setMenuOpen(false);
              setConfirmOpen(true);
            }}
            type="button"
          >
            删除图表
          </button>
        </div>
      ) : null}
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} title={`删除“${title}”？`}>
        <p>此操作会删除图表和版本历史，无法在当前版本中恢复。</p>
        {failed ? <p className="dialog-error">删除失败，请重试。</p> : null}
        <div className="dialog-actions">
          <Button onClick={() => setConfirmOpen(false)} variant="secondary">
            取消
          </Button>
          <Button disabled={deleting} onClick={deleteDiagram} variant="danger">
            {deleting ? "删除中" : "删除图表"}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
