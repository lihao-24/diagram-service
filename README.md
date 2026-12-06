# diagram-service

个人图表服务。生产入口由 VPS Caddy 经 Tailscale 转发到 Mac mini 的 3020 端口，仅通过该私网链路提供公网访问。

首次部署从 `env/prod.env.example` 复制到本机 `env/prod.env` 并填写 Supabase 配置。在仓库根目录执行：

```sh
docker compose -f compose/prod/docker-compose.yml config --quiet
docker compose -f compose/prod/docker-compose.yml up -d --build
curl -I http://127.0.0.1:3020/login
```

备份宿主机挂载目录中的 SQLite 数据库和 `previews/`。备份 SQLite 时停止写入或使用 SQLite 在线备份，导出文件按留存要求另存。

内嵌编辑器的来源和校验值见 [draw.io 来源记录](public/drawio/README.md)。
