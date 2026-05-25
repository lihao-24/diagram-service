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
        <a className="brand" href="/diagrams">
          diagram-service
        </a>
        <button className="user-menu-button" aria-label="用户菜单" type="button">
          {initial}
        </button>
      </header>
      {children}
    </div>
  );
}
