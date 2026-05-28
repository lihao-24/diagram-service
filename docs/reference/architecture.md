# Architecture

## 目标形态

`diagram-service` 是自有产品入口，draw.io / diagrams.net 是内嵌编辑器内核。

```text
用户
  -> https://diagram.lihao66.top
  -> VPS Caddy
  -> Tailscale
  -> Mac mini Docker
  -> diagram-service:3020
```

应用内部：

```text
diagram-service
  -> Next.js 页面和 API
  -> Supabase Auth
  -> SQLite
  -> public/drawio/ 静态编辑器位置
  -> 本地磁盘数据目录
```

当前实现已包含 Next.js App Router 页面、API routes、Supabase Auth helper、SQLite 连接/schema/repository、图表库、导入确认、编辑器外壳、应用品牌图标和生产 Docker 部署链路。`public/drawio/` 已 vendored diagrams.net / draw.io v30.0.2 静态构建，来源记录见 `public/drawio/README.md`。

## 核心边界

- `diagram-service` 负责产品层：登录、图表库、保存、版本、恢复、导入导出和部署。
- draw.io 负责编辑层：图表编辑 UI、图形交互、XML 加载、XML 保存和 SVG/PNG 导出。
- draw.io 不直接连接数据库，不保存用户图表，不决定权限。
- 浏览器中的父页面负责控制 iframe 生命周期，并将编辑器事件转成服务端 API 调用。

## 集成方式

采用 vendored 静态资源方式：

```text
public/drawio/
  -> draw.io 构建后的静态文件
```

编辑页通过 iframe 加载：

```text
/drawio/
```

父页面和 iframe 之间通过 `postMessage` 通信：

```text
编辑页加载图表 XML
  -> postMessage 给 draw.io iframe
  -> 用户编辑
  -> draw.io 返回保存/导出事件
  -> diagram-service API 写入版本或草稿
```

## 推荐应用模块

```text
src/app/
  页面、API routes、布局、健康检查

src/lib/auth/
  Supabase Auth、cookie session 和用户校验

src/lib/db/
  SQLite 连接、schema、migration 和事务 helper

src/lib/diagrams/
  图表 CRUD、版本、草稿、恢复、导入导出

src/lib/drawio/
  iframe 消息类型、消息校验、编辑器配置和导出格式

public/drawio/
  vendored draw.io 静态资源位置；来源记录见 public/drawio/README.md

compose/prod/
  生产 Docker Compose 和部署说明
```

## 生产端口建议

- `3020`：`diagram-service`。

如后续需要单独暴露 draw.io core，再考虑新端口；当前方案默认不需要单独 draw.io 服务。

## 主要风险

- draw.io vendored 静态资源升级可能带来 iframe 消息协议或资源路径变化。
- draw.io 已 vendored 为真实静态资源，但升级 draw.io 或验证完整真实编辑、快捷键和复杂导出流程时仍需人工验收。
- draw.io 不是 React 组件，不能假设能被 Next.js 组件生命周期直接控制。
- 图表 XML 可能包含用户私密信息，日志和错误上报不能记录完整 XML。
- 自动保存过于频繁会导致版本表快速膨胀，需要节流和保留策略。
