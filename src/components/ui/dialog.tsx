import { useId, type ReactNode } from "react";
import type { OpenStateProps } from "@/components/ui/drawer";

type DialogProps = OpenStateProps & {
  title: string;
  description?: string;
  children: ReactNode;
};

export function Dialog({ open, onClose, title, description, children }: DialogProps) {
  const titleId = useId();
  const descriptionId = useId();

  if (!open) return null;
  return (
    <div className="ui-dialog-backdrop" role="presentation">
      <section
        className="ui-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
      >
        <header className="ui-dialog__header">
          <div>
            <h2 id={titleId}>{title}</h2>
            {description ? <p id={descriptionId}>{description}</p> : null}
          </div>
          <button className="ui-icon-button" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </header>
        <div className="ui-dialog__body">{children}</div>
      </section>
    </div>
  );
}
