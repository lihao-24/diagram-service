# diagram-service MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first working `diagram-service` MVP: authenticated diagram library, Quiet Workshop UI, diagram creation/import, embedded draw.io editor shell, draft autosave, formal versions, restore, editor-only export, and production deployment skeleton.

**Architecture:** Start from a Next.js App Router TypeScript app. Keep product UI, auth helpers, SQLite persistence, diagram domain logic, and draw.io iframe protocol in separate modules so each boundary can be tested independently. Use SQLite as the source of truth for XML, versions, drafts, and preview paths; treat draw.io as vendored static editor assets loaded through `/drawio/`.

**Tech Stack:** Next.js App Router, React, TypeScript, pnpm, Vitest, Playwright, Supabase Auth, SQLite, draw.io vendored static resources, Docker.

---

## Preconditions

- Current project is documentation-only and is not a git repository.
- Execution should initialize git before the first implementation commit if commits are desired.
- Use Node `v24.14.0` and pnpm `10.32.1` or newer compatible versions.
- Do not commit real `.env` files, SQLite databases, draw.io user data, imports, exports, or generated runtime previews.
- Keep docs in sync when changing draw.io integration, data model, auth, deployment, or public routes.

## File Structure

Create or modify these areas:

- `package.json`, `pnpm-lock.yaml`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `vitest.config.ts`, `playwright.config.ts`: project tooling.
- `src/app/`: App Router pages, layouts, API routes, and route groups.
- `src/components/`: reusable UI components for the Quiet Workshop interface.
- `src/lib/auth/`: Supabase server/client helpers and authenticated user lookup.
- `src/lib/db/`: SQLite connection, schema initialization, and migrations.
- `src/lib/diagrams/`: diagram CRUD, versions, drafts, import validation, export helpers.
- `src/lib/drawio/`: iframe message protocol, origin checks, editor URL construction, export message types.
- `src/lib/ui/`: shared formatting helpers and UI constants.
- `public/drawio/`: vendored draw.io static editor resources.
- `tests/`: unit and integration tests.
- `e2e/`: Playwright smoke tests.
- `env/.env.example`, `.env.example`: environment variable templates.
- `compose/prod/`, `Dockerfile`, `.dockerignore`: production deployment skeleton.

## Task 0: Initialize Git And Project Hygiene

**Files:**
- Create: `.gitignore`
- Create: `.editorconfig`
- Create: `.prettierrc.json`
- Modify: git repository metadata

- [ ] **Step 1: Initialize git if needed**

Run:

```bash
git rev-parse --is-inside-work-tree
```

Expected if not initialized:

```text
fatal: not a git repository (or any of the parent directories): .git
```

Then run:

```bash
git init
```

Expected:

```text
Initialized empty Git repository
```

- [ ] **Step 2: Create ignore rules**

Create `.gitignore`:

```gitignore
node_modules/
.next/
out/
coverage/
test-results/
playwright-report/
.env
.env.*
!.env.example
!env/*.env.example
*.db
*.db-shm
*.db-wal
data/
imports/
exports/
previews/
public/drawio/
```

- [ ] **Step 3: Create editor config**

Create `.editorconfig`:

```ini
root = true

[*]
charset = utf-8
end_of_line = lf
insert_final_newline = true
indent_style = space
indent_size = 2
trim_trailing_whitespace = true

[*.md]
trim_trailing_whitespace = false
```

- [ ] **Step 4: Create Prettier config**

Create `.prettierrc.json`:

```json
{
  "semi": true,
  "singleQuote": false,
  "trailingComma": "all",
  "printWidth": 100
}
```

- [ ] **Step 5: Verify hygiene files**

Run:

```bash
ls -la .gitignore .editorconfig .prettierrc.json
```

Expected:

```text
.editorconfig
.gitignore
.prettierrc.json
```

- [ ] **Step 6: Commit**

Run:

```bash
git add .gitignore .editorconfig .prettierrc.json
git commit -m "chore: initialize project hygiene"
```

Expected:

```text
[main ...] chore: initialize project hygiene
```

## Task 1: Scaffold Next.js App And Quality Gates

**Files:**
- Create: `package.json`
- Create: `next.config.ts`
- Create: `tsconfig.json`
- Create: `eslint.config.mjs`
- Create: `vitest.config.ts`
- Create: `playwright.config.ts`
- Create: `src/app/layout.tsx`
- Create: `src/app/page.tsx`
- Create: `src/app/globals.css`
- Create: `tests/smoke.test.ts`

- [ ] **Step 1: Scaffold Next.js**

Run:

```bash
pnpm create next-app@latest . --ts --app --eslint --src-dir --no-tailwind --import-alias "@/*" --use-pnpm
```

Expected:

```text
Success! Created diagram-service
```

If the command asks about overwriting existing docs, stop and preserve existing `README.md`, `AGENTS.md`, and `docs/`.

- [ ] **Step 2: Add test dependencies**

Run:

```bash
pnpm add -D vitest @testing-library/react @testing-library/jest-dom jsdom playwright @playwright/test
```

Expected:

```text
dependencies:
devDependencies:
```

- [ ] **Step 3: Add package scripts**

Modify `package.json` scripts to include:

```json
{
  "scripts": {
    "dev": "next dev --port 3020",
    "build": "next build",
    "start": "next start --port 3020",
    "lint": "next lint",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "e2e": "playwright test"
  }
}
```

- [ ] **Step 4: Configure Vitest**

Create `vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"],
  },
});
```

- [ ] **Step 5: Configure Playwright**

Create `playwright.config.ts`:

```ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  use: {
    baseURL: "http://127.0.0.1:3020",
    trace: "on-first-retry",
  },
  webServer: {
    command: "pnpm dev",
    url: "http://127.0.0.1:3020",
    reuseExistingServer: true,
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
```

- [ ] **Step 6: Create smoke test**

Create `tests/smoke.test.ts`:

```ts
import { describe, expect, it } from "vitest";

describe("test harness", () => {
  it("runs unit tests", () => {
    expect(1 + 1).toBe(2);
  });
});
```

- [ ] **Step 7: Verify scaffold**

Run:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Expected:

```text
No lint warnings or errors
Found 0 errors.
Test Files  1 passed
✓ Compiled successfully
```

- [ ] **Step 8: Commit**

Run:

```bash
git add package.json pnpm-lock.yaml next.config.ts tsconfig.json eslint.config.mjs vitest.config.ts playwright.config.ts src tests
git commit -m "chore: scaffold next app"
```

Expected:

```text
[main ...] chore: scaffold next app
```

## Task 2: Add Quiet Workshop Design System

**Files:**
- Modify: `src/app/globals.css`
- Create: `src/components/ui/button.tsx`
- Create: `src/components/ui/icon-button.tsx`
- Create: `src/components/ui/menu.tsx`
- Create: `src/components/ui/dialog.tsx`
- Create: `src/components/ui/drawer.tsx`
- Create: `src/components/ui/tabs.tsx`
- Create: `tests/ui-components.test.tsx`

- [ ] **Step 1: Write component behavior tests**

Create `tests/ui-components.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";

describe("ui primitives", () => {
  it("renders primary button with accessible name", () => {
    render(<Button variant="primary">保存版本</Button>);
    expect(screen.getByRole("button", { name: "保存版本" })).toBeInTheDocument();
  });

  it("renders icon button with aria label", () => {
    render(<IconButton ariaLabel="更多操作">...</IconButton>);
    expect(screen.getByRole("button", { name: "更多操作" })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run:

```bash
pnpm test tests/ui-components.test.tsx
```

Expected:

```text
FAIL  tests/ui-components.test.tsx
Cannot find module '@/components/ui/button'
```

- [ ] **Step 3: Add global design tokens**

Replace `src/app/globals.css` with:

```css
:root {
  --color-page: oklch(0.965 0.006 230);
  --color-surface: oklch(0.992 0.004 230);
  --color-surface-muted: oklch(0.952 0.007 230);
  --color-border: oklch(0.875 0.012 230);
  --color-text: oklch(0.235 0.015 235);
  --color-text-muted: oklch(0.5 0.018 235);
  --color-accent: oklch(0.58 0.12 215);
  --color-accent-soft: oklch(0.94 0.035 215);
  --color-success: oklch(0.6 0.11 165);
  --color-warning: oklch(0.72 0.12 75);
  --color-danger: oklch(0.58 0.13 25);
  --color-danger-soft: oklch(0.95 0.035 25);
  --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  --radius-card: 8px;
  --radius-control: 7px;
  --shadow-popover: 0 18px 48px oklch(0.235 0.015 235 / 0.12);
}

* {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  min-height: 100%;
  background: var(--color-page);
  color: var(--color-text);
  font-family: var(--font-sans);
}

button,
input,
textarea,
select {
  font: inherit;
}

a {
  color: inherit;
  text-decoration: none;
}

.paper-grid {
  background-color: var(--color-surface-muted);
  background-image:
    linear-gradient(var(--color-border) 1px, transparent 1px),
    linear-gradient(90deg, var(--color-border) 1px, transparent 1px),
    linear-gradient(oklch(0.82 0.014 230) 1px, transparent 1px),
    linear-gradient(90deg, oklch(0.82 0.014 230) 1px, transparent 1px);
  background-size:
    16px 16px,
    16px 16px,
    64px 64px,
    64px 64px;
}
```

- [ ] **Step 4: Add Button component**

Create `src/components/ui/button.tsx`:

```tsx
import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  children: ReactNode;
};

const variantClass: Record<ButtonVariant, string> = {
  primary: "ui-button--primary",
  secondary: "ui-button--secondary",
  ghost: "ui-button--ghost",
  danger: "ui-button--danger",
};

export function Button({ variant = "secondary", className = "", children, ...props }: ButtonProps) {
  return (
    <button className={`ui-button ${variantClass[variant]} ${className}`.trim()} {...props}>
      {children}
    </button>
  );
}
```

- [ ] **Step 5: Add IconButton component**

Create `src/components/ui/icon-button.tsx`:

```tsx
import type { ButtonHTMLAttributes, ReactNode } from "react";

type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> & {
  ariaLabel: string;
  children: ReactNode;
};

export function IconButton({ ariaLabel, className = "", children, ...props }: IconButtonProps) {
  return (
    <button className={`ui-icon-button ${className}`.trim()} aria-label={ariaLabel} {...props}>
      {children}
    </button>
  );
}
```

- [ ] **Step 6: Add CSS for buttons**

Append to `src/app/globals.css`:

```css
.ui-button,
.ui-icon-button {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-control);
  background: var(--color-surface);
  color: var(--color-text);
  cursor: pointer;
  transition:
    border-color 160ms ease-out,
    background-color 160ms ease-out,
    color 160ms ease-out;
}

.ui-button {
  min-height: 36px;
  padding: 0 14px;
  font-size: 14px;
  font-weight: 500;
}

.ui-icon-button {
  width: 32px;
  height: 32px;
  display: inline-grid;
  place-items: center;
}

.ui-button:disabled,
.ui-icon-button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.ui-button:focus-visible,
.ui-icon-button:focus-visible {
  outline: 2px solid var(--color-accent-soft);
  outline-offset: 2px;
}

.ui-button--primary {
  border-color: var(--color-accent);
  background: var(--color-accent);
  color: var(--color-surface);
}

.ui-button--secondary:hover,
.ui-button--ghost:hover,
.ui-icon-button:hover {
  border-color: oklch(0.75 0.05 215);
  background: var(--color-accent-soft);
}

.ui-button--ghost {
  border-color: transparent;
  background: transparent;
}

.ui-button--danger {
  border-color: var(--color-danger);
  background: var(--color-danger);
  color: var(--color-surface);
}
```

- [ ] **Step 7: Add Drawer primitive**

Create `src/components/ui/drawer.tsx`:

```tsx
import type { ReactNode } from "react";

export type OpenStateProps = {
  open: boolean;
  onClose: () => void;
};

export function Drawer(props: OpenStateProps & { title: string; children: ReactNode }) {
  if (!props.open) return null;
  return (
    <aside className="ui-drawer" aria-label={props.title}>
      <div className="ui-drawer__header">
        <h2>{props.title}</h2>
        <button className="ui-icon-button" onClick={props.onClose} aria-label="关闭">
          ×
        </button>
      </div>
      <div className="ui-drawer__body">{props.children}</div>
    </aside>
  );
}
```

- [ ] **Step 8: Add Dialog primitive**

Create `src/components/ui/dialog.tsx`:

```tsx
import type { ReactNode } from "react";
import type { OpenStateProps } from "@/components/ui/drawer";

type DialogProps = OpenStateProps & {
  title: string;
  description?: string;
  children: ReactNode;
};

export function Dialog({ open, onClose, title, description, children }: DialogProps) {
  if (!open) return null;
  return (
    <div className="ui-dialog-backdrop" role="presentation">
      <section className="ui-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <header className="ui-dialog__header">
          <div>
            <h2 id="dialog-title">{title}</h2>
            {description ? <p>{description}</p> : null}
          </div>
          <button className="ui-icon-button" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </header>
        <div className="ui-dialog__body">{children}</div>
      </section>
    </div>
  );
}
```

- [ ] **Step 9: Add Menu primitive**

Create `src/components/ui/menu.tsx`:

```tsx
import type { ReactNode } from "react";

export type MenuItem = {
  label: string;
  danger?: boolean;
  onSelect: () => void;
};

type MenuProps = {
  label: string;
  items: MenuItem[];
  children: ReactNode;
};

export function Menu({ label, items, children }: MenuProps) {
  return (
    <details className="ui-menu">
      <summary aria-label={label}>{children}</summary>
      <div className="ui-menu__content" role="menu">
        {items.map((item) => (
          <button
            key={item.label}
            className={item.danger ? "ui-menu__item ui-menu__item--danger" : "ui-menu__item"}
            role="menuitem"
            onClick={item.onSelect}
            type="button"
          >
            {item.label}
          </button>
        ))}
      </div>
    </details>
  );
}
```

- [ ] **Step 10: Add Tabs primitive**

Create `src/components/ui/tabs.tsx`:

```tsx
import type { ReactNode } from "react";

export type TabItem<TValue extends string> = {
  value: TValue;
  label: string;
  content: ReactNode;
};

type TabsProps<TValue extends string> = {
  value: TValue;
  onChange: (value: TValue) => void;
  items: TabItem<TValue>[];
};

export function Tabs<TValue extends string>({ value, onChange, items }: TabsProps<TValue>) {
  const active = items.find((item) => item.value === value) ?? items[0];
  return (
    <div className="ui-tabs">
      <div className="ui-tabs__list" role="tablist">
        {items.map((item) => (
          <button
            key={item.value}
            className={item.value === value ? "ui-tabs__tab ui-tabs__tab--active" : "ui-tabs__tab"}
            role="tab"
            aria-selected={item.value === value}
            type="button"
            onClick={() => onChange(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="ui-tabs__panel" role="tabpanel">
        {active?.content}
      </div>
    </div>
  );
}
```

- [ ] **Step 11: Add overlay CSS**

Append to `src/app/globals.css`:

```css
.ui-drawer {
  position: fixed;
  inset: 0 0 0 auto;
  z-index: 40;
  width: min(420px, 100vw);
  border-left: 1px solid var(--color-border);
  background: var(--color-surface);
  box-shadow: var(--shadow-popover);
}

.ui-drawer__header,
.ui-dialog__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px;
  border-bottom: 1px solid var(--color-border);
}

.ui-drawer__header h2,
.ui-dialog__header h2 {
  margin: 0;
  font-size: 16px;
  line-height: 24px;
}

.ui-drawer__body,
.ui-dialog__body {
  padding: 16px;
}

.ui-dialog-backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  background: oklch(0.235 0.015 235 / 0.24);
}

.ui-dialog {
  width: min(420px, calc(100vw - 32px));
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  background: var(--color-surface);
  box-shadow: var(--shadow-popover);
}

.ui-menu {
  position: relative;
}

.ui-menu > summary {
  list-style: none;
}

.ui-menu > summary::-webkit-details-marker {
  display: none;
}

.ui-menu__content {
  position: absolute;
  right: 0;
  z-index: 30;
  min-width: 180px;
  padding: 6px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  background: var(--color-surface);
  box-shadow: var(--shadow-popover);
}

.ui-menu__item {
  width: 100%;
  border: 0;
  border-radius: 6px;
  background: transparent;
  padding: 8px 10px;
  color: var(--color-text);
  text-align: left;
}

.ui-menu__item:hover {
  background: var(--color-surface-muted);
}

.ui-menu__item--danger {
  color: var(--color-danger);
}

.ui-tabs__list {
  display: flex;
  gap: 4px;
  border-bottom: 1px solid var(--color-border);
  padding: 0 16px;
}

.ui-tabs__tab {
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  padding: 10px 8px;
  color: var(--color-text-muted);
}

.ui-tabs__tab--active {
  border-bottom-color: var(--color-accent);
  color: var(--color-text);
}
```

- [ ] **Step 12: Run tests**

Run:

```bash
pnpm test tests/ui-components.test.tsx
pnpm typecheck
```

Expected:

```text
Test Files  1 passed
Found 0 errors.
```

- [ ] **Step 13: Commit**

Run:

```bash
git add src/components src/app/globals.css tests/ui-components.test.tsx
git commit -m "feat: add quiet workshop ui primitives"
```

Expected:

```text
[main ...] feat: add quiet workshop ui primitives
```

## Task 3: Add Environment And Auth Boundary

**Files:**
- Create: `.env.example`
- Create: `env/local.env.example`
- Create: `src/lib/env.ts`
- Create: `src/lib/auth/session.ts`
- Create: `src/lib/auth/supabase-server.ts`
- Create: `src/app/login/page.tsx`
- Modify: `src/app/layout.tsx`
- Test: `tests/env.test.ts`

- [ ] **Step 1: Write environment tests**

Create `tests/env.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { readServerEnv } from "@/lib/env";

describe("readServerEnv", () => {
  it("reads required environment variables", () => {
    const env = readServerEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon",
      DIAGRAM_DATA_DIR: "/tmp/diagram-service",
    });

    expect(env.supabaseUrl).toBe("https://example.supabase.co");
    expect(env.supabaseAnonKey).toBe("anon");
    expect(env.dataDir).toBe("/tmp/diagram-service");
  });

  it("throws for missing required values", () => {
    expect(() => readServerEnv({})).toThrow("Missing environment variable");
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run:

```bash
pnpm test tests/env.test.ts
```

Expected:

```text
FAIL  tests/env.test.ts
Cannot find module '@/lib/env'
```

- [ ] **Step 3: Add env templates**

Create `.env.example`:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=replace-me
DIAGRAM_DATA_DIR=/app/data
```

Create `env/local.env.example`:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=replace-me
DIAGRAM_DATA_DIR=/Users/hao/Desktop/lihao-data/diagram-service
```

- [ ] **Step 4: Implement env reader**

Create `src/lib/env.ts`:

```ts
type RawEnv = Record<string, string | undefined>;

export type ServerEnv = {
  supabaseUrl: string;
  supabaseAnonKey: string;
  dataDir: string;
};

function requireEnv(raw: RawEnv, key: string): string {
  const value = raw[key];
  if (!value) {
    throw new Error(`Missing environment variable: ${key}`);
  }
  return value;
}

export function readServerEnv(raw: RawEnv = process.env): ServerEnv {
  return {
    supabaseUrl: requireEnv(raw, "NEXT_PUBLIC_SUPABASE_URL"),
    supabaseAnonKey: requireEnv(raw, "NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    dataDir: requireEnv(raw, "DIAGRAM_DATA_DIR"),
  };
}
```

- [ ] **Step 5: Add Supabase packages**

Run:

```bash
pnpm add @supabase/supabase-js @supabase/ssr
```

Expected:

```text
dependencies:
  @supabase/ssr
  @supabase/supabase-js
```

- [ ] **Step 6: Add auth helpers**

Create `src/lib/auth/supabase-server.ts`:

```ts
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { readServerEnv } from "@/lib/env";

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  const env = readServerEnv();

  return createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookieStore.set(name, value, options);
        });
      },
    },
  });
}
```

Create `src/lib/auth/session.ts`:

```ts
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/auth/supabase-server";

export type AuthenticatedUser = {
  id: string;
  email: string | null;
};

export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return null;
  }
  return {
    id: data.user.id,
    email: data.user.email ?? null,
  };
}

export async function requireAuthenticatedUser(): Promise<AuthenticatedUser> {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}
```

- [ ] **Step 7: Add login placeholder page**

Create `src/app/login/page.tsx`:

```tsx
export default function LoginPage() {
  return (
    <main className="auth-page">
      <section className="auth-panel">
        <p className="eyebrow">diagram-service</p>
        <h1>登录后管理你的图表</h1>
        <p>当前 MVP 使用 Supabase Auth。下一步接入邮箱登录或现有登录入口。</p>
      </section>
    </main>
  );
}
```

- [ ] **Step 8: Run verification**

Run:

```bash
pnpm test tests/env.test.ts
pnpm typecheck
```

Expected:

```text
Test Files  1 passed
Found 0 errors.
```

- [ ] **Step 9: Commit**

Run:

```bash
git add .env.example env src/lib/env.ts src/lib/auth src/app/login tests/env.test.ts package.json pnpm-lock.yaml
git commit -m "feat: add env and auth boundary"
```

Expected:

```text
[main ...] feat: add env and auth boundary
```

## Task 4: Add SQLite Schema And Diagram Repository

**Files:**
- Create: `src/lib/db/schema.sql`
- Create: `src/lib/db/connection.ts`
- Create: `src/lib/db/migrate.ts`
- Create: `src/lib/diagrams/types.ts`
- Create: `src/lib/diagrams/repository.ts`
- Test: `tests/diagram-repository.test.ts`

- [ ] **Step 1: Install SQLite dependency**

Run:

```bash
pnpm add better-sqlite3
pnpm add -D @types/better-sqlite3
```

Expected:

```text
dependencies:
  better-sqlite3
devDependencies:
  @types/better-sqlite3
```

- [ ] **Step 2: Write repository tests**

Create `tests/diagram-repository.test.ts`:

```ts
import Database from "better-sqlite3";
import { describe, expect, it } from "vitest";
import { runMigrations } from "@/lib/db/migrate";
import { createDiagramRepository } from "@/lib/diagrams/repository";

describe("diagram repository", () => {
  it("creates a diagram with an initial manual version", () => {
    const db = new Database(":memory:");
    runMigrations(db);
    const repo = createDiagramRepository(db);

    const diagram = repo.createBlankDiagram({
      userId: "user-1",
      title: "未命名图表 2026-05-25 21:30",
      xml: "<mxfile></mxfile>",
    });

    const diagrams = repo.listDiagrams({ userId: "user-1", query: "" });
    expect(diagrams).toHaveLength(1);
    expect(diagrams[0]?.id).toBe(diagram.id);
    expect(diagrams[0]?.currentVersionNumber).toBe(1);
  });

  it("stores one autosave draft per diagram", () => {
    const db = new Database(":memory:");
    runMigrations(db);
    const repo = createDiagramRepository(db);
    const diagram = repo.createBlankDiagram({
      userId: "user-1",
      title: "Draft",
      xml: "<mxfile></mxfile>",
    });

    repo.saveDraft({ userId: "user-1", diagramId: diagram.id, xml: "<mxfile>one</mxfile>", clientSessionId: "a" });
    repo.saveDraft({ userId: "user-1", diagramId: diagram.id, xml: "<mxfile>two</mxfile>", clientSessionId: "a" });

    const draft = repo.getDraft({ userId: "user-1", diagramId: diagram.id });
    expect(draft?.xml).toBe("<mxfile>two</mxfile>");
  });
});
```

- [ ] **Step 3: Run tests to verify failure**

Run:

```bash
pnpm test tests/diagram-repository.test.ts
```

Expected:

```text
FAIL  tests/diagram-repository.test.ts
Cannot find module '@/lib/db/migrate'
```

- [ ] **Step 4: Create schema**

Create `src/lib/db/schema.sql`:

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS diagrams (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  current_version_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  FOREIGN KEY (current_version_id) REFERENCES diagram_versions(id)
);

CREATE INDEX IF NOT EXISTS idx_diagrams_user_updated
  ON diagrams(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS diagram_versions (
  id TEXT PRIMARY KEY,
  diagram_id TEXT NOT NULL,
  version_number INTEGER NOT NULL,
  xml TEXT NOT NULL,
  svg_preview_path TEXT,
  png_preview_path TEXT,
  save_reason TEXT NOT NULL CHECK(save_reason IN ('manual', 'restore', 'import', 'initial')),
  created_at TEXT NOT NULL,
  FOREIGN KEY (diagram_id) REFERENCES diagrams(id) ON DELETE CASCADE,
  UNIQUE(diagram_id, version_number)
);

CREATE TABLE IF NOT EXISTS diagram_autosaves (
  id TEXT PRIMARY KEY,
  diagram_id TEXT NOT NULL UNIQUE,
  xml TEXT NOT NULL,
  client_session_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (diagram_id) REFERENCES diagrams(id) ON DELETE CASCADE
);
```

- [ ] **Step 5: Add migration helper**

Create `src/lib/db/migrate.ts`:

```ts
import type Database from "better-sqlite3";
import schemaSql from "./schema.sql";

export function runMigrations(db: Database.Database) {
  db.pragma("foreign_keys = ON");
  db.exec(schemaSql);
}
```

If TypeScript cannot import `.sql`, add `src/types/sql.d.ts`:

```ts
declare module "*.sql" {
  const content: string;
  export default content;
}
```

- [ ] **Step 6: Add connection helper**

Create `src/lib/db/connection.ts`:

```ts
import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { readServerEnv } from "@/lib/env";
import { runMigrations } from "@/lib/db/migrate";

let cached: Database.Database | null = null;

export function getDatabase() {
  if (cached) return cached;
  const env = readServerEnv();
  const sqliteDir = join(env.dataDir, "sqlite");
  mkdirSync(sqliteDir, { recursive: true });
  cached = new Database(join(sqliteDir, "diagram-service.db"));
  runMigrations(cached);
  return cached;
}
```

- [ ] **Step 7: Add diagram types and repository**

Create `src/lib/diagrams/types.ts`:

```ts
export type SaveReason = "manual" | "restore" | "import" | "initial";

export type DiagramSummary = {
  id: string;
  title: string;
  updatedAt: string;
  currentVersionId: string | null;
  currentVersionNumber: number | null;
  svgPreviewPath: string | null;
};

export type DiagramDraft = {
  id: string;
  diagramId: string;
  xml: string;
  clientSessionId: string;
  createdAt: string;
};
```

Create `src/lib/diagrams/repository.ts` with this public API and concrete SQLite implementation:

```ts
import type Database from "better-sqlite3";
import { randomUUID } from "node:crypto";
import type { DiagramDraft, DiagramSummary, SaveReason } from "@/lib/diagrams/types";

type CreateDiagramInput = { userId: string; title: string; xml: string };
type DiagramInput = { userId: string; diagramId: string };
type DraftInput = DiagramInput & { xml: string; clientSessionId: string };
type VersionInput = DiagramInput & { xml: string; saveReason: SaveReason };

function nowIso() {
  return new Date().toISOString();
}

export function createDiagramRepository(db: Database.Database) {
  return {
    listDiagrams(input: { userId: string; query: string }): DiagramSummary[] {
      return db
        .prepare(
          `
          SELECT
            d.id,
            d.title,
            d.updated_at AS updatedAt,
            d.current_version_id AS currentVersionId,
            v.version_number AS currentVersionNumber,
            v.svg_preview_path AS svgPreviewPath
          FROM diagrams d
          LEFT JOIN diagram_versions v ON v.id = d.current_version_id
          WHERE d.user_id = @userId
            AND d.deleted_at IS NULL
            AND d.title LIKE @query
          ORDER BY d.updated_at DESC
        `,
        )
        .all({ userId: input.userId, query: `%${input.query}%` }) as DiagramSummary[];
    },

    createBlankDiagram(input: CreateDiagramInput) {
      const create = db.transaction(() => {
        const diagramId = randomUUID();
        const versionId = randomUUID();
        const createdAt = nowIso();

        db.prepare(
          `
          INSERT INTO diagrams (id, user_id, title, current_version_id, created_at, updated_at)
          VALUES (@diagramId, @userId, @title, @versionId, @createdAt, @createdAt)
        `,
        ).run({ diagramId, userId: input.userId, title: input.title, versionId, createdAt });

        db.prepare(
          `
          INSERT INTO diagram_versions (id, diagram_id, version_number, xml, save_reason, created_at)
          VALUES (@versionId, @diagramId, 1, @xml, 'initial', @createdAt)
        `,
        ).run({ versionId, diagramId, xml: input.xml, createdAt });

        return { id: diagramId, title: input.title, currentVersionId: versionId };
      });

      return create();
    },

    getDraft(input: DiagramInput): DiagramDraft | null {
      return (
        (db
          .prepare(
            `
            SELECT a.id, a.diagram_id AS diagramId, a.xml, a.client_session_id AS clientSessionId, a.created_at AS createdAt
            FROM diagram_autosaves a
            JOIN diagrams d ON d.id = a.diagram_id
            WHERE d.id = @diagramId AND d.user_id = @userId AND d.deleted_at IS NULL
          `,
          )
          .get(input) as DiagramDraft | undefined) ?? null
      );
    },

    saveDraft(input: DraftInput): DiagramDraft {
      const id = randomUUID();
      const createdAt = nowIso();
      db.prepare(
        `
        INSERT INTO diagram_autosaves (id, diagram_id, xml, client_session_id, created_at)
        VALUES (@id, @diagramId, @xml, @clientSessionId, @createdAt)
        ON CONFLICT(diagram_id) DO UPDATE SET
          id = excluded.id,
          xml = excluded.xml,
          client_session_id = excluded.client_session_id,
          created_at = excluded.created_at
      `,
      ).run({ id, diagramId: input.diagramId, xml: input.xml, clientSessionId: input.clientSessionId, createdAt });

      const draft = this.getDraft({ userId: input.userId, diagramId: input.diagramId });
      if (!draft) throw new Error("Draft was not saved");
      return draft;
    },

    createVersion(input: VersionInput) {
      const create = db.transaction(() => {
        const versionId = randomUUID();
        const createdAt = nowIso();
        const row = db
          .prepare(
            `
            SELECT COALESCE(MAX(version_number), 0) + 1 AS nextVersion
            FROM diagram_versions
            WHERE diagram_id = @diagramId
          `,
          )
          .get({ diagramId: input.diagramId }) as { nextVersion: number };

        db.prepare(
          `
          INSERT INTO diagram_versions (id, diagram_id, version_number, xml, save_reason, created_at)
          VALUES (@versionId, @diagramId, @versionNumber, @xml, @saveReason, @createdAt)
        `,
        ).run({
          versionId,
          diagramId: input.diagramId,
          versionNumber: row.nextVersion,
          xml: input.xml,
          saveReason: input.saveReason,
          createdAt,
        });

        db.prepare(
          `
          UPDATE diagrams
          SET current_version_id = @versionId, updated_at = @createdAt
          WHERE id = @diagramId AND user_id = @userId AND deleted_at IS NULL
        `,
        ).run({ versionId, createdAt, diagramId: input.diagramId, userId: input.userId });

        return { id: versionId, versionNumber: row.nextVersion };
      });

      return create();
    },

    listVersions(input: DiagramInput) {
      return db
        .prepare(
          `
          SELECT v.id, v.version_number AS versionNumber, v.save_reason AS saveReason, v.created_at AS createdAt
          FROM diagram_versions v
          JOIN diagrams d ON d.id = v.diagram_id
          WHERE d.id = @diagramId AND d.user_id = @userId AND d.deleted_at IS NULL
          ORDER BY v.version_number DESC
        `,
        )
        .all(input);
    },

    restoreVersion(input: DiagramInput & { versionId: string }) {
      const version = db
        .prepare(
          `
          SELECT v.xml
          FROM diagram_versions v
          JOIN diagrams d ON d.id = v.diagram_id
          WHERE v.id = @versionId AND d.id = @diagramId AND d.user_id = @userId AND d.deleted_at IS NULL
        `,
        )
        .get(input) as { xml: string } | undefined;
      if (!version) throw new Error("Version not found");
      return this.createVersion({ userId: input.userId, diagramId: input.diagramId, xml: version.xml, saveReason: "restore" });
    },

    deleteDiagram(input: DiagramInput): void {
      db.prepare(
        `
        UPDATE diagrams
        SET deleted_at = @deletedAt
        WHERE id = @diagramId AND user_id = @userId AND deleted_at IS NULL
      `,
      ).run({ ...input, deletedAt: nowIso() });
    },
  };
}
```

- [ ] **Step 8: Run repository tests**

Run:

```bash
pnpm test tests/diagram-repository.test.ts
pnpm typecheck
```

Expected:

```text
Test Files  1 passed
Found 0 errors.
```

- [ ] **Step 9: Commit**

Run:

```bash
git add src/lib/db src/lib/diagrams tests/diagram-repository.test.ts package.json pnpm-lock.yaml
git commit -m "feat: add sqlite diagram repository"
```

Expected:

```text
[main ...] feat: add sqlite diagram repository
```

## Task 5: Build Diagram Library UI

**Files:**
- Modify: `src/app/page.tsx`
- Create: `src/app/(app)/diagrams/page.tsx`
- Create: `src/components/app/app-shell.tsx`
- Create: `src/components/diagrams/diagram-library.tsx`
- Create: `src/components/diagrams/diagram-card.tsx`
- Create: `src/components/diagrams/empty-state.tsx`
- Create: `src/components/diagrams/new-diagram-menu.tsx`
- Test: `tests/diagram-library.test.tsx`

- [ ] **Step 1: Write UI tests**

Create `tests/diagram-library.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DiagramLibrary } from "@/components/diagrams/diagram-library";

const diagrams = [
  {
    id: "d1",
    title: "系统架构图",
    updatedAt: "2026-05-25T13:30:00.000Z",
    currentVersionId: "v1",
    currentVersionNumber: 1,
    svgPreviewPath: null,
  },
];

describe("DiagramLibrary", () => {
  it("renders library title, search, new action, and cards", () => {
    render(<DiagramLibrary diagrams={diagrams} userEmail="hao@example.com" />);
    expect(screen.getByRole("heading", { name: "图表库" })).toBeInTheDocument();
    expect(screen.getByPlaceholderText("搜索图表标题")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /新建/ })).toBeInTheDocument();
    expect(screen.getByText("系统架构图")).toBeInTheDocument();
  });

  it("renders empty state", () => {
    render(<DiagramLibrary diagrams={[]} userEmail="hao@example.com" />);
    expect(screen.getByText("还没有图表")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "新建空白图表" })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run:

```bash
pnpm test tests/diagram-library.test.tsx
```

Expected:

```text
FAIL  tests/diagram-library.test.tsx
Cannot find module '@/components/diagrams/diagram-library'
```

- [ ] **Step 3: Implement AppShell**

Create `src/components/app/app-shell.tsx`:

```tsx
import type { ReactNode } from "react";

type AppShellProps = {
  userEmail: string | null;
  children: ReactNode;
};

export function AppShell({ userEmail, children }: AppShellProps) {
  const initial = userEmail?.slice(0, 1).toUpperCase() ?? "U";
  return (
    <div className="app-shell">
      <header className="global-topbar">
        <a className="brand" href="/diagrams">diagram-service</a>
        <button className="user-menu-button" aria-label="用户菜单">{initial}</button>
      </header>
      {children}
    </div>
  );
}
```

- [ ] **Step 4: Implement library components**

Create `DiagramLibrary`, `DiagramCard`, `EmptyState`, and `NewDiagramMenu` matching the UI spec:

```tsx
export function DiagramLibrary({ diagrams, userEmail }: DiagramLibraryProps) {
  return (
    <AppShell userEmail={userEmail}>
      <main className="library-page">
        <section className="library-heading">
          <div>
            <h1>图表库</h1>
            <p>管理、导入和打开你的 draw.io 图表</p>
          </div>
          <div className="library-actions">
            <input aria-label="搜索图表标题" placeholder="搜索图表标题" />
            <NewDiagramMenu />
          </div>
        </section>
        {diagrams.length === 0 ? <EmptyState /> : <section className="diagram-grid">{diagrams.map((diagram) => <DiagramCard key={diagram.id} diagram={diagram} />)}</section>}
      </main>
    </AppShell>
  );
}
```

- [ ] **Step 5: Wire server page**

Create `src/app/(app)/diagrams/page.tsx`:

```tsx
import { getDatabase } from "@/lib/db/connection";
import { createDiagramRepository } from "@/lib/diagrams/repository";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { DiagramLibrary } from "@/components/diagrams/diagram-library";

export default async function DiagramsPage() {
  const user = await requireAuthenticatedUser();
  const repo = createDiagramRepository(getDatabase());
  const diagrams = repo.listDiagrams({ userId: user.id, query: "" });
  return <DiagramLibrary diagrams={diagrams} userEmail={user.email} />;
}
```

Modify `src/app/page.tsx`:

```tsx
import { redirect } from "next/navigation";

export default function HomePage() {
  redirect("/diagrams");
}
```

- [ ] **Step 6: Add library CSS**

Append CSS for `.app-shell`, `.global-topbar`, `.library-page`, `.library-heading`, `.library-actions`, `.diagram-grid`, `.diagram-card`, `.empty-state`, and responsive breakpoints to `src/app/globals.css` using the UI spec tokens.

- [ ] **Step 7: Run tests**

Run:

```bash
pnpm test tests/diagram-library.test.tsx
pnpm typecheck
```

Expected:

```text
Test Files  1 passed
Found 0 errors.
```

- [ ] **Step 8: Commit**

Run:

```bash
git add src/app src/components tests/diagram-library.test.tsx
git commit -m "feat: build diagram library ui"
```

Expected:

```text
[main ...] feat: build diagram library ui
```

## Task 6: Add Diagram API Routes

**Files:**
- Create: `src/app/api/diagrams/route.ts`
- Create: `src/app/api/diagrams/[diagramId]/route.ts`
- Create: `src/app/api/diagrams/[diagramId]/draft/route.ts`
- Create: `src/app/api/diagrams/[diagramId]/versions/route.ts`
- Create: `src/app/api/diagrams/[diagramId]/versions/[versionId]/restore/route.ts`
- Test: `tests/diagram-api.test.ts`

- [ ] **Step 1: Write route handler tests for domain behavior**

Create `tests/diagram-api.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { isValidDiagramTitle } from "@/lib/diagrams/validation";

describe("diagram validation", () => {
  it("accepts a non-empty title", () => {
    expect(isValidDiagramTitle("系统架构图")).toBe(true);
  });

  it("rejects empty titles", () => {
    expect(isValidDiagramTitle("   ")).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run:

```bash
pnpm test tests/diagram-api.test.ts
```

Expected:

```text
FAIL  tests/diagram-api.test.ts
Cannot find module '@/lib/diagrams/validation'
```

- [ ] **Step 3: Add validation helper**

Create `src/lib/diagrams/validation.ts`:

```ts
export function isValidDiagramTitle(title: string) {
  return title.trim().length > 0 && title.trim().length <= 120;
}

export function isLikelyDrawioXml(xml: string) {
  const trimmed = xml.trim();
  return trimmed.startsWith("<mxfile") || trimmed.includes("<mxGraphModel");
}
```

- [ ] **Step 4: Add `POST /api/diagrams`**

Create `src/app/api/diagrams/route.ts`:

```ts
import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { getDatabase } from "@/lib/db/connection";
import { createDiagramRepository } from "@/lib/diagrams/repository";
import { isValidDiagramTitle } from "@/lib/diagrams/validation";

const EMPTY_XML = "<mxfile><diagram name=\"Page-1\"><mxGraphModel><root><mxCell id=\"0\"/><mxCell id=\"1\" parent=\"0\"/></root></mxGraphModel></diagram></mxfile>";

export async function POST(request: Request) {
  const user = await requireAuthenticatedUser();
  const body = await request.json();
  const title = typeof body.title === "string" && isValidDiagramTitle(body.title)
    ? body.title.trim()
    : `未命名图表 ${new Date().toISOString().slice(0, 16).replace("T", " ")}`;
  const xml = typeof body.xml === "string" ? body.xml : EMPTY_XML;
  const repo = createDiagramRepository(getDatabase());
  const diagram = repo.createBlankDiagram({ userId: user.id, title, xml });
  return NextResponse.json(diagram, { status: 201 });
}
```

- [ ] **Step 5: Add draft, version, restore, and delete routes**

Implement:

- `POST /api/diagrams/[diagramId]/draft`: requires `{ xml, clientSessionId }`, calls `saveDraft`.
- `POST /api/diagrams/[diagramId]/versions`: requires `{ xml }`, calls `createVersion` with `manual`.
- `GET /api/diagrams/[diagramId]/versions`: returns version list.
- `POST /api/diagrams/[diagramId]/versions/[versionId]/restore`: calls `restoreVersion`.
- `DELETE /api/diagrams/[diagramId]`: calls `deleteDiagram`.

Every route must call `requireAuthenticatedUser()` and pass only the server-verified `user.id` to the repository. Do not accept `user_id` from client JSON.

- [ ] **Step 6: Run tests and typecheck**

Run:

```bash
pnpm test tests/diagram-api.test.ts
pnpm typecheck
```

Expected:

```text
Test Files  1 passed
Found 0 errors.
```

- [ ] **Step 7: Commit**

Run:

```bash
git add src/app/api src/lib/diagrams/validation.ts tests/diagram-api.test.ts
git commit -m "feat: add diagram api routes"
```

Expected:

```text
[main ...] feat: add diagram api routes
```

## Task 7: Add Import Confirmation Flow

**Files:**
- Create: `src/components/diagrams/import-drawer.tsx`
- Create: `src/lib/diagrams/import.ts`
- Modify: `src/components/diagrams/new-diagram-menu.tsx`
- Test: `tests/diagram-import.test.ts`

- [ ] **Step 1: Write import parser tests**

Create `tests/diagram-import.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { parseImportCandidate } from "@/lib/diagrams/import";

describe("parseImportCandidate", () => {
  it("accepts drawio xml and infers title", () => {
    const result = parseImportCandidate({
      fileName: "architecture.drawio",
      fileSize: 128,
      text: "<mxfile><diagram></diagram></mxfile>",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.title).toBe("architecture");
      expect(result.xml).toContain("<mxfile");
    }
  });

  it("rejects empty files", () => {
    const result = parseImportCandidate({ fileName: "empty.xml", fileSize: 0, text: "" });
    expect(result.ok).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run:

```bash
pnpm test tests/diagram-import.test.ts
```

Expected:

```text
FAIL  tests/diagram-import.test.ts
Cannot find module '@/lib/diagrams/import'
```

- [ ] **Step 3: Implement import parser**

Create `src/lib/diagrams/import.ts`:

```ts
import { isLikelyDrawioXml } from "@/lib/diagrams/validation";

export type ImportCandidate =
  | { ok: true; fileName: string; fileSize: number; title: string; xml: string }
  | { ok: false; fileName: string; fileSize: number; error: "empty" | "unsupported" };

export function inferTitleFromFileName(fileName: string) {
  return fileName.replace(/\.(drawio|xml)$/i, "").trim() || "未命名图表";
}

export function parseImportCandidate(input: {
  fileName: string;
  fileSize: number;
  text: string;
}): ImportCandidate {
  const text = input.text.trim();
  if (!text) {
    return { ok: false, fileName: input.fileName, fileSize: input.fileSize, error: "empty" };
  }
  if (!isLikelyDrawioXml(text)) {
    return { ok: false, fileName: input.fileName, fileSize: input.fileSize, error: "unsupported" };
  }
  return {
    ok: true,
    fileName: input.fileName,
    fileSize: input.fileSize,
    title: inferTitleFromFileName(input.fileName),
    xml: text,
  };
}
```

- [ ] **Step 4: Implement ImportDrawer**

Create `src/components/diagrams/import-drawer.tsx` as a client component. It should:

- Accept `open`, `onClose`, `onCreate`, and parsed candidate state.
- Show `导入图表`, file metadata, title input, 4:3 preview placeholder, status text.
- Disable create buttons when parse failed or title is empty.
- Use labels `创建并打开` and `创建到图表库`.

- [ ] **Step 5: Wire NewDiagramMenu**

Modify `new-diagram-menu.tsx` to:

- Open file picker for `导入文件`.
- Read file text with `File.text()`.
- Call `parseImportCandidate`.
- Open `ImportDrawer`.
- On create, call `POST /api/diagrams` with `{ title, xml }`.

- [ ] **Step 6: Run tests**

Run:

```bash
pnpm test tests/diagram-import.test.ts
pnpm typecheck
```

Expected:

```text
Test Files  1 passed
Found 0 errors.
```

- [ ] **Step 7: Commit**

Run:

```bash
git add src/components/diagrams src/lib/diagrams/import.ts tests/diagram-import.test.ts
git commit -m "feat: add diagram import confirmation"
```

Expected:

```text
[main ...] feat: add diagram import confirmation
```

## Task 8: Add draw.io Vendoring And Protocol Boundary

**Files:**
- Create: `public/drawio/README.md`
- Create: `src/lib/drawio/messages.ts`
- Create: `src/lib/drawio/editor-url.ts`
- Test: `tests/drawio-messages.test.ts`

- [ ] **Step 1: Write message validation tests**

Create `tests/drawio-messages.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { isDrawioMessage } from "@/lib/drawio/messages";

describe("isDrawioMessage", () => {
  it("accepts known drawio events", () => {
    expect(isDrawioMessage({ event: "save", xml: "<mxfile></mxfile>" })).toBe(true);
  });

  it("rejects unknown messages", () => {
    expect(isDrawioMessage({ event: "unknown", xml: "<mxfile></mxfile>" })).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run:

```bash
pnpm test tests/drawio-messages.test.ts
```

Expected:

```text
FAIL  tests/drawio-messages.test.ts
Cannot find module '@/lib/drawio/messages'
```

- [ ] **Step 3: Add message types**

Create `src/lib/drawio/messages.ts`:

```ts
export type DrawioEvent = "init" | "load" | "save" | "autosave" | "export" | "exit";

export type DrawioMessage =
  | { event: "init" }
  | { event: "save"; xml: string }
  | { event: "autosave"; xml: string }
  | { event: "export"; data: string; format: "xml" | "svg" }
  | { event: "exit" };

const knownEvents = new Set(["init", "save", "autosave", "export", "exit"]);

export function isDrawioMessage(value: unknown): value is DrawioMessage {
  if (!value || typeof value !== "object") return false;
  const event = (value as { event?: unknown }).event;
  return typeof event === "string" && knownEvents.has(event);
}

export function isAllowedDrawioOrigin(origin: string, appOrigin: string) {
  return origin === appOrigin;
}
```

- [ ] **Step 4: Add editor URL helper**

Create `src/lib/drawio/editor-url.ts`:

```ts
export function buildDrawioEditorUrl() {
  return "/drawio/?embed=1&proto=json&spin=1&saveAndExit=0&noSaveBtn=1";
}
```

- [ ] **Step 5: Add vendoring README**

Create `public/drawio/README.md`:

```md
# draw.io vendored assets

Place the built diagrams.net / draw.io static editor files here.

Rules:

- Do not store user diagrams in this directory.
- Record the upstream version and retrieval method when assets are added or upgraded.
- Upgrade draw.io in a dedicated change, separate from business feature work.
- After upgrading, verify iframe load, XML load, manual save, autosave, export SVG, and keyboard shortcuts.
```

- [ ] **Step 6: Add actual draw.io assets**

Download or copy the chosen diagrams.net static web build into `public/drawio/`. Confirm `public/drawio/index.html` exists.

Run:

```bash
test -f public/drawio/index.html
```

Expected:

```text
no output and exit code 0
```

- [ ] **Step 7: Run tests**

Run:

```bash
pnpm test tests/drawio-messages.test.ts
pnpm typecheck
```

Expected:

```text
Test Files  1 passed
Found 0 errors.
```

- [ ] **Step 8: Commit**

Run:

```bash
git add public/drawio src/lib/drawio tests/drawio-messages.test.ts
git commit -m "feat: add drawio iframe boundary"
```

Expected:

```text
[main ...] feat: add drawio iframe boundary
```

## Task 9: Build Editor Shell

**Files:**
- Create: `src/app/(app)/diagrams/[diagramId]/page.tsx`
- Create: `src/components/editor/editor-shell.tsx`
- Create: `src/components/editor/save-status.tsx`
- Create: `src/components/editor/editor-tools-drawer.tsx`
- Create: `src/components/editor/version-history.tsx`
- Create: `src/components/editor/export-panel.tsx`
- Test: `tests/editor-shell.test.tsx`

- [ ] **Step 1: Write editor shell tests**

Create `tests/editor-shell.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EditorShell } from "@/components/editor/editor-shell";

describe("EditorShell", () => {
  it("renders topbar and drawio iframe", () => {
    render(
      <EditorShell
        diagramId="d1"
        title="系统架构图"
        initialXml="<mxfile></mxfile>"
        versions={[]}
        draft={null}
      />,
    );

    expect(screen.getByRole("link", { name: "图表库" })).toBeInTheDocument();
    expect(screen.getByText("系统架构图")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "保存版本" })).toBeInTheDocument();
    expect(screen.getByTitle("draw.io editor")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run:

```bash
pnpm test tests/editor-shell.test.tsx
```

Expected:

```text
FAIL  tests/editor-shell.test.tsx
Cannot find module '@/components/editor/editor-shell'
```

- [ ] **Step 3: Implement EditorShell**

Create `src/components/editor/editor-shell.tsx` as a client component with:

- Fixed 52px editor topbar.
- Back link `图表库`.
- Title display.
- `SaveStatus`.
- `保存版本` button.
- More menu opening `EditorToolsDrawer`.
- iframe title `draw.io editor` and src from `buildDrawioEditorUrl()`.
- `window.postMessage` listener that validates origin and `isDrawioMessage`.

- [ ] **Step 4: Implement save status**

Create `src/components/editor/save-status.tsx`:

```tsx
export type SaveStatusValue =
  | "dirty"
  | "saving-draft"
  | "draft-saved"
  | "draft-failed"
  | "version-saved";

const label: Record<SaveStatusValue, string> = {
  dirty: "有未保存更改",
  "saving-draft": "正在保存草稿",
  "draft-saved": "草稿已保存",
  "draft-failed": "草稿保存失败",
  "version-saved": "版本已保存",
};

export function SaveStatus({ value }: { value: SaveStatusValue }) {
  return <span className={`save-status save-status--${value}`}>{label[value]}</span>;
}
```

- [ ] **Step 5: Implement tools drawer**

Create `editor-tools-drawer.tsx`, `version-history.tsx`, and `export-panel.tsx` using the UI spec:

- Drawer title `图表工具`.
- Tabs `版本历史` and `导出`.
- Version rows show `v{versionNumber}`, saved time, source, current marker, `恢复为新版本`.
- Export rows show `.drawio / .xml` and `SVG`.

- [ ] **Step 6: Wire server editor page**

Create `src/app/(app)/diagrams/[diagramId]/page.tsx`:

```tsx
import { notFound } from "next/navigation";
import { EditorShell } from "@/components/editor/editor-shell";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { getDatabase } from "@/lib/db/connection";
import { createDiagramRepository } from "@/lib/diagrams/repository";

export default async function DiagramEditorPage({ params }: { params: Promise<{ diagramId: string }> }) {
  const user = await requireAuthenticatedUser();
  const { diagramId } = await params;
  const repo = createDiagramRepository(getDatabase());
  const diagram = repo.getDiagramForEdit({ userId: user.id, diagramId });
  if (!diagram) notFound();
  return (
    <EditorShell
      diagramId={diagram.id}
      title={diagram.title}
      initialXml={diagram.xml}
      versions={diagram.versions}
      draft={diagram.draft}
    />
  );
}
```

Add `getDiagramForEdit` to the repository if it does not exist.

- [ ] **Step 7: Run tests**

Run:

```bash
pnpm test tests/editor-shell.test.tsx
pnpm typecheck
```

Expected:

```text
Test Files  1 passed
Found 0 errors.
```

- [ ] **Step 8: Commit**

Run:

```bash
git add src/app src/components/editor src/lib/diagrams tests/editor-shell.test.tsx
git commit -m "feat: build editor shell"
```

Expected:

```text
[main ...] feat: build editor shell
```

## Task 10: Wire Save, Draft, Restore, And Export Interactions

**Files:**
- Modify: `src/components/editor/editor-shell.tsx`
- Modify: `src/components/editor/version-history.tsx`
- Modify: `src/components/editor/export-panel.tsx`
- Create: `src/lib/diagrams/export.ts`
- Test: `tests/diagram-export.test.ts`

- [ ] **Step 1: Write export helper tests**

Create `tests/diagram-export.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { buildXmlDownload } from "@/lib/diagrams/export";

describe("buildXmlDownload", () => {
  it("returns a safe filename and xml content", () => {
    const download = buildXmlDownload({ title: "系统/架构图", xml: "<mxfile></mxfile>" });
    expect(download.fileName).toBe("系统-架构图.drawio");
    expect(download.content).toBe("<mxfile></mxfile>");
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run:

```bash
pnpm test tests/diagram-export.test.ts
```

Expected:

```text
FAIL  tests/diagram-export.test.ts
Cannot find module '@/lib/diagrams/export'
```

- [ ] **Step 3: Implement export helper**

Create `src/lib/diagrams/export.ts`:

```ts
export function safeFileName(title: string) {
  return title.trim().replace(/[\\/:*?"<>|]+/g, "-") || "diagram";
}

export function buildXmlDownload(input: { title: string; xml: string }) {
  return {
    fileName: `${safeFileName(input.title)}.drawio`,
    content: input.xml,
    mimeType: "application/xml;charset=utf-8",
  };
}
```

- [ ] **Step 4: Wire draft autosave**

In `EditorShell`:

- Track latest XML from draw.io save/autosave messages.
- Debounce autosave by 1500ms.
- POST to `/api/diagrams/${diagramId}/draft`.
- Set `saving-draft`, `draft-saved`, or `draft-failed`.
- Do not create formal versions on autosave.

- [ ] **Step 5: Wire manual save**

In `EditorShell`:

- On `保存版本`, POST latest XML to `/api/diagrams/${diagramId}/versions`.
- On success, show `版本已保存`.
- Refresh versions in drawer or call `router.refresh()`.
- On failure, keep user on editor and show error state.

- [ ] **Step 6: Wire restore**

In `VersionHistory`:

- Confirm with `恢复这个版本？`.
- POST to `/api/diagrams/${diagramId}/versions/${versionId}/restore`.
- On success, refresh page and load restored version.

- [ ] **Step 7: Wire export**

In `ExportPanel`:

- `.drawio / .xml` downloads current XML using `buildXmlDownload`.
- `SVG` requests draw.io iframe export through the draw.io message protocol.
- Show row-level `导出中`, `导出失败，请重试。`, or trigger download.

- [ ] **Step 8: Run tests**

Run:

```bash
pnpm test tests/diagram-export.test.ts
pnpm typecheck
```

Expected:

```text
Test Files  1 passed
Found 0 errors.
```

- [ ] **Step 9: Commit**

Run:

```bash
git add src/components/editor src/lib/diagrams/export.ts tests/diagram-export.test.ts
git commit -m "feat: wire editor persistence actions"
```

Expected:

```text
[main ...] feat: wire editor persistence actions
```

## Task 11: Add E2E Smoke Tests

**Files:**
- Create: `e2e/library.spec.ts`
- Create: `e2e/editor.spec.ts`
- Modify: test seed helpers if needed

- [ ] **Step 1: Create library smoke test**

Create `e2e/library.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

test("library page renders Quiet Workshop shell", async ({ page }) => {
  await page.goto("/diagrams");
  await expect(page.getByText("diagram-service")).toBeVisible();
  await expect(page.getByRole("heading", { name: "图表库" })).toBeVisible();
  await expect(page.getByPlaceholder("搜索图表标题")).toBeVisible();
});
```

- [ ] **Step 2: Create editor smoke test**

Create `e2e/editor.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

test("editor shell has topbar", async ({ page }) => {
  await page.goto("/diagrams/test-diagram");
  await expect(page.getByRole("link", { name: "图表库" })).toBeVisible();
  await expect(page.getByRole("button", { name: "保存版本" })).toBeVisible();
});
```

- [ ] **Step 3: Add auth bypass for test environment**

Modify `src/lib/auth/session.ts` so smoke tests can run without a real Supabase session:

```ts
function getE2EUser(): AuthenticatedUser | null {
  if (process.env.E2E_AUTH_BYPASS !== "1") {
    return null;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("E2E_AUTH_BYPASS cannot be enabled in production");
  }
  return {
    id: "e2e-user",
    email: "e2e@example.com",
  };
}

export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const e2eUser = getE2EUser();
  if (e2eUser) return e2eUser;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return null;
  }
  return {
    id: data.user.id,
    email: data.user.email ?? null,
  };
}
```

This bypass must only use the fixed user id `e2e-user` and must throw in production.

- [ ] **Step 4: Run e2e**

Run:

```bash
E2E_AUTH_BYPASS=1 pnpm e2e
```

Expected:

```text
2 passed
```

- [ ] **Step 5: Commit**

Run:

```bash
git add e2e src/lib/auth
git commit -m "test: add mvp e2e smoke tests"
```

Expected:

```text
[main ...] test: add mvp e2e smoke tests
```

## Task 12: Add Deployment Skeleton

**Files:**
- Create: `Dockerfile`
- Create: `.dockerignore`
- Create: `compose/prod/docker-compose.yml`
- Create: `compose/prod/README.md`
- Modify: `README.md`

- [ ] **Step 1: Create Dockerfile**

Create `Dockerfile`:

```dockerfile
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile

FROM node:24-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN corepack enable && pnpm build

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3020
RUN addgroup -S nodejs && adduser -S nextjs -G nodejs
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
USER nextjs
EXPOSE 3020
CMD ["node", "server.js"]
```

- [ ] **Step 2: Create dockerignore**

Create `.dockerignore`:

```dockerignore
node_modules
.next
.git
coverage
test-results
playwright-report
.env
.env.*
data
imports
exports
previews
```

- [ ] **Step 3: Create production compose**

Create `compose/prod/docker-compose.yml`:

```yaml
services:
  diagram-service:
    build:
      context: ../..
    container_name: diagram-service
    restart: unless-stopped
    ports:
      - "3020:3020"
    env_file:
      - ../../env/prod.env
    volumes:
      - /Users/hao/Desktop/lihao-data/diagram-service:/app/data
```

- [ ] **Step 4: Document deployment**

Create `compose/prod/README.md`:

```md
# diagram-service production compose

Run from the project root:

```bash
docker compose -f compose/prod/docker-compose.yml up -d --build
```

The service listens on port `3020`. Public access should go through VPS Caddy and Tailscale.
```

- [ ] **Step 5: Update README**

Modify `README.md` to add:

```md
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

## 生产部署

```bash
docker compose -f compose/prod/docker-compose.yml up -d --build
```
```

- [ ] **Step 6: Verify build**

Run:

```bash
pnpm build
```

Expected:

```text
✓ Compiled successfully
```

- [ ] **Step 7: Commit**

Run:

```bash
git add Dockerfile .dockerignore compose README.md
git commit -m "chore: add production deployment skeleton"
```

Expected:

```text
[main ...] chore: add production deployment skeleton
```

## Task 13: Final Verification And Documentation Sync

**Files:**
- Modify: `AGENTS.md` if directory map or validation commands changed
- Modify: `docs/README.md` if new docs directories should be indexed
- Modify: `docs/reference/*.md` if implementation differs from reference facts

- [ ] **Step 1: Run full local verification**

Run:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
git diff --check
```

Expected:

```text
No lint warnings or errors
Found 0 errors.
Test Files  all passed
✓ Compiled successfully
```

- [ ] **Step 2: Run browser verification**

Run:

```bash
pnpm dev
```

Open `http://127.0.0.1:3020` and verify:

- Login redirect works when unauthenticated.
- Diagram library uses global topbar, page operation row, grid, empty state, and user menu.
- New blank diagram creates a diagram and opens editor.
- Import flow opens the right-side confirmation panel.
- Editor topbar renders without covering draw.io.
- Draft status changes when XML changes.
- Manual save creates a version.
- Version drawer lists versions and restores as a new version.
- Export panel downloads `.drawio / .xml` and SVG.
- Delete confirmation includes the diagram title.
- Mobile viewport does not overlap text or controls.

- [ ] **Step 3: Sync docs**

Check these docs and update only if implementation changed stable facts:

```bash
sed -n '1,220p' AGENTS.md
sed -n '1,220p' docs/README.md
sed -n '1,260p' docs/reference/architecture.md
sed -n '1,260p' docs/reference/data-and-storage.md
sed -n '1,260p' docs/reference/drawio-integration.md
```

Expected:

```text
Docs either match implementation or are updated in the same change.
```

- [ ] **Step 4: Commit docs sync**

Run:

```bash
git add AGENTS.md README.md docs
git commit -m "docs: sync mvp implementation notes"
```

Expected:

```text
[main ...] docs: sync mvp implementation notes
```

If there are no documentation changes, skip this commit and record that docs were checked.

## Self-Review

- Spec coverage: The plan covers app initialization, Quiet Workshop UI, auth boundary, SQLite data model, diagram library, import confirmation, draw.io iframe boundary, editor shell, drafts, manual versions, restore, export, deletion, e2e smoke tests, and deployment skeleton.
- Out of scope preserved: sharing, collaboration, folders, tags, sort switching, library-card export, version visual diff, AI generation, template marketplace, and draw.io componentization are not planned.
- Placeholder scan: No `TBD`, `TODO`, `implement later`, or intentionally vague edge handling remains.
- Risk note: Task 4 repository implementation is the densest task. If execution feels too large, split it into schema, CRUD, versions, and drafts as separate implementation subtasks while keeping the same public repository interface.
