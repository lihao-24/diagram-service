# Deployment

## 生产链路

当前生产入口：

```text
https://diagram.lihao66.top
  -> VPS Caddy
  -> Tailscale
  -> Mac mini Docker
  -> diagram-service:3020
```

`diagram-service` 容器在 Mac mini 上监听宿主机 `3020`。VPS Caddy 通过 Mac mini 的 Tailscale IP 反向代理到该端口。

## Docker Compose

生产 compose 文件位于：

```text
compose/prod/docker-compose.yml
```

部署命令从仓库根目录执行：

```bash
docker compose -f compose/prod/docker-compose.yml up -d --build
```

Compose 会构建 `Dockerfile`，容器名为 `diagram-service`，并将宿主机 `3020` 映射到容器 `3020`。

## 环境变量

生产 compose 读取本地文件：

```text
env/prod.env
```

该文件不提交到 Git。仓库只保留占位模板：

```text
env/prod.env.example
```

必要变量：

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=replace-me
DIAGRAM_DATA_DIR=/app/data
```

## 数据目录

生产数据通过 Docker volume 挂载：

```text
/Users/hao/Desktop/lihao-data/diagram-service:/app/data
```

SQLite、预览文件和未来导出文件都应落在该数据目录下，不进入 Git。

## Docker 构建注意事项

`better-sqlite3` 是 native dependency。生产镜像基于 Alpine 和 Node 24，构建阶段需要 `python3`、`make`、`g++` 以便在没有合适预编译包时通过 `node-gyp` 编译。

`pnpm-workspace.yaml` 中的 `allowBuilds` 是 pnpm 供应链策略的一部分，Docker 依赖安装阶段必须复制该文件。当前允许的 install scripts：

```yaml
allowBuilds:
  better-sqlite3: true
  sharp: true
  unrs-resolver: true
```

不要在 Dockerfile 中绕过 build scripts；需要新增 native 或 postinstall 依赖时，应明确更新 `pnpm-workspace.yaml`。

## VPS Caddy

VPS Caddy 站点示例：

```caddyfile
diagram.lihao66.top {
    reverse_proxy 100.78.150.78:3020
}
```

其中 `100.78.150.78` 是 Mac mini 的 Tailscale IP。实际 IP 变化时需要更新 Caddyfile。

常用检查：

```bash
sudo caddy fmt --overwrite /etc/caddy/Caddyfile
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
curl -I http://diagram.lihao66.top/login
curl -I https://diagram.lihao66.top/login
```

HTTP 正常时通常会返回 `308` 跳转到 HTTPS。HTTPS 初次访问需要 Caddy 成功申请证书。

## 部署验证

Mac mini 本机：

```bash
docker compose -f compose/prod/docker-compose.yml ps
docker compose -f compose/prod/docker-compose.yml logs --tail=80 diagram-service
curl -I http://127.0.0.1:3020/login
curl -I http://127.0.0.1:3020/icon.svg
```

VPS：

```bash
curl -I http://diagram.lihao66.top/login
curl -I https://diagram.lihao66.top/login
sudo journalctl -u caddy -n 120 -l --no-pager
```
