import { Brand } from "@/components/app/app-shell";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { redirect } from "next/navigation";

type LoginPageProps = {
  searchParams?: Promise<{
    error?: string;
    redirectTo?: string;
  }>;
};

function errorMessage(error: string | undefined) {
  if (error === "invalid_credentials") return "邮箱或密码不正确，请检查后重试。";
  if (error === "auth_failed") return "登录失败，请稍后再试。";
  return null;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const user = await getAuthenticatedUser();
  if (user) {
    redirect("/diagrams");
  }
  const params = await searchParams;
  const redirectTo = params?.redirectTo ?? "/diagrams";
  const error = errorMessage(params?.error);

  return (
    <main className="auth-page">
      <header className="auth-topbar">
        <Brand />
      </header>
      <section className="auth-panel">
        <p className="eyebrow">diagram-service</p>
        <h1>登录后管理你的图表</h1>
        <form className="auth-form" action="/auth/sign-in" method="post">
          <input name="redirectTo" type="hidden" value={redirectTo} />
          <label className="auth-field">
            <span>邮箱地址</span>
            <input autoComplete="email" name="email" type="email" placeholder="you@example.com" required />
          </label>
          <label className="auth-field">
            <span>密码</span>
            <input autoComplete="current-password" name="password" type="password" required />
          </label>
          {error ? <p className="auth-message auth-message--error">{error}</p> : null}
          <div className="auth-actions">
            <button className="ui-button ui-button--primary" type="submit">
              登录
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
