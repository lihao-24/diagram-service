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
