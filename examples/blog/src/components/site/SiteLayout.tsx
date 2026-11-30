import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useAuthRecord } from "../../lib/auth";

export function SiteLayout({ children }: { children: ReactNode }) {
  const user = useAuthRecord();
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line bg-glass">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Link to="/" className="text-base font-semibold">
            Heybe Blog
          </Link>
          {user ? (
            <Link to="/dashboard" className="text-accent-text underline">
              Dashboard
            </Link>
          ) : (
            <Link to="/auth/login" className="text-accent-text underline">
              Sign in
            </Link>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">{children}</main>
    </div>
  );
}
