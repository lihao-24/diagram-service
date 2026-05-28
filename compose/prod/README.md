# diagram-service production compose

Run from the project root:

```bash
docker compose -f compose/prod/docker-compose.yml up -d --build
```

The service listens on port `3020`. Public access should go through VPS Caddy and Tailscale.

Before deploying, create local `env/prod.env` from `env/prod.env.example` and fill real Supabase values. Do not commit `env/prod.env`.

Required runtime data mount:

```text
/Users/hao/Desktop/lihao-data/diagram-service -> /app/data
```

Useful checks:

```bash
docker compose -f compose/prod/docker-compose.yml config --quiet
docker compose -f compose/prod/docker-compose.yml ps
docker compose -f compose/prod/docker-compose.yml logs --tail=80 diagram-service
curl -I http://127.0.0.1:3020/login
```
