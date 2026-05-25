# diagram-service production compose

Run from the project root:

```bash
docker compose -f compose/prod/docker-compose.yml up -d --build
```

The service listens on port `3020`. Public access should go through VPS Caddy and Tailscale.
