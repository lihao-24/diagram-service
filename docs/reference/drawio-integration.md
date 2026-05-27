# draw.io Integration

## 方案决定

采用 vendored 静态资源集成，而不是独立 draw.io 服务，也不是源码级组件化改造。

```text
diagram-service/public/drawio/
  -> draw.io 构建后的静态资源

diagram-service 编辑页
  -> iframe 加载 /drawio/
```

这样可以保持一个对外服务入口：

```text
https://diagram.lihao66.top
```

当前 `public/drawio/` 已 vendored 真实 diagrams.net / draw.io 静态构建，来源为 v30.0.2 `draw.war`，Imported at 2026-05-27，SHA-256 记录见 `public/drawio/README.md`。升级或替换真实资源应作为独立变更，并继续记录来源版本、获取方式和校验值。

## 为什么不做组件化

draw.io 是完整 Web 应用，不是为 React/Next.js 组件化嵌入设计的组件库。

源码级组件化会带来：

- 后续同步官方版本困难。
- 编辑器全局状态和业务状态边界不清。
- Next.js 构建和 draw.io 构建耦合。
- 调试复杂，收益有限。

iframe 隔离能保留清晰边界：draw.io 负责编辑，`diagram-service` 负责保存和产品层能力。

## 通信模型

父页面负责：

- 加载当前图表 XML。
- 创建 iframe。
- 等待 draw.io ready/init 事件。
- 将 XML 发送给 iframe。
- 接收保存、退出、导出等事件。
- 调用服务端 API 保存草稿、正式版本或预览。

draw.io iframe 负责：

- 展示编辑器。
- 接收 XML 并打开图表。
- 用户编辑图表。
- 在保存或导出时返回 XML / SVG / PNG 等内容。

## 消息安全

实现时必须：

- 限定 iframe src 为本站 `/drawio/` 路径。
- 校验 `postMessage` 的 `origin`。
- 校验消息来源必须是当前 draw.io iframe 的 `contentWindow`。
- 校验消息结构和事件类型。
- 忽略未知事件。
- 保存 API 必须重新做服务端鉴权，不能只相信前端消息。

## 静态资源更新策略

draw.io 资源建议作为 vendored 第三方产物处理：

- 明确记录来源版本、获取方式和更新时间。
- 不在业务改动中顺手升级 draw.io。
- 升级 draw.io 时单独验证加载、保存、导出、快捷键和预览生成。
- 如果资源体积过大，后续可以考虑单独脚本下载或单独 Docker layer 管理。

## MVP 验收标准

第一版 iframe 集成至少要验证：

- 新建空白图表可以打开。
- 已保存 XML 可以重新加载继续编辑。
- 手动保存能写入服务端。
- 自动保存草稿能在刷新后继续。
- 导出 SVG 可用于列表预览。
- iframe 消息只接受预期来源和预期事件。

当前已实现父页面消息边界、保存/草稿/恢复/导出父侧 wiring、编辑器工具低频删除入口和 automated E2E smoke。E2E smoke 已覆盖 iframe `/drawio/index.html` 可访问和真实 HTML 标记存在；完整真实编辑、快捷键、XML 往返和复杂导出流程仍建议人工验收。
