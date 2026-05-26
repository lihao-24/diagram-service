import type { ReactNode } from "react";
import Link from "next/link";
import { UserMenu } from "@/components/app/user-menu";

type AppShellProps = {
  userEmail: string | null;
  children: ReactNode;
};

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
