import { Link, NavLink, Outlet } from "react-router-dom";
import { LogOut, Library, GitCompareArrows } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { useAuth } from "../../features/auth/AuthContext";
import { Button } from "../ui/Button";
import { cn } from "../../lib/cn";

export function AppShell() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-ink-800/10 bg-foam-50/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <BrandMark to="/app" />
          <nav className="flex items-center gap-2">
            <NavLink
              to="/app"
              end
              className={({ isActive }) =>
                cn(
                  "inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition",
                  isActive ? "bg-ink-900 text-foam-50" : "text-ink-700 hover:bg-ink-900/5",
                )
              }
            >
              <Library className="h-4 w-4" />
              Library
            </NavLink>
            <NavLink
              to="/app/compare"
              className={({ isActive }) =>
                cn(
                  "inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition",
                  isActive ? "bg-ink-900 text-foam-50" : "text-ink-700 hover:bg-ink-900/5",
                )
              }
            >
              <GitCompareArrows className="h-4 w-4" />
              Compare
            </NavLink>
            <div className="hidden items-center gap-3 sm:flex">
              <span className="text-sm text-ink-700/70">{user?.name}</span>
              <Button variant="ghost" onClick={logout} aria-label="Log out">
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
      <footer className="mx-auto max-w-6xl px-4 pb-10 text-center text-xs text-ink-700/50 sm:px-6">
        Private document RAG · citations · confidence ·{" "}
        <Link to="/" className="underline-offset-2 hover:underline">
          DocuMind AI
        </Link>
      </footer>
    </div>
  );
}
