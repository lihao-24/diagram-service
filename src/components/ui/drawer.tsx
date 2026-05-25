import type { ReactNode } from "react";

export type OpenStateProps = {
  open: boolean;
  onClose: () => void;
};

export function Drawer(props: OpenStateProps & { title: string; children: ReactNode }) {
  if (!props.open) return null;
  return (
    <aside className="ui-drawer" aria-label={props.title}>
      <div className="ui-drawer__header">
        <h2>{props.title}</h2>
        <button className="ui-icon-button" onClick={props.onClose} aria-label="关闭">
          ×
        </button>
      </div>
      <div className="ui-drawer__body">{props.children}</div>
    </aside>
  );
}
