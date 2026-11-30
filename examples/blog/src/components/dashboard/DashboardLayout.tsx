import { Button } from "@heybejs/ui";
import { Link, Outlet, useNavigate } from "@tanstack/react-router";
import {
  FileText,
  LogOut,
  MessageSquare,
  Tags,
  User,
  type LucideIcon,
} from "lucide-react";
import { useAuthRecord } from "../../lib/auth";
import { heybe } from "../../lib/heybe";

const links: { to: string; label: string; icon: LucideIcon }[] = [
  { to: "/dashboard/posts", label: "Posts", icon: FileText },
  { to: "/dashboard/categories", label: "Categories", icon: Tags },
  { to: "/dashboard/comments", label: "Comments", icon: MessageSquare },
  { to: "/dashboard/profile", label: "Profile", icon: User },
];

export function DashboardLayout() {
  const navigate = useNavigate();
  const user = useAuthRecord();

  const signOut = async () => {
    heybe.authStore.clear();
    await navigate({ to: "/auth/login" });
  };

  return (
    <div className="flex min-h-dvh">
      <aside className="flex w-56 shrink-0 flex-col gap-4 border-r border-line bg-glass p-3">
        <Link to="/" className="px-2.5 py-1.5 text-base font-semibold">
          Heybe Blog
        </Link>
        <nav className="flex flex-1 flex-col gap-1">
          {links.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex items-center gap-2 rounded-control px-2.5 py-1.5 text-muted hover:bg-hover hover:text-text"
              activeProps={{ className: "bg-hover font-medium text-text" }}
            >
              <Icon size={15} strokeWidth={1.75} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-col gap-2">
          <p className="truncate px-2.5 text-xs text-muted">
            {String(user?.name || user?.email || "")}
          </p>
          <Button
            variant="ghost"
            icon={<LogOut size={15} strokeWidth={1.75} />}
            onClick={signOut}
          >
            Sign out
          </Button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-6">
        <Outlet />
      </main>
    </div>
  );
}
