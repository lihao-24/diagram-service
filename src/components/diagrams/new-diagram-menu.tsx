import { Button } from "@/components/ui/button";
import { Menu } from "@/components/ui/menu";

export function NewDiagramMenu() {
  return (
    <Menu
      label="新建图表菜单"
      items={[
        { label: "空白图表", onSelect: () => undefined },
        { label: "导入 draw.io 文件", onSelect: () => undefined },
      ]}
    >
      <Button variant="primary" className="new-diagram-button">
        <span aria-hidden="true">+</span>
        新建
      </Button>
    </Menu>
  );
}
