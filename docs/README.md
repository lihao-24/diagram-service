# diagram-service Docs

本文档目录记录 `diagram-service` 的当前方案事实和后续实现入口。

## 当前入口

- `../README.md`：项目目标、MVP 范围和推荐技术方向。
- `../AGENTS.md`：后续 AI 工作窗口的项目约束、目录地图和验证规则。
- `reference/architecture.md`：目标架构、模块职责和部署链路。
- `reference/data-and-storage.md`：图表数据、版本历史、草稿和备份策略。
- `reference/deployment.md`：Docker Compose、环境变量、Caddy 和 Tailscale 生产部署事实。
- `reference/drawio-integration.md`：vendored draw.io 静态资源集成和 iframe 通信边界。

## 文档状态

`docs/reference/` 记录当前已落地实现和仍然有效的系统边界。阶段性设计和实施计划保留在 `docs/superpowers/` 下，作为本轮 MVP 任务来源和历史记录。

当前实现已经包含应用代码、SQLite schema、API routes、UI、应用品牌图标、测试、生产 Docker 部署链路和 vendored diagrams.net / draw.io 静态构建。`public/drawio/` 当前来源为 v30.0.2 `draw.war`，导入记录和 SHA-256 见 `public/drawio/README.md`。

后续建议按需增加：

- `specs/`：阶段性产品和技术设计。
- `plans/`：实施计划和任务拆分。
- `reports/`：验证报告、review、上线记录和问题复盘。
- `reference/auth-and-security.md`：当鉴权和权限模型落地后补充。

## 更新原则

- `docs/reference/` 只记录长期有效的当前事实。
- 阶段性推演、取舍和任务拆分不要写进 reference，放到未来的 specs/plans/reports。
- 如果实现与本文档不一致，优先更新文档或明确标记文档已过时。
- 不在文档中保存真实密钥、生产 `.env`、数据库 dump、导入文件、导出文件或用户图表内容。
