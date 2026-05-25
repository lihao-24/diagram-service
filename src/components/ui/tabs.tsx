import { useId, type KeyboardEvent, type ReactNode } from "react";

export type TabItem<TValue extends string> = {
  value: TValue;
  label: string;
  content: ReactNode;
};

type TabsProps<TValue extends string> = {
  value: TValue;
  onChange: (value: TValue) => void;
  items: TabItem<TValue>[];
};

export function Tabs<TValue extends string>({ value, onChange, items }: TabsProps<TValue>) {
  const baseId = useId();
  const active = items.find((item) => item.value === value) ?? items[0];

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (items.length === 0) return;

    const lastIndex = items.length - 1;
    const nextIndexByKey: Record<string, number> = {
      ArrowLeft: index === 0 ? lastIndex : index - 1,
      ArrowRight: index === lastIndex ? 0 : index + 1,
      Home: 0,
      End: lastIndex,
    };
    const nextIndex = nextIndexByKey[event.key];

    if (nextIndex === undefined) return;
    event.preventDefault();
    onChange(items[nextIndex].value);
  }

  return (
    <div className="ui-tabs">
      <div className="ui-tabs__list" role="tablist">
        {items.map((item, index) => {
          const tabId = `${baseId}-tab-${index}`;
          const panelId = `${baseId}-panel-${index}`;
          return (
          <button
            key={item.value}
            id={tabId}
            className={item.value === value ? "ui-tabs__tab ui-tabs__tab--active" : "ui-tabs__tab"}
            role="tab"
            aria-selected={item.value === value}
            aria-controls={panelId}
            type="button"
            onClick={() => onChange(item.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {item.label}
          </button>
          );
        })}
      </div>
      <div
        className="ui-tabs__panel"
        id={active ? `${baseId}-panel-${items.indexOf(active)}` : undefined}
        role="tabpanel"
        aria-labelledby={active ? `${baseId}-tab-${items.indexOf(active)}` : undefined}
      >
        {active?.content}
      </div>
    </div>
  );
}
