import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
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
  Megaphone,
  MoreHorizontal,
  Coins,
  Shield,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import { useAuth } from "../../features/auth/AuthContext";
import { Button } from "../ui/Button";
import { UserAvatar } from "../ui/UserAvatar";
import { cn } from "../../lib/cn";

/** Core path people use daily — keep the bar short so features don’t overwhelm. */
const primaryLinks = [
  { to: "/app", end: true, label: "Home", icon: LayoutDashboard },
  { to: "/app/library", label: "Library", icon: Library },
  { to: "/app/search", label: "Search", icon: Search },
  { to: "/app/playbooks", label: "Playbooks", icon: ClipboardList },
  { to: "/app/compare", label: "Compare", icon: GitCompareArrows },
  { to: "/app/campaigns", label: "Campaigns", icon: Megaphone },
] as const;

/** Secondary tools — available, but not competing for attention in the main bar. */
const moreLinks = [
  { to: "/app/collections", label: "Collections", icon: FolderKanban },
  { to: "/app/intelligence", label: "Intelligence", icon: Radar },
  { to: "/app/evidence", label: "Evidence", icon: FileStack },
  { to: "/app/bookmarks", label: "Bookmarks", icon: Bookmark },
  { to: "/app/activity", label: "Activity", icon: History },
] as const;

function navClass(isActive: boolean) {
  return cn(
    "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold sm:py-1.5 sm:text-sm",
    "transition duration-150 ease-out",
    isActive
      ? "bg-ink-900 text-foam-50 shadow-sm"
      : "text-ink-700 hover:bg-ink-900/5 hover:text-ink-950",
  );
}

export function AppShell() {
  const { user, logout, refreshUser } = useAuth();
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, right: 0 });
  const moreRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const moreBtnRef = useRef<HTMLButtonElement>(null);

  const moreActive = moreLinks.some((l) => location.pathname.startsWith(l.to));

  useEffect(() => {
    setMoreOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    void refreshUser().catch(() => undefined);
  }, [location.pathname, refreshUser]);

  useLayoutEffect(() => {
    if (!moreOpen || !moreBtnRef.current) return;
    const rect = moreBtnRef.current.getBoundingClientRect();
    setMenuPos({
      top: rect.bottom + 8,
      right: Math.max(8, window.innerWidth - rect.right),
    });
  }, [moreOpen]);

  useEffect(() => {
    if (!moreOpen) return;
    function onDocClick(e: MouseEvent) {
      const target = e.target as Node;
      if (moreRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setMoreOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMoreOpen(false);
    }
    function onReposition() {
      if (!moreBtnRef.current) return;
      const rect = moreBtnRef.current.getBoundingClientRect();
      setMenuPos({
        top: rect.bottom + 8,
        right: Math.max(8, window.innerWidth - rect.right),
      });
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [moreOpen]);

  function onLogout() {
    logout();
    try {
      sessionStorage.removeItem("documind_welcomed");
    } catch {
      // ignore
    }
  }

  const moreMenu =
    moreOpen && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{ top: menuPos.top, right: menuPos.right }}
            className="fixed z-[200] w-52 overflow-hidden rounded-2xl border border-ink-800/10 bg-foam-50 p-1.5 shadow-soft"
          >
            <p className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-700/45">
              More tools
            </p>
            {moreLinks.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                role="menuitem"
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-semibold transition duration-150",
                    isActive
                      ? "bg-ink-900 text-foam-50"
                      : "text-ink-800 hover:bg-tide-500/10 hover:text-tide-700",
                  )
                }
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                {label}
              </NavLink>
            ))}
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 overflow-visible border-b border-ink-800/10 bg-foam-50/85 shadow-[0_1px_0_0_rgba(15,148,140,0.06)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <BrandMark to="/app" />
            <div className="flex items-center gap-2 sm:gap-3">
              {user?.role === "ADMIN" ? (
                <Link
                  to="/app/admin"
                  className="inline-flex items-center gap-1.5 rounded-full border border-ink-800/10 bg-ink-900 px-2.5 py-1 text-xs font-semibold text-foam-50 transition duration-150 hover:bg-ink-800"
                  title="Admin users"
                >
                  <Shield className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Admin</span>
                </Link>
              ) : null}
              <Link
                to="/app/billing"
                className="inline-flex items-center gap-1.5 rounded-full border border-ink-800/10 bg-white/70 px-2.5 py-1 text-xs font-semibold text-ink-800 transition duration-150 hover:border-tide-500/35 hover:bg-white"
                title="Billing & credits"
              >
                <Coins className="h-3.5 w-3.5 text-tide-600" />
                <span className="tabular-nums">{user?.creditBalance ?? 0}</span>
                <span className="hidden text-ink-700/45 sm:inline">· {user?.plan || "BASIC"}</span>
              </Link>
              <Link
                to="/app/profile"
                className="inline-flex items-center gap-2 rounded-full border border-ink-800/10 bg-white/70 py-1 pl-1 pr-1 transition duration-150 hover:border-tide-500/30 hover:bg-white sm:pr-3"
                title="Edit profile"
              >
                <UserAvatar name={user?.name} avatarUrl={user?.avatarUrl} size="sm" />
                <span className="hidden max-w-[10rem] truncate text-sm font-medium text-ink-800 sm:inline">
                  {user?.name}
                </span>
              </Link>
              <Button variant="ghost" onClick={onLogout} aria-label="Log out" title="Log out">
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
          {/*
            Keep overflow scrolling on the primary links only.
            More menu is portaled to document.body so page actions (e.g. Upload PDF)
            cannot paint over it.
          */}
          <nav className="flex items-center gap-1 pb-1" aria-label="Primary">
            <div className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto overscroll-x-contain [-ms-overflow-style:none] [scrollbar-width:none] sm:gap-1 [&::-webkit-scrollbar]:hidden">
              {primaryLinks.map(({ to, label, icon: Icon, ...rest }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={"end" in rest ? rest.end : false}
                  title={label}
                  aria-label={label}
                  className={({ isActive }) => navClass(isActive)}
                >
                  <Icon className="h-4 w-4 shrink-0 sm:h-3.5 sm:w-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </NavLink>
              ))}
            </div>

            <div className="relative shrink-0" ref={moreRef}>
              <button
                ref={moreBtnRef}
                type="button"
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                aria-label="More"
                title="More"
                onClick={() => setMoreOpen((v) => !v)}
                className={navClass(moreActive || moreOpen)}
              >
                <MoreHorizontal className="h-4 w-4 shrink-0 sm:h-3.5 sm:w-3.5" />
                <span className="hidden sm:inline">More</span>
              </button>
            </div>
          </nav>
        </div>
      </header>
      {moreMenu}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
      <footer className="mx-auto max-w-6xl px-4 pb-10 text-center text-xs text-ink-700/50 sm:px-6">
        Private RAG · diligence · grounded campaigns ·{" "}
        <Link to="/" className="link-quiet">
          DocuMind AI
        </Link>
      </footer>
    </div>
  );
}
