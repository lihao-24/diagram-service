import type { ReactNode } from "react";
import Link from "next/link";

type AppShellProps = {
  userEmail: string | null;
  children: ReactNode;
};

export function AppShell({ userEmail, children }: AppShellProps) {
  const initial = userEmail?.slice(0, 1).toUpperCase() ?? "U";

  return (
    <div className="app-shell">
      <header className="global-topbar">
        <Link className="brand" href="/diagrams">
          diagram-service
        </Link>
        <form action="/auth/logout" method="post">
          <button className="user-menu-button" aria-label="退出登录" title="退出登录" type="submit">
            {initial}
          </button>
        </form>
      </header>
      {children}
    </div>
  );
}
