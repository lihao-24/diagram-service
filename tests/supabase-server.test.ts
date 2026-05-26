import { describe, expect, it, vi } from "vitest";

const createServerClient = vi.fn();
const cookies = vi.fn();

vi.mock("@supabase/ssr", () => ({
  createServerClient,
}));

vi.mock("next/headers", () => ({
  cookies,
}));

describe("createSupabaseServerClient", () => {
  it("ignores cookie writes when called from a server component", async () => {
    vi.resetModules();
    createServerClient.mockReset();
    cookies.mockReset();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
    vi.stubEnv("DIAGRAM_DATA_DIR", "/tmp/diagram-service");

    const cookieStore = {
      getAll: vi.fn(() => []),
      set: vi.fn(() => {
        throw new Error("Cookies can only be modified in a Server Action or Route Handler.");
      }),
    };
    cookies.mockResolvedValue(cookieStore);

    createServerClient.mockImplementation((url, key, options) => {
      options.cookies.setAll([{ name: "sb-refresh", value: "token", options: { path: "/" } }]);
      return { url, key };
    });

    const { createSupabaseServerClient } = await import("@/lib/auth/supabase-server");

    await expect(createSupabaseServerClient()).resolves.toEqual({
      url: "https://example.supabase.co",
      key: "anon",
    });
    vi.unstubAllEnvs();
  });
});
