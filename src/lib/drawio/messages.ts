export type DrawioEvent =
  | "init"
  | "load"
  | "save"
  | "autosave"
  | "export"
  | "exit";

export type DrawioMessage =
  | { event: "init" }
  | { event: "load" }
  | { event: "save"; xml: string }
  | { event: "autosave"; xml: string }
  | { event: "export"; data: string; format: "svg" }
  | { event: "export"; format: "xml"; xml: string }
  | { event: "exit" };

const knownEvents = new Set<string>([
  "init",
  "load",
  "save",
  "autosave",
  "export",
  "exit",
]);

export function isDrawioMessage(value: unknown): value is DrawioMessage {
  if (!value || typeof value !== "object") return false;

  const message = value as { data?: unknown; event?: unknown; format?: unknown; xml?: unknown };
  if (typeof message.event !== "string" || !knownEvents.has(message.event)) {
    return false;
  }

  switch (message.event) {
    case "init":
    case "load":
    case "exit":
      return true;
    case "save":
    case "autosave":
      return typeof message.xml === "string";
    case "export":
      return message.format === "svg"
        ? typeof message.data === "string"
        : message.format === "xml" && typeof message.xml === "string";
  }

  return false;
}

export function parseDrawioMessage(value: unknown): DrawioMessage | null {
  if (isDrawioMessage(value)) return value;

  if (typeof value !== "string") return null;

  try {
    const parsed = JSON.parse(value) as unknown;
    return isDrawioMessage(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function isAllowedDrawioOrigin(origin: string, appOrigin: string) {
  return origin === appOrigin;
}
