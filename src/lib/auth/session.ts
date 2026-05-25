import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/auth/supabase-server";

export type AuthenticatedUser = {
  id: string;
  email: string | null;
};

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

export async function requireAuthenticatedUser(): Promise<AuthenticatedUser> {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}
