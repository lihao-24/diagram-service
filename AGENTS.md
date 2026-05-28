# diagram-service Agent Guide

## 项目定位

- `diagram-service` 是个人图表服务，目标是成为类似 KnowNest 和 image-service 的自有 Web 服务。
- 当前已初始化 Next.js App Router 应用、Supabase Auth 边界、SQLite schema/repository、Quiet Workshop UI、API routes、编辑器外壳、真实 draw.io 静态资源、E2E smoke 和生产 Docker 部署链路。
- 核心方案是将 draw.io / diagrams.net 作为 vendored 静态编辑器资源集成在本项目中，并通过 iframe + `postMessage` 使用。
- `diagram-service` 负责登录、图表列表、保存、自动保存、版本历史、恢复、导入导出和部署；draw.io 只负责编辑器 UI 和图表编辑能力。
- `public/drawio/` 已 vendored 真实 diagrams.net / draw.io v30.0.2 静态构建，来源、导入时间和 SHA-256 记录见 `public/drawio/README.md`；升级 draw.io 或验证完整真实编辑、快捷键和复杂导出流程时仍需独立验收。

## 先读入口

- `README.md`：项目目标、MVP 范围和推荐技术方向。
- `docs/README.md`：文档索引和当前事实入口。
- `docs/reference/architecture.md`：架构边界、服务链路和模块职责。
- `docs/reference/data-and-storage.md`：图表、版本、草稿、预览和备份策略。
- `docs/reference/deployment.md`：Docker、环境变量、Caddy 和 Tailscale 部署事实。
- `docs/reference/drawio-integration.md`：draw.io 静态资源集成和 iframe 通信约定。

## 当前目录地图

- `README.md`：人类入口。
- `AGENTS.md`：AI 工作入口。
- `docs/README.md`：文档目录索引。
- `docs/reference/`：当前稳定方案事实。
- `src/app/`：Next.js 页面、布局和 API routes。
- `src/components/`：Quiet Workshop UI、图表库、导入面板和编辑器外壳组件。
- `src/lib/auth/`：Supabase Auth helper。
- `src/lib/db/`：SQLite 连接、schema 和查询 helper。
- `src/lib/diagrams/`：图表、版本、草稿和导入导出逻辑。
- `src/lib/drawio/`：iframe 消息协议、导出格式和编辑器配置。
- `src/app/icon.svg`：应用 favicon；页面品牌图标在 `src/components/app/app-shell.tsx` 中复用。
- `public/drawio/`：vendored draw.io 静态资源位置；来源记录见 `public/drawio/README.md`。
- `compose/prod/`：生产 Docker Compose。
- `env/`：本地和生产 `.env.example`。
- `tests/`：单元/组件/数据层/API 和消息协议测试。
- `e2e/`：Playwright smoke tests。

## 架构边界

- 不把 draw.io 源码改造成 React 组件。draw.io 作为完整静态 Web 应用通过 iframe 嵌入。
- 不让 draw.io 管理文件、用户、历史或权限。所有持久化和权限判断由 `diagram-service` 完成。
- iframe 通信必须校验消息来源和消息类型，不接受任意窗口消息直接写入数据。
- API route 中的 `user_id` 只能来自服务端校验后的 Supabase user，不接受客户端传入。
- 数据读写应集中在服务端 helper 中，不在 UI 组件或 route 中散落 SQL。
- XML 是可编辑源文件；SVG/PNG 只作为预览或导出产物。
- 自动保存和正式版本需要区分，避免每次小改动都制造永久版本噪音。

## 安全与配置

- 不提交真实 `.env`、API key、SQLite 数据库、导入文件、导出文件或运行时数据。
- `.env.example` 和 `env/*.env.example` 只能保存占位值。
- 生产 Docker Compose 读取 `env/prod.env`，该文件必须保持本地 ignored，只能提交 `env/prod.env.example`。
- `public/drawio/` 只能放可公开访问的 draw.io 静态资源，不放用户图表数据。
- 图表 XML 可能包含用户私有信息，默认视为敏感内容。
- 生产服务端口不要直接暴露公网，应走 VPS Caddy + Tailscale。
- 修改鉴权、保存、导入导出、版本历史或部署入口时，要优先检查是否扩大用户数据暴露面。

## 常用验证

- 安装依赖：`pnpm install`
- 本地开发：`pnpm dev`
- Lint：`pnpm lint`
- 类型检查：`pnpm typecheck`
- 测试：`pnpm test`
- E2E：`E2E_AUTH_BYPASS=1 E2E_USE_SYSTEM_CHROME=1 pnpm e2e`
- 构建：`pnpm build`
- 生产部署：`docker compose -f compose/prod/docker-compose.yml up -d --build`
- 空白和换行检查：`git diff --check`

## 文档更新触发器

完成改动前，如果本次变更满足以下任一条件，应同步检查文档：

- 改变 draw.io 集成方式、iframe 消息协议或静态资源位置。
- 改变数据模型、版本策略、自动保存策略、预览生成或备份策略。
- 改变鉴权、用户隔离、导入导出、安全边界或公网入口。
- 新增、删除或重命名环境变量、部署命令、验证命令或生产端口。
- 新增稳定能力、公共 API、数据表或长期复用的业务规则。
- 发现 `AGENTS.md`、`README.md`、`docs/README.md` 或 `docs/reference/` 与实际实现不一致。

更新位置建议：

- Agent 工作方式、目录地图或架构边界变化：更新 `AGENTS.md`。
- 文档入口或目录状态变化：更新 `docs/README.md`。
- 项目概览、运行和部署方式变化：更新 `README.md`。
- 长期系统事实变化：更新 `docs/reference/`。
- 阶段性设计、实施计划或验收记录：放入未来的 `docs/specs/`、`docs/plans/` 或 `docs/reports/`。
