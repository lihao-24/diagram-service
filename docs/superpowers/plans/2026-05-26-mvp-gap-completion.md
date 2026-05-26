# diagram-service MVP Gap Completion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the remaining confirmed MVP behavior for `diagram-service`: working library search, user menu, deletion, empty-state import, draft conflict handling, real draw.io vendoring, preview generation, and final verification.

**Architecture:** Keep `diagram-service` as a Next.js App Router application with server-verified Supabase Auth and SQLite persistence. UI behavior should stay in focused client components, while data ownership remains in API routes and repository helpers. Real draw.io stays vendored under `public/drawio/` and is embedded through iframe plus validated `postMessage`.

**Tech Stack:** Next.js App Router, React, TypeScript, Supabase SSR Auth, SQLite via `better-sqlite3`, Vitest, Testing Library, Playwright, Docker Compose.

---

## Scope

This plan only covers gaps from the confirmed MVP documents:

- `docs/superpowers/specs/2026-05-25-product-mvp-design.md`
- `docs/superpowers/specs/2026-05-25-ui-design.md`
- `docs/superpowers/plans/2026-05-25-mvp-implementation.md`

Out of scope remains unchanged:多人协作、分享权限、文件夹、标签、排序切换、批量操作、图表库卡片直接导出、版本预览、版本可视化差异、AI 生成、模板市场、draw.io 组件化、独立暴露 draw.io 服务。

## File Structure

- Modify `src/app/(app)/diagrams/page.tsx`: read `searchParams.q` and pass query state into the library UI.
- Modify `src/components/diagrams/diagram-library.tsx`: render search form, empty state, search-empty state, and library actions from props.
- Modify `src/components/diagrams/empty-state.tsx`: include both create and import actions.
- Create `src/components/diagrams/import-diagram-button.tsx`: reusable import trigger + hidden file input + `ImportDrawer` wiring.
- Modify `src/components/diagrams/new-diagram-menu.tsx`: reuse `ImportDiagramButton` and keep blank create action.
- Create `src/components/app/user-menu.tsx`: details menu showing email and logout action.
- Modify `src/components/app/app-shell.tsx`: replace direct avatar logout with `UserMenu`.
- Create `src/components/diagrams/diagram-card-menu.tsx`: card more menu + delete confirmation dialog + `DELETE` call.
- Modify `src/components/diagrams/diagram-card.tsx`: use `DiagramCardMenu`.
- Modify `src/lib/diagrams/types.ts`: add current version timestamp and conflict metadata needed by editor.
- Modify `src/lib/diagrams/repository.ts`: expose current version timestamp, add `deleteDraft`, add preview-path update support.
- Modify `src/app/api/diagrams/[diagramId]/draft/route.ts`: add `DELETE` for discarding draft.
- Modify `src/app/api/diagrams/[diagramId]/versions/route.ts`: accept optional SVG preview payload after preview storage helper exists.
- Create `src/lib/diagrams/preview-storage.ts`: write sanitized SVG previews into `DIAGRAM_DATA_DIR/previews`.
- Modify `src/components/editor/editor-shell.tsx`: show draft conflict decision UI and request SVG preview around save.
- Modify `src/components/editor/version-history.tsx`: improve restore confirmation text.
- Replace `public/drawio/index.html`: real diagrams.net static build entry, with vendoring metadata in `public/drawio/README.md`.
- Modify docs only when implementation facts change: `README.md`, `AGENTS.md`, `docs/reference/drawio-integration.md`, `docs/reference/data-and-storage.md`.

---

### Task 1: Library Search And Search Empty State

**Files:**
- Modify: `src/app/(app)/diagrams/page.tsx`
- Modify: `src/components/diagrams/diagram-library.tsx`
- Test: `tests/diagram-library.test.tsx`
- Test: `tests/diagram-api.test.ts`

- [ ] **Step 1: Write failing UI tests**

Add these cases to `tests/diagram-library.test.tsx`:

```tsx
it("renders a search form with the current query", () => {
  render(<DiagramLibrary diagrams={diagrams} userEmail="hao@example.com" query="系统" />);

  expect(screen.getByRole("search")).toBeInTheDocument();
  expect(screen.getByLabelText("搜索图表标题")).toHaveValue("系统");
  expect(screen.getByRole("button", { name: "搜索" })).toBeInTheDocument();
});

it("renders search empty state with clear action", () => {
  render(<DiagramLibrary diagrams={[]} userEmail="hao@example.com" query="不存在" />);

  expect(screen.getByText("没有匹配的图表")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "清空搜索" })).toHaveAttribute("href", "/diagrams");
});
```

- [ ] **Step 2: Run tests to verify failure**

Run:

```bash
pnpm test tests/diagram-library.test.tsx
```

Expected: FAIL because `DiagramLibrary` does not accept `query`, does not render a search form role, and does not render search-empty state.

- [ ] **Step 3: Implement server query wiring**

Modify `src/app/(app)/diagrams/page.tsx` to read `searchParams.q`:

```tsx
type DiagramsPageProps = {
  searchParams?: Promise<{
    q?: string;
  }>;
};

export default async function DiagramsPage({ searchParams }: DiagramsPageProps) {
  const user = await requireAuthenticatedUser();
  const params = await searchParams;
  const query = typeof params?.q === "string" ? params.q.trim() : "";
  const repo = createDiagramRepository(getDatabase());
  const diagrams = repo.listDiagrams({ userId: user.id, query });

  return <DiagramLibrary diagrams={diagrams} userEmail={user.email} query={query} />;
}
```

- [ ] **Step 4: Implement search form and search empty state**

Modify `src/components/diagrams/diagram-library.tsx` props and search area:

```tsx
type DiagramLibraryProps = {
  diagrams: DiagramSummary[];
  query?: string;
  userEmail: string | null;
};

export function DiagramLibrary({ diagrams, query = "", userEmail }: DiagramLibraryProps) {
  const hasQuery = query.trim().length > 0;

  return (
    <AppShell userEmail={userEmail}>
      <main className="library-page">
        <section className="library-heading">
          <div>
            <h1>图表库</h1>
            <p>管理、导入和打开你的 draw.io 图表</p>
          </div>
          <form className="library-actions" action="/diagrams" role="search">
            <input aria-label="搜索图表标题" name="q" placeholder="搜索图表标题" defaultValue={query} />
            <button className="ui-button ui-button--secondary" type="submit">
              搜索
            </button>
            <NewDiagramMenu />
          </form>
        </section>
        {diagrams.length === 0 && hasQuery ? (
          <section className="empty-state">
            <h2>没有匹配的图表</h2>
            <p>换一个标题关键词再试。</p>
            <a className="ui-button ui-button--secondary" href="/diagrams">
              清空搜索
            </a>
          </section>
        ) : diagrams.length === 0 ? (
          <EmptyState />
        ) : (
          <section className="diagram-grid" aria-label="图表列表">
            {diagrams.map((diagram) => (
              <DiagramCard key={diagram.id} diagram={diagram} />
            ))}
          </section>
        )}
      </main>
    </AppShell>
  );
}
```

- [ ] **Step 5: Run tests**

Run:

```bash
pnpm test tests/diagram-library.test.tsx
pnpm typecheck
```

Expected: both commands pass.

- [ ] **Step 6: Commit**

```bash
git add src/app/'(app)'/diagrams/page.tsx src/components/diagrams/diagram-library.tsx tests/diagram-library.test.tsx
git commit -m "feat: add diagram library search"
```

---

### Task 2: User Menu With Account And Logout

**Files:**
- Create: `src/components/app/user-menu.tsx`
- Modify: `src/components/app/app-shell.tsx`
- Modify: `src/app/globals.css`
- Test: `tests/diagram-library.test.tsx`

- [ ] **Step 1: Write failing tests**

Update `tests/diagram-library.test.tsx`:

```tsx
it("renders user menu with account and logout action", () => {
  render(<DiagramLibrary diagrams={diagrams} userEmail="hao@example.com" query="" />);

  expect(screen.getByLabelText("用户菜单")).toBeInTheDocument();
  expect(screen.getByText("hao@example.com")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "退出登录" })).toBeInTheDocument();
});
```

- [ ] **Step 2: Run tests to verify failure**

Run:

```bash
pnpm test tests/diagram-library.test.tsx
```

Expected: FAIL because the app shell currently exposes only a direct logout button and does not show the account.

- [ ] **Step 3: Create `UserMenu`**

Create `src/components/app/user-menu.tsx`:

```tsx
type UserMenuProps = {
  userEmail: string | null;
};

export function UserMenu({ userEmail }: UserMenuProps) {
  const label = userEmail ?? "已登录用户";
  const initial = label.slice(0, 1).toUpperCase();

  return (
    <details className="user-menu">
      <summary className="user-menu-button" aria-label="用户菜单" title={label}>
        {initial}
      </summary>
      <div className="user-menu__content">
        <p>{label}</p>
        <form action="/auth/logout" method="post">
          <button className="ui-menu__item ui-menu__item--danger" type="submit">
            退出登录
          </button>
        </form>
      </div>
    </details>
  );
}
```

- [ ] **Step 4: Wire AppShell**

Modify `src/components/app/app-shell.tsx`:

```tsx
import { UserMenu } from "@/components/app/user-menu";

export function AppShell({ userEmail, children }: AppShellProps) {
  return (
    <div className="app-shell">
      <header className="global-topbar">
        <Link className="brand" href="/diagrams">
          diagram-service
        </Link>
        <UserMenu userEmail={userEmail} />
      </header>
      {children}
    </div>
  );
}
```

- [ ] **Step 5: Add menu CSS**

Add to `src/app/globals.css` near topbar styles:

```css
.user-menu {
  position: relative;
}

.user-menu > summary {
  list-style: none;
}

.user-menu > summary::-webkit-details-marker {
  display: none;
}

.user-menu__content {
  position: absolute;
  right: 0;
  z-index: 30;
  min-width: 220px;
  padding: 8px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  background: var(--color-surface);
  box-shadow: var(--shadow-popover);
}

.user-menu__content p {
  margin: 0 0 6px;
  padding: 8px 10px;
  color: var(--color-text-muted);
  font-size: 13px;
}
```

- [ ] **Step 6: Run tests**

Run:

```bash
pnpm test tests/diagram-library.test.tsx
pnpm lint
pnpm typecheck
```

Expected: all pass.

- [ ] **Step 7: Commit**

```bash
git add src/components/app/user-menu.tsx src/components/app/app-shell.tsx src/app/globals.css tests/diagram-library.test.tsx
git commit -m "feat: add account user menu"
```

---

### Task 3: Delete Diagram From Card Menu

**Files:**
- Create: `src/components/diagrams/diagram-card-menu.tsx`
- Modify: `src/components/diagrams/diagram-card.tsx`
- Modify: `src/app/globals.css`
- Test: `tests/diagram-library.test.tsx`
- Test: `tests/diagram-api.test.ts`

- [ ] **Step 1: Write failing UI test**

Add to `tests/diagram-library.test.tsx`:

```tsx
it("renders delete action in diagram card menu", () => {
  render(<DiagramLibrary diagrams={diagrams} userEmail="hao@example.com" query="" />);

  fireEvent.click(screen.getByRole("button", { name: "系统架构图 更多操作" }));

  expect(screen.getByRole("button", { name: "删除图表" })).toBeInTheDocument();
});
```

- [ ] **Step 2: Run test to verify failure**

Run:

```bash
pnpm test tests/diagram-library.test.tsx
```

Expected: FAIL because the card more button does not open a menu.

- [ ] **Step 3: Implement card menu**

Create `src/components/diagrams/diagram-card-menu.tsx`:

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";

type DiagramCardMenuProps = {
  diagramId: string;
  title: string;
};

export function DiagramCardMenu({ diagramId, title }: DiagramCardMenuProps) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [failed, setFailed] = useState(false);

  async function deleteDiagram() {
    setDeleting(true);
    setFailed(false);
    try {
      const response = await fetch(`/api/diagrams/${diagramId}`, { method: "DELETE" });
      if (!response.ok) {
        setFailed(true);
        return;
      }
      setConfirmOpen(false);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="diagram-card-menu">
      <IconButton
        ariaLabel={`${title} 更多操作`}
        className="diagram-card__menu-button"
        onClick={() => setMenuOpen((value) => !value)}
      >
        ⋯
      </IconButton>
      {menuOpen ? (
        <div className="ui-menu__content diagram-card-menu__content">
          <button
            className="ui-menu__item ui-menu__item--danger"
            onClick={() => {
              setMenuOpen(false);
              setConfirmOpen(true);
            }}
            type="button"
          >
            删除图表
          </button>
        </div>
      ) : null}
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} title={`删除“${title}”？`}>
        <p>此操作会删除图表和版本历史，无法在当前版本中恢复。</p>
        {failed ? <p className="dialog-error">删除失败，请重试。</p> : null}
        <div className="dialog-actions">
          <Button onClick={() => setConfirmOpen(false)} variant="secondary">
            取消
          </Button>
          <Button disabled={deleting} onClick={deleteDiagram} variant="danger">
            {deleting ? "删除中" : "删除图表"}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
```

- [ ] **Step 4: Wire card component**

Modify `src/components/diagrams/diagram-card.tsx`:

```tsx
import { DiagramCardMenu } from "@/components/diagrams/diagram-card-menu";

// replace IconButton at the end of the card body
<DiagramCardMenu diagramId={diagram.id} title={diagram.title} />
```

- [ ] **Step 5: Add menu positioning CSS**

Add to `src/app/globals.css`:

```css
.diagram-card-menu {
  position: relative;
}

.diagram-card-menu__content {
  top: 36px;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 18px;
}

.dialog-error {
  margin: 10px 0 0;
  color: var(--color-danger);
  font-size: 13px;
}
```

- [ ] **Step 6: Verify delete API test still passes**

Run:

```bash
pnpm test tests/diagram-api.test.ts
pnpm test tests/diagram-library.test.tsx
```

Expected: both pass.

- [ ] **Step 7: Commit**

```bash
git add src/components/diagrams/diagram-card-menu.tsx src/components/diagrams/diagram-card.tsx src/app/globals.css tests/diagram-library.test.tsx
git commit -m "feat: add diagram deletion UI"
```

---

### Task 4: Empty State Import Action And Import Button Reuse

**Files:**
- Create: `src/components/diagrams/import-diagram-button.tsx`
- Modify: `src/components/diagrams/new-diagram-menu.tsx`
- Modify: `src/components/diagrams/empty-state.tsx`
- Test: `tests/diagram-library.test.tsx`
- Test: `tests/diagram-import.test.ts`

- [ ] **Step 1: Write failing UI test**

Add to `tests/diagram-library.test.tsx`:

```tsx
it("renders empty state import action", () => {
  render(<DiagramLibrary diagrams={[]} userEmail="hao@example.com" query="" />);

  expect(screen.getByRole("button", { name: "导入文件" })).toBeInTheDocument();
});
```

- [ ] **Step 2: Run test to verify failure**

Run:

```bash
pnpm test tests/diagram-library.test.tsx
```

Expected: FAIL because empty state has no import action.

- [ ] **Step 3: Extract reusable import button**

Create `src/components/diagrams/import-diagram-button.tsx` by moving the file input, candidate parsing, drawer state, and `handleCreate` logic from `NewDiagramMenu`. The component API should be:

```tsx
type ImportDiagramButtonProps = {
  children: React.ReactNode;
  className?: string;
  menuItem?: boolean;
};
```

The component must:

```tsx
const fileInputRef = useRef<HTMLInputElement>(null);
const router = useRouter();
const [candidate, setCandidate] = useState<ImportCandidate | null>(null);
const [drawerOpen, setDrawerOpen] = useState(false);
const [creating, setCreating] = useState(false);
```

And must create diagrams through:

```tsx
const response = await fetch("/api/diagrams", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ title: input.title, xml: input.xml }),
});
```

- [ ] **Step 4: Simplify NewDiagramMenu**

Modify `src/components/diagrams/new-diagram-menu.tsx` so the menu content becomes:

```tsx
<div className="ui-menu__content">
  <CreateBlankDiagramButton className="ui-menu__item" menuItem>
    空白图表
  </CreateBlankDiagramButton>
  <ImportDiagramButton className="ui-menu__item" menuItem>
    导入文件
  </ImportDiagramButton>
</div>
```

- [ ] **Step 5: Add import action to empty state**

Modify `src/components/diagrams/empty-state.tsx`:

```tsx
<div className="empty-state__actions">
  <CreateBlankDiagramButton>新建空白图表</CreateBlankDiagramButton>
  <ImportDiagramButton className="ui-button ui-button--secondary">导入文件</ImportDiagramButton>
</div>
```

- [ ] **Step 6: Add CSS**

Add to `src/app/globals.css`:

```css
.empty-state__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
}
```

- [ ] **Step 7: Run tests**

Run:

```bash
pnpm test tests/diagram-library.test.tsx
pnpm test tests/diagram-import.test.ts
pnpm typecheck
```

Expected: all pass.

- [ ] **Step 8: Commit**

```bash
git add src/components/diagrams/import-diagram-button.tsx src/components/diagrams/new-diagram-menu.tsx src/components/diagrams/empty-state.tsx src/app/globals.css tests/diagram-library.test.tsx
git commit -m "feat: add empty state import action"
```

---

### Task 5: Draft Conflict Choice

**Files:**
- Modify: `src/lib/diagrams/types.ts`
- Modify: `src/lib/diagrams/repository.ts`
- Modify: `src/app/api/diagrams/[diagramId]/draft/route.ts`
- Modify: `src/components/editor/editor-shell.tsx`
- Test: `tests/diagram-repository.test.ts`
- Test: `tests/diagram-api.test.ts`
- Test: `tests/editor-shell.test.tsx`

- [ ] **Step 1: Write failing repository tests**

Add to `tests/diagram-repository.test.ts`:

```ts
it("returns current version timestamp for edit conflict checks", () => {
  const created = repo.createBlankDiagram({ userId, title: "A", xml: "<mxfile>v1</mxfile>" });
  const edit = repo.getDiagramForEdit({ userId, diagramId: created.id });

  expect(edit?.currentVersionCreatedAt).toEqual(expect.any(String));
});

it("deletes an autosave draft", () => {
  const created = repo.createBlankDiagram({ userId, title: "A", xml: "<mxfile>v1</mxfile>" });
  repo.saveDraft({ userId, diagramId: created.id, xml: "<mxfile>draft</mxfile>", clientSessionId: "s1" });

  repo.deleteDraft({ userId, diagramId: created.id });

  expect(repo.getDraft({ userId, diagramId: created.id })).toBeNull();
});
```

- [ ] **Step 2: Write failing editor test**

Add to `tests/editor-shell.test.tsx`:

```tsx
it("prompts when a newer draft exists", () => {
  render(
    <EditorShell
      diagramId="d1"
      title="系统架构图"
      initialXml="<mxfile>saved</mxfile>"
      currentVersionCreatedAt="2026-05-25T10:00:00.000Z"
      versions={[]}
      draft={{
        id: "draft-1",
        diagramId: "d1",
        xml: "<mxfile>draft</mxfile>",
        clientSessionId: "s1",
        createdAt: "2026-05-25T10:05:00.000Z",
      }}
    />,
  );

  expect(screen.getByText("发现未保存草稿")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "继续编辑草稿" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "使用上次保存版本" })).toBeInTheDocument();
});
```

- [ ] **Step 3: Run tests to verify failure**

Run:

```bash
pnpm test tests/diagram-repository.test.ts tests/editor-shell.test.tsx
```

Expected: FAIL because types and draft deletion do not exist.

- [ ] **Step 4: Add type field and repository support**

Modify `src/lib/diagrams/types.ts`:

```ts
export type DiagramForEdit = {
  currentVersionCreatedAt: string | null;
  currentVersionId: string | null;
  draft: DiagramDraft | null;
  id: string;
  title: string;
  versions: DiagramVersion[];
  xml: string;
};
```

Modify `getDiagramForEdit()` select:

```sql
v.created_at AS currentVersionCreatedAt
```

Return:

```ts
currentVersionCreatedAt: diagram.currentVersionCreatedAt,
```

Add repository method:

```ts
deleteDraft(input: DiagramInput): void {
  db.prepare(
    `
    DELETE FROM diagram_autosaves
    WHERE diagram_id IN (
      SELECT id FROM diagrams
      WHERE id = @diagramId
        AND user_id = @userId
        AND deleted_at IS NULL
    )
  `,
  ).run(input);
}
```

- [ ] **Step 5: Add draft DELETE route**

Modify `src/app/api/diagrams/[diagramId]/draft/route.ts`:

```ts
export async function DELETE(_request: Request, context: RouteContext) {
  const user = await requireAuthenticatedUser();
  const { diagramId } = await context.params;
  const repo = createDiagramRepository(getDatabase());
  repo.deleteDraft({ userId: user.id, diagramId });
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 6: Wire editor conflict UI**

Modify `EditorShell` props:

```ts
currentVersionCreatedAt: string | null;
```

Compute:

```ts
const draftIsNewer =
  draft && currentVersionCreatedAt
    ? new Date(draft.createdAt).getTime() > new Date(currentVersionCreatedAt).getTime()
    : false;
const [showDraftChoice, setShowDraftChoice] = useState(Boolean(draftIsNewer));
```

Render inside `EditorShell`:

```tsx
<Dialog open={showDraftChoice} onClose={() => setShowDraftChoice(false)} title="发现未保存草稿">
  <p>草稿比上次保存版本更新。你可以继续草稿，或丢弃草稿并使用上次保存版本。</p>
  <div className="dialog-actions">
    <Button onClick={() => setShowDraftChoice(false)} variant="primary">
      继续编辑草稿
    </Button>
    <Button
      onClick={async () => {
        await fetch(`/api/diagrams/${diagramId}/draft`, { method: "DELETE" });
        loadXmlIntoEditor(initialXml);
        lastPersistedXmlRef.current = initialXml;
        setSaveStatus("version-saved");
        setShowDraftChoice(false);
        router.refresh();
      }}
      variant="secondary"
    >
      使用上次保存版本
    </Button>
  </div>
</Dialog>
```

- [ ] **Step 7: Pass prop from editor page**

Modify `src/app/(app)/diagrams/[diagramId]/page.tsx`:

```tsx
<EditorShell
  currentVersionCreatedAt={diagram.currentVersionCreatedAt}
  diagramId={diagram.id}
  draft={diagram.draft}
  initialXml={diagram.xml}
  title={diagram.title}
  versions={diagram.versions}
/>
```

- [ ] **Step 8: Run tests**

Run:

```bash
pnpm test tests/diagram-repository.test.ts tests/diagram-api.test.ts tests/editor-shell.test.tsx
pnpm typecheck
```

Expected: all pass.

- [ ] **Step 9: Commit**

```bash
git add src/lib/diagrams/types.ts src/lib/diagrams/repository.ts src/app/api/diagrams/'[diagramId]'/draft/route.ts src/app/'(app)'/diagrams/'[diagramId]'/page.tsx src/components/editor/editor-shell.tsx tests/diagram-repository.test.ts tests/diagram-api.test.ts tests/editor-shell.test.tsx
git commit -m "feat: add draft conflict choice"
```

---

### Task 6: Real draw.io Vendoring

**Files:**
- Replace: `public/drawio/index.html`
- Add or replace: `public/drawio/**`
- Modify: `public/drawio/README.md`
- Test: `tests/drawio-messages.test.ts`
- Test: `e2e/editor.spec.ts`

- [ ] **Step 1: Confirm asset source**

Before changing files, obtain the exact diagrams.net static web build source. Acceptable inputs:

```text
Source type: local directory or archive
Required: contains index.html and diagrams.net static assets
Required: source version or commit recorded in public/drawio/README.md
```

If no source is available, stop this task and ask the user for the diagrams.net static build path or approved download source.

- [ ] **Step 2: Replace placeholder assets**

Copy the build into `public/drawio/` so this command succeeds:

```bash
test -f public/drawio/index.html
```

Expected: no output and exit code `0`.

The copied directory must not contain user XML, exports, previews, `.env`, database files, or keys.

- [ ] **Step 3: Update vendoring README**

Update `public/drawio/README.md` with:

```md
# Vendored draw.io

Source: <exact source path or URL approved by user>
Version: <diagrams.net version or commit>
Imported at: 2026-05-26

Do not edit draw.io as React components. Upgrade this directory in a dedicated change and rerun iframe, XML load, autosave, manual save, SVG export, and keyboard shortcut checks.
```

- [ ] **Step 4: Run protocol tests**

Run:

```bash
pnpm test tests/drawio-messages.test.ts
pnpm typecheck
```

Expected: both pass.

- [ ] **Step 5: Run browser editor smoke**

Run:

```bash
E2E_AUTH_BYPASS=1 E2E_USE_SYSTEM_CHROME=1 pnpm e2e
```

Expected: editor iframe loads non-placeholder content, existing smoke tests pass. If the smoke test only checks iframe existence, add a Playwright assertion that the iframe URL contains `/drawio/` and the iframe body is not the placeholder page.

- [ ] **Step 6: Commit**

```bash
git add public/drawio
git commit -m "chore: vendor drawio static assets"
```

---

### Task 7: SVG Preview Generation And Storage

**Files:**
- Create: `src/lib/diagrams/preview-storage.ts`
- Modify: `src/lib/diagrams/repository.ts`
- Modify: `src/app/api/diagrams/[diagramId]/versions/route.ts`
- Modify: `src/components/editor/editor-shell.tsx`
- Test: `tests/diagram-export.test.ts`
- Test: `tests/diagram-api.test.ts`

- [ ] **Step 1: Write failing preview storage test**

Add to `tests/diagram-export.test.ts`:

```ts
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeSvgPreview } from "@/lib/diagrams/preview-storage";

it("writes svg preview under data dir and returns public path", () => {
  const dataDir = mkdtempSync(join(tmpdir(), "diagram-preview-"));
  const result = writeSvgPreview({
    dataDir,
    diagramId: "diagram-1",
    versionId: "version-1",
    svg: "<svg><rect /></svg>",
  });

  expect(result.publicPath).toBe("/api/diagrams/diagram-1/previews/version-1.svg");
  expect(readFileSync(result.filePath, "utf8")).toBe("<svg><rect /></svg>");
});
```

- [ ] **Step 2: Run test to verify failure**

Run:

```bash
pnpm test tests/diagram-export.test.ts
```

Expected: FAIL because `preview-storage` does not exist.

- [ ] **Step 3: Implement preview storage**

Create `src/lib/diagrams/preview-storage.ts`:

```ts
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type WriteSvgPreviewInput = {
  dataDir: string;
  diagramId: string;
  versionId: string;
  svg: string;
};

export function writeSvgPreview(input: WriteSvgPreviewInput) {
  const dir = join(input.dataDir, "previews", input.diagramId);
  mkdirSync(dir, { recursive: true });
  const filePath = join(dir, `${input.versionId}.svg`);
  writeFileSync(filePath, input.svg, "utf8");
  return {
    filePath,
    publicPath: `/api/diagrams/${input.diagramId}/previews/${input.versionId}.svg`,
  };
}
```

- [ ] **Step 4: Add repository update method**

Add to `src/lib/diagrams/repository.ts`:

```ts
updateVersionPreview(input: { userId: string; diagramId: string; versionId: string; svgPreviewPath: string }) {
  db.prepare(
    `
    UPDATE diagram_versions
    SET svg_preview_path = @svgPreviewPath
    WHERE id = @versionId
      AND diagram_id IN (
        SELECT id FROM diagrams
        WHERE id = @diagramId
          AND user_id = @userId
          AND deleted_at IS NULL
      )
  `,
  ).run(input);
}
```

- [ ] **Step 5: Accept optional SVG on manual save API**

Modify `src/app/api/diagrams/[diagramId]/versions/route.ts` POST:

```ts
const svg = typeof body.svg === "string" && body.svg.trim().startsWith("<svg") ? body.svg : null;
const version = repo.createVersion({
  userId: user.id,
  diagramId,
  xml: body.xml,
  saveReason: "manual",
});

if (svg) {
  const env = readServerEnv();
  const preview = writeSvgPreview({ dataDir: env.dataDir, diagramId, versionId: version.id, svg });
  repo.updateVersionPreview({ userId: user.id, diagramId, versionId: version.id, svgPreviewPath: preview.publicPath });
}
```

Also return the preview path:

```ts
return NextResponse.json({ ...version, svgPreviewPath: svg ? preview.publicPath : null }, { status: 201 });
```

- [ ] **Step 6: Wire editor save to include preview when available**

After real draw.io assets are available, update `EditorShell` so manual save first requests SVG export, then posts:

```ts
body: JSON.stringify({ xml: latestXmlRef.current, svg: latestSvgRef.current ?? undefined }),
```

If SVG export fails or times out, continue saving XML without `svg`. Manual save must not fail only because preview generation failed.

- [ ] **Step 7: Run tests**

Run:

```bash
pnpm test tests/diagram-export.test.ts tests/diagram-api.test.ts
pnpm typecheck
```

Expected: all pass.

- [ ] **Step 8: Commit**

```bash
git add src/lib/diagrams/preview-storage.ts src/lib/diagrams/repository.ts src/app/api/diagrams/'[diagramId]'/versions/route.ts src/components/editor/editor-shell.tsx tests/diagram-export.test.ts tests/diagram-api.test.ts
git commit -m "feat: store svg previews for versions"
```

---

### Task 8: Editor Tooling Polish

**Files:**
- Modify: `src/components/editor/version-history.tsx`
- Modify: `src/components/editor/editor-shell.tsx`
- Test: `tests/editor-shell.test.tsx`

- [ ] **Step 1: Write failing restore confirmation test**

Add to `tests/editor-shell.test.tsx`:

```tsx
it("uses explicit restore confirmation copy", async () => {
  const confirmMock = vi.fn(() => false);
  vi.stubGlobal("confirm", confirmMock);

  render(
    <EditorShell
      currentVersionCreatedAt="2026-05-25T10:00:00.000Z"
      diagramId="d1"
      title="系统架构图"
      initialXml="<mxfile></mxfile>"
      versions={[{ id: "v1", versionNumber: 1, saveReason: "manual", createdAt: "2026-05-25T10:00:00.000Z" }]}
      draft={null}
    />,
  );

  fireEvent.click(screen.getByRole("button", { name: "打开图表工具" }));
  fireEvent.click(screen.getByRole("button", { name: "恢复为新版本" }));

  expect(confirmMock).toHaveBeenCalledWith("恢复这个版本？会基于该版本创建一个新版本，不会覆盖当前历史。");
});
```

- [ ] **Step 2: Run test to verify failure**

Run:

```bash
pnpm test tests/editor-shell.test.tsx
```

Expected: FAIL because the confirmation copy is currently shorter.

- [ ] **Step 3: Update restore confirmation**

Modify `src/components/editor/version-history.tsx`:

```ts
if (!window.confirm("恢复这个版本？会基于该版本创建一个新版本，不会覆盖当前历史。")) return;
```

- [ ] **Step 4: Add editor delete entry only if Task 3 delete UI is stable**

If diagram deletion from library works, add a low-frequency delete action in editor tools as required by UI design. Use the same confirmation copy and `DELETE /api/diagrams/${diagramId}` call, then `router.push("/diagrams")` on success.

- [ ] **Step 5: Run tests**

Run:

```bash
pnpm test tests/editor-shell.test.tsx
pnpm typecheck
```

Expected: all pass.

- [ ] **Step 6: Commit**

```bash
git add src/components/editor/version-history.tsx src/components/editor/editor-shell.tsx tests/editor-shell.test.tsx
git commit -m "fix: clarify editor restore flow"
```

---

### Task 9: Final Verification And Documentation Sync

**Files:**
- Modify if needed: `README.md`
- Modify if needed: `AGENTS.md`
- Modify if needed: `docs/README.md`
- Modify if needed: `docs/reference/drawio-integration.md`
- Modify if needed: `docs/reference/data-and-storage.md`

- [ ] **Step 1: Run full automated verification**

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
No ESLint warnings or errors
Found 0 errors
All Vitest tests pass
Next build succeeds
git diff --check has no output
```

- [ ] **Step 2: Run E2E**

Run:

```bash
E2E_AUTH_BYPASS=1 E2E_USE_SYSTEM_CHROME=1 pnpm e2e
```

Expected: library and editor smoke tests pass on desktop and mobile projects.

- [ ] **Step 3: Manual browser verification**

Verify these flows in browser:

```text
1. Logged-out /diagrams redirects to /login.
2. Login with Supabase email/password reaches /diagrams.
3. Search by title filters diagrams.
4. Search with no result shows "没有匹配的图表" and clear action.
5. Empty state can create blank diagram.
6. Empty state can open import flow.
7. New menu can create blank diagram.
8. New menu can import .drawio or .xml.
9. Card body opens editor.
10. Card more menu deletes with confirmation.
11. User menu shows account and can logout.
12. Editor autosaves draft.
13. Manual "保存版本" creates a version.
14. Newer draft prompts for continue/discard.
15. Version restore creates a new version.
16. XML export downloads.
17. SVG export downloads after real draw.io assets are vendored.
18. Real draw.io iframe loads, edits, sends save/autosave/export messages.
```

- [ ] **Step 4: Sync docs**

Update docs to match actual state. Required statements:

```text
- If real draw.io assets are not vendored, say so plainly and do not claim editor MVP complete.
- If preview generation is implemented, document preview storage path and failure behavior.
- If user menu and delete UI are implemented, remove stale notes that they are missing.
```

- [ ] **Step 5: Commit docs**

```bash
git add README.md AGENTS.md docs/README.md docs/reference/drawio-integration.md docs/reference/data-and-storage.md
git commit -m "docs: sync mvp gap completion"
```

---

## Self-Review

- Spec coverage: This plan maps to the remaining confirmed MVP gaps: library search, deletion, user menu, empty-state import, draft conflict handling, real draw.io assets, preview generation, restore copy, and final verification.
- Placeholders: The only conditional step is real draw.io asset source confirmation. That is intentionally a blocker because the repo must not invent or commit unknown third-party assets.
- Type consistency: New props are named `query`, `currentVersionCreatedAt`, `diagramId`, `title`, and match the existing component and repository naming style.
- Out of scope preserved: no sharing, collaboration, folders, tags, sort switching, batch operations, library-card export, version diff, AI, template marketplace, or draw.io componentization.
