import type { ReactNode } from "react";

export type MenuItem = {
  label: string;
  danger?: boolean;
  onSelect: () => void;
};

export type MenuProps = {
  label: string;
  items: MenuItem[];
  children: ReactNode;
};

export function Menu({ label, items, children }: MenuProps) {
  return (
    <details className="ui-menu">
      <summary aria-label={label}>{children}</summary>
      <div className="ui-menu__content">
        {items.map((item) => (
          <button
            key={item.label}
            className={item.danger ? "ui-menu__item ui-menu__item--danger" : "ui-menu__item"}
            onClick={item.onSelect}
            type="button"
          >
            {item.label}
          </button>
        ))}
      </div>
    </details>
  );
}
