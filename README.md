# diagram-service

`diagram-service` 是一个个人图表管理服务，用来集中管理、编辑、保存和恢复 draw.io / diagrams.net 图表。它将 draw.io 作为内嵌静态编辑器使用，由本服务负责登录、图表库、版本历史、草稿、导入导出、预览和部署。

生产入口：

```text
https://diagram.lihao66.top
```

## 当前能力

- Supabase Auth 登录保护。
- 图表库列表、搜索、空状态引导、卡片菜单和删除。
- 新建空白图表。
- 导入 `.drawio` / `.xml` 文件。
- 通过 iframe 打开 vendored draw.io 编辑器。
- 手动保存 XML，并生成正式版本。
- 自动保存草稿。
- 草稿比正式版本更新时，可选择继续草稿或使用上次保存版本。
- 版本历史列表和历史版本恢复。
- 导出 `.drawio` 和 SVG。
- 保存时 best-effort 写入 SVG 预览，列表页优先展示预览。
- 应用品牌图标和 favicon。
- Docker Compose 生产部署到本机 `3020`，由 VPS Caddy + Tailscale 对外代理。

## 技术栈

- Next.js App Router
- React
- TypeScript
- Supabase Auth
- SQLite
- vendored diagrams.net / draw.io 静态资源
- Docker Compose
- Caddy + Tailscale

`public/drawio/` 已 vendored 真实 diagrams.net / draw.io 静态构建，当前来源为 v30.0.2 `draw.war`。来源、导入时间和 SHA-256 记录见 `public/drawio/README.md`。

## 架构边界

draw.io 不作为独立公网服务，也不被改造成 React 组件。当前集成方式是：

```text
diagram-service 编辑页
  -> iframe 加载 /drawio/
  -> postMessage 与 draw.io 通信
  -> diagram-service API 保存 XML、草稿、版本和预览
```

责任边界：

- `diagram-service` 负责用户、权限、图表库、保存、版本、恢复、导入导出和部署。
- draw.io 负责编辑器 UI、图形交互、XML 编辑和导出能力。
- API route 中的用户身份只能来自服务端 Supabase 校验。
- 图表 XML 视为敏感数据，不写入日志或 Git。

## 本地开发

安装依赖：

```bash
pnpm install
```

启动开发服务：

```bash
pnpm dev
```

默认端口是 `3020`。

本地环境变量可参考：

```text
env/local.env.example
```

## 验证

常用检查：

```bash
pnpm typecheck
pnpm test
pnpm build
git diff --check
```

E2E smoke：

```bash
E2E_AUTH_BYPASS=1 E2E_USE_SYSTEM_CHROME=1 pnpm e2e
```

`E2E_USE_SYSTEM_CHROME=1` 用于当前机器缺少 Playwright bundled Chromium 时改用系统 Google Chrome。

## 生产部署

生产 compose 文件：

```text
compose/prod/docker-compose.yml
```

部署命令：

```bash
docker compose -f compose/prod/docker-compose.yml up -d --build
```

生产环境需要在本地创建 `env/prod.env`，不要提交到 Git。模板文件：

```text
env/prod.env.example
```

必要变量：

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=replace-me
DIAGRAM_DATA_DIR=/app/data
```

生产链路：

```text
https://diagram.lihao66.top
  -> VPS Caddy
  -> Tailscale
  -> Mac mini Docker
  -> diagram-service:3020
```

部署细节见 `docs/reference/deployment.md`。

## 数据目录

运行时数据不进入 Git。生产 Docker 将宿主机数据目录挂载到容器 `/app/data`：

```text
/Users/hao/Desktop/lihao-data/diagram-service:/app/data
```

核心数据包括：

- SQLite 数据库。
- SVG 预览文件。
- 未来可能长期保留的导出文件。

## 文档入口

- `AGENTS.md`：AI 工作约束、目录地图、架构边界和验证规则。
- `docs/README.md`：文档索引和当前事实入口。
- `docs/reference/architecture.md`：架构边界、服务链路和模块职责。
- `docs/reference/data-and-storage.md`：图表数据、版本历史、草稿和备份策略。
- `docs/reference/deployment.md`：Docker、Caddy、Tailscale 和生产环境变量。
- `docs/reference/drawio-integration.md`：vendored draw.io 静态资源集成和 iframe 通信边界。

## 已知边界

- 完整真实编辑、快捷键、复杂导出流程仍建议在 draw.io 升级或关键发布前人工验收。
- 当前不包含多人实时协作、复杂分享权限、文件夹树、WebDAV、AI 生成图表或模板市场。
- draw.io 静态资源升级应作为独立变更处理，并更新 `public/drawio/README.md` 的来源和校验信息。
