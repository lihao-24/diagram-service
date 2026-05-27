import type { ReactNode } from "react";
import Link from "next/link";
import { UserMenu } from "@/components/app/user-menu";

type AppShellProps = {
  userEmail: string | null;
  children: ReactNode;
};

type BrandProps = {
  href?: string;
};

function BrandContent() {
  return (
    <>
      <svg className="brand__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <rect className="brand__tile brand__tile--primary" x="3" y="4" width="8" height="6" rx="1.5" />
        <rect className="brand__tile brand__tile--secondary" x="13" y="14" width="8" height="6" rx="1.5" />
        <path className="brand__connector" d="M11 7h3.5a2.5 2.5 0 0 1 2.5 2.5V14" />
      </svg>
      <span>diagram-service</span>
    </>
  );
}

export function Brand({ href }: BrandProps) {
  if (href) {
    return (
      <Link className="brand" href={href}>
        <BrandContent />
      </Link>
    );
  }

  return (
    <span className="brand">
      <BrandContent />
    </span>
  );
}

export function AppShell({ userEmail, children }: AppShellProps) {
  return (
    <div className="app-shell">
      <header className="global-topbar">
        <Brand href="/diagrams" />
        <UserMenu userEmail={userEmail} />
      </header>
      {children}
    </div>
  );
}
