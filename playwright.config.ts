import { defineConfig, devices } from "@playwright/test";

const browserChannel = process.env.E2E_USE_SYSTEM_CHROME === "1" ? "chrome" : undefined;

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  use: {
    baseURL: "http://127.0.0.1:3020",
    trace: "on-first-retry",
  },
  webServer: {
    command:
      "E2E_AUTH_BYPASS=1 NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co NEXT_PUBLIC_SUPABASE_ANON_KEY=e2e-anon DIAGRAM_DATA_DIR=/tmp/diagram-service-e2e pnpm dev",
    url: "http://127.0.0.1:3020",
    reuseExistingServer: true,
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"], channel: browserChannel } },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: browserChannel } },
  ],
});
