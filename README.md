# diagram-service

`diagram-service` 是个人图表服务，目标是提供类似 KnowNest 和 image-service 的自有入口，用于管理、编辑、保存和恢复 draw.io / diagrams.net 图表。

当前项目已落地第一版 MVP 骨架：Next.js App Router、Supabase Auth 边界、SQLite 数据层、图表库 UI、搜索/删除、用户菜单、导入确认、编辑器外壳、草稿/版本 API、E2E smoke 和 Docker 部署骨架。

`public/drawio/` 已 vendored 真实 diagrams.net / draw.io 静态资源，当前来源为 v30.0.2 `draw.war`；来源、导入时间和 SHA-256 记录见 `public/drawio/README.md`。真实 iframe 可访问和 HTML 标记已有 automated E2E smoke 覆盖，完整真实编辑、快捷键和复杂导出流程仍建议人工验收。

## 目标

- 提供 `diagram.lihao66.top` 形式的个人图表服务入口。
- 通过 Supabase Auth 复用现有登录体系。
- 提供图表列表、新建、打开、保存、自动保存、版本历史、恢复、导入和导出。
- 将 draw.io 作为 vendored 静态编辑器资源集成到本服务中，通过 iframe 嵌入使用。
- 由 `diagram-service` 自己负责数据保存、用户隔离、历史版本、预览和部署。

## 推荐技术方向

- 应用框架：Next.js App Router、React、TypeScript。
- 鉴权：Supabase Auth。
- 数据库：SQLite 起步，后续可迁移到 Postgres。
- 编辑器：vendored draw.io 静态资源，放在 `public/drawio/`，通过 iframe 加载。
- 通信方式：父页面与 draw.io iframe 使用 `postMessage` 进行 `load`、`save`、`export` 等交互。
- 部署：Mac mini Docker 运行，VPS Caddy 通过 Tailscale 反向代理。

## 预期生产链路

```text
https://diagram.lihao66.top
  -> VPS Caddy
  -> Tailscale
  -> Mac mini Docker
  -> diagram-service:3020
```

draw.io 不单独暴露为公网服务。它作为本应用的静态资源存在：

```text
https://diagram.lihao66.top/drawio/
```

## MVP 范围

第一版建议只做：

- 登录保护。
- 图表列表。
- 搜索、空状态导入、卡片删除和用户菜单。
- 新建空白图表。
- 打开编辑器。
- 手动保存 XML。
- 自动保存草稿。
- 草稿冲突时选择继续草稿或使用上次保存版本。
- 版本历史列表。
- 从历史版本恢复。
- 导入 `.drawio` / `.xml`。
- 导出 `.drawio` 和 SVG，保存时 best-effort 写入 SVG 预览。
- Docker 生产部署到本机 `3020` 端口。

暂不做：

- 多人实时协作。
- 复杂分享权限。
- 文件夹树。
- WebDAV。
- AI 生成图表。
- 模板市场。
- draw.io 源码组件化改造。

## 文档入口

- `AGENTS.md`：后续 AI 工作窗口的项目约束和工作方式。
- `docs/README.md`：文档索引和当前事实入口。
- `docs/reference/architecture.md`：目标架构和模块边界。
- `docs/reference/data-and-storage.md`：数据模型、版本、草稿和备份策略。
- `docs/reference/drawio-integration.md`：draw.io vendored 静态资源和 iframe 集成约定。

## 本地开发

```bash
pnpm install
pnpm dev
```

默认开发端口为 `3020`。

## 验证

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

E2E smoke：

```bash
E2E_AUTH_BYPASS=1 E2E_USE_SYSTEM_CHROME=1 pnpm e2e
```

`E2E_USE_SYSTEM_CHROME=1` 用于当前机器缺少 Playwright bundled Chromium 时改用系统 Google Chrome。

## 生产部署

```bash
docker compose -f compose/prod/docker-compose.yml up -d --build
```

生产环境需要提供 `env/prod.env`，至少包含：

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=replace-me
DIAGRAM_DATA_DIR=/app/data
```
