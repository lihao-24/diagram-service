import path from "node:path";

// Applied only to application source. Normalize relative imports and the tsconfig @/ alias alike.
export default {
  meta: { type: "problem", schema: [] },
  create(context) {
    const file = path.relative(context.cwd, context.filename).split(path.sep).join("/");
    const inDb = file.startsWith("src/lib/db/");
    const entry = file.startsWith("src/components/") || file.startsWith("src/app/");
    const program = context.sourceCode.ast;
    const client = program.body.some((node) => node.directive === "use client");

    function checkImport(node, source) {
      const spec = source?.value;
      if (typeof spec !== "string") return;
      const target = spec.startsWith(".") ? path.posix.join(path.posix.dirname(file), spec) : spec.replace(/^@\//, "src/");
      const db = /^src\/lib\/db(?:\/|$)/.test(target);
      const driver = /^(better-sqlite3|sqlite3|sqlite|node:sqlite)(\/|$)/.test(spec);
      const serverModule = db || /^src\/lib\/(auth(?:\/|$)|diagrams\/repository(?:\.|$))/.test(target);
      if ((!inDb && driver) || (entry && db) || (client && serverModule)) {
        context.report({ node, message: "Use the server diagram repository for persistence and keep server modules out of client components." });
      }
    }

    function checkSql(node, text) {
      if (inDb || typeof text !== "string") return;
      if (/^\s*(?:select\s+(?:[\s\S]+?\s+from\b|\d+\b)|insert\s+(?:or\s+\w+\s+)?into\b|replace\s+into\b|update\s+\S+\s+set\b|delete\s+from\b|(?:create|drop|alter)\s+(?:unique\s+)?(?:table|index|trigger|view)\b|pragma\s+\w+|with\s+\w+\s+as\s*\()/i.test(text)) {
        context.report({ node, message: "Keep SQL in src/lib/db/." });
      }
    }

    return {
      ImportDeclaration: (node) => checkImport(node, node.source),
      ExportNamedDeclaration: (node) => checkImport(node, node.source),
      ExportAllDeclaration: (node) => checkImport(node, node.source),
      ImportExpression: (node) => checkImport(node, node.source),
      CallExpression(node) {
        if (node.callee.name === "require") checkImport(node, node.arguments[0]);
        if (!inDb && node.callee.type === "MemberExpression" && ["prepare", "pragma"].includes(node.callee.property.name)) {
          context.report({ node, message: "Keep SQLite statements in src/lib/db/." });
        }
      },
      Literal: (node) => checkSql(node, node.value),
      TemplateLiteral: (node) => checkSql(node, node.quasis.map((part) => part.value.raw).join("?")),
    };
  },
};
