"use client";

import { CreateBlankDiagramButton } from "@/components/diagrams/create-blank-diagram-button";
import { ImportDiagramButton } from "@/components/diagrams/import-diagram-button";

export function NewDiagramMenu() {
  return (
    <details className="ui-menu">
      <summary className="ui-button ui-button--primary new-diagram-button" aria-label="新建图表菜单">
        <span aria-hidden="true">+</span>
        新建
      </summary>
      <div className="ui-menu__content">
        <CreateBlankDiagramButton className="ui-menu__item" menuItem>
          空白图表
        </CreateBlankDiagramButton>
        <ImportDiagramButton className="ui-menu__item" menuItem>
          导入文件
        </ImportDiagramButton>
      </div>
    </details>
  );
}
