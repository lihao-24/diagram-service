import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import dockerignore from "@balena/dockerignore";
import { ESLint } from "eslint";
import MarkdownIt from "markdown-it";

const read = (file) => readFileSync(file, "utf8");
const tracked = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean);
const secretPaths = [".env", ".env.local", "env/prod.env", "env/local.env", "env/probe.env", "previews/probe.svg"];
const publicPaths = [".env.example", "env/prod.env.example", "env/local.env.example", "src/app/api/diagrams/[diagramId]/previews/new/route.ts"];

test("Git ignores local config and runtime previews, while source and templates remain trackable", () => {
  const paths = [...secretPaths, ...publicPaths];
  const ignored = execFileSync("git", ["-c", "core.excludesFile=/dev/null", "check-ignore", "--no-index", "-z", "--stdin"], {
    input: paths.join("\0") + "\0", encoding: "utf8",
  }).split("\0").filter(Boolean);
  assert.deepEqual(ignored.sort(), [...secretPaths].sort());
  assert.ok(!tracked.some((name) => /^env\/[^/]+\.env$|^\.env(?:$|\.(?!example$))|^previews\//.test(name)), "Private runtime files must stay untracked");
});

test("Docker context excludes private sentinel contents and includes templates and route source", () => {
  const rules = dockerignore().add(read(existsSync("Dockerfile.dockerignore") ? "Dockerfile.dockerignore" : ".dockerignore"));
  const fixtures = Object.fromEntries([
    ...secretPaths.map((file) => [file, "PRIVATE_BUILD_SENTINEL"]),
    ...publicPaths.map((file) => [file, "PUBLIC_BUILD_SENTINEL"]),
  ]);
  const copied = rules.filter(Object.keys(fixtures));
  assert.deepEqual(copied.sort(), [...publicPaths].sort());
  assert.ok(!copied.some((file) => fixtures[file] === "PRIVATE_BUILD_SENTINEL"));
});

test("tracked environment templates contain only the approved placeholder values", () => {
  const samples = tracked.filter((p) => /(?:^|\/)\.env\.example$|^env\/[^/]+\.example$/.test(p));
  for (const name of publicPaths.filter((p) => p.endsWith(".example"))) assert.ok(samples.includes(name), name);
  for (const name of samples) {
    const expected = ["NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co", "NEXT_PUBLIC_SUPABASE_ANON_KEY=replace-me",
      `DIAGRAM_DATA_DIR=${name === "env/local.env.example" ? "/Users/hao/Desktop/lihao-data/diagram-service" : "/app/data"}`];
    const lines = read(name).split(/\r?\n/).map((s) => s.trim()).filter((s) => s && !s.startsWith("#"));
    assert.ok(lines.length === expected.length && expected.every((s) => lines.includes(s)), `Unexpected template contents in ${name}`);
  }
});

const md = new MarkdownIt();
function missingLinks(file, content) {
  const missing = [];
  for (const token of md.parse(content, {})) {
    for (const child of token.children ?? []) {
      const dest = child.type === "link_open" ? child.attrGet("href") : child.type === "image" ? child.attrGet("src") : null;
      if (dest && !/^(?:[a-z][a-z\d+.-]*:|\/|#)/i.test(dest)) {
        const target = decodeURIComponent(dest.split(/[?#]/)[0]);
        if (target && !existsSync(path.resolve(path.dirname(file), target))) missing.push(dest);
      }
      // Existing project references also use backticked .md paths (some are repo-root relative).
      if (child.type === "code_inline" && /^[\w./-]+\.md$/.test(child.content)) {
        const ref = child.content;
        if (file === "docs/README.md" && ref === "reference/auth-and-security.md") continue; // explicitly proposed future doc
        if (!existsSync(path.resolve(path.dirname(file), ref)) && !existsSync(ref)) missing.push(ref);
      }
    }
  }
  return missing;
}

test("current first-party Markdown has resolvable relative file links", () => {
  for (const file of tracked.filter((p) => p.endsWith(".md") && !p.startsWith("public/drawio/") && !p.startsWith("docs/superpowers/"))) {
    assert.deepEqual(missingLinks(file, read(file)), [], file);
  }
});

test("link check catches broken inline and reference links and ignores fenced examples", () => {
  assert.deepEqual(missingLinks("README.md", "[ok](./package.json) [bad][x]\n\n[x]: ./missing.md\n\n```\n[ignore](oops)\n```\n\n![image](absent.svg)"), ["./missing.md", "absent.svg"]);
});

test("the configured ESLint boundary rejects illegal imports and SQL but permits domain and server APIs", async () => {
  const eslint = new ESLint();
  const cases = [
    ["src/components/example.tsx", 'import db from "better-sqlite3"', true],
    ["src/app/api/example/route.ts", 'import { getDatabase } from "../../../lib/db/connection"', true],
    ["src/components/example.tsx", '"use client"; export * from "../lib/auth/session"', true],
    ["src/components/example.tsx", '"use client"; import("@/lib/diagrams/repository")', true],
    ["src/app/api/example/route.ts", 'const sql = `UPDATE diagrams SET title = ${1}`', true],
    ["src/lib/db/example.ts", 'const sql = "SELECT * FROM diagrams";', false],
    ["src/app/api/example/route.ts", 'import { getDiagramRepository } from "@/lib/diagrams/repository"', false],
    ["src/components/example.tsx", '"use client"; import type { DiagramVersion } from "@/lib/diagrams/types"', false],
  ];
  for (const [filePath, code, violates] of cases) {
    const [result] = await eslint.lintText(code, { filePath });
    assert.equal(result.fatalErrorCount, 0);
    assert.equal(result.messages.some((m) => m.ruleId === "architecture/boundaries"), violates, `${filePath} ${code}`);
  }
});
