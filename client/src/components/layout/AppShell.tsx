import { Link, NavLink, Outlet } from "react-router-dom";
import {
  LogOut,
  Library,
  GitCompareArrows,
  Search,
  ClipboardList,
  Bookmark,
  FileStack,
  LayoutDashboard,
  Radar,
  FolderKanban,
  History,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import { useAuth } from "../../features/auth/AuthContext";
import { Button } from "../ui/Button";
import { cn } from "../../lib/cn";

const links = [
  { to: "/app", end: true, label: "Dashboard", icon: LayoutDashboard },
  { to: "/app/library", label: "Library", icon: Library },
  { to: "/app/collections", label: "Collections", icon: FolderKanban },
  { to: "/app/search", label: "Search", icon: Search },
  { to: "/app/intelligence", label: "Intelligence", icon: Radar },
  { to: "/app/playbooks", label: "Playbooks", icon: ClipboardList },
  { to: "/app/compare", label: "Compare", icon: GitCompareArrows },
  { to: "/app/bookmarks", label: "Bookmarks", icon: Bookmark },
  { to: "/app/evidence", label: "Evidence", icon: FileStack },
  { to: "/app/activity", label: "Activity", icon: History },
] as const;

export function AppShell() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-ink-800/10 bg-foam-50/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <BrandMark to="/app" />
            <div className="flex items-center gap-3">
              <span className="hidden text-sm text-ink-700/70 sm:inline">{user?.name}</span>
              <Button variant="ghost" onClick={logout} aria-label="Log out">
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <nav className="flex gap-1 overflow-x-auto pb-1">
            {links.map(({ to, label, icon: Icon, ...rest }) => (
              <NavLink
                key={to}
                to={to}
                end={"end" in rest ? rest.end : false}
                className={({ isActive }) =>
                  cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition sm:text-sm",
                    isActive ? "bg-ink-900 text-foam-50" : "text-ink-700 hover:bg-ink-900/5",
                  )
                }
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
      <footer className="mx-auto max-w-6xl px-4 pb-10 text-center text-xs text-ink-700/50 sm:px-6">
        Private RAG workspace · intelligence hubs · evidence ·{" "}
        <Link to="/" className="underline-offset-2 hover:underline">
          DocuMind AI
        </Link>
      </footer>
    </div>
  );
}
