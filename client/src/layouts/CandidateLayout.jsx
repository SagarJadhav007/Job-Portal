import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { needsOnboarding } from "../lib/authRedirect.js";
import { cn } from "@/lib/utils";

export default function CandidateLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const setup = user && needsOnboarding(user);

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-6xl border-x border-border/40 px-4 sm:px-6">
        <header className="flex flex-col gap-4 border-b border-border/60 py-4 sm:flex-row sm:items-center sm:justify-between">
          <NavLink
            to="/c"
            end
            className="text-lg font-bold tracking-tight text-foreground no-underline hover:no-underline"
          >
            <span className="text-teal-400">●</span> Candidate
          </NavLink>
          <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-medium">
            <NavLink
              to="/c"
              end
              className={({ isActive }) =>
                cn(
                  "text-muted-foreground no-underline hover:text-foreground",
                  isActive && "text-foreground"
                )
              }
            >
              Home
            </NavLink>
            <NavLink
              to="/c/profile"
              className={({ isActive }) =>
                cn(
                  "text-muted-foreground no-underline hover:text-foreground",
                  isActive && "text-foreground"
                )
              }
            >
              Profile & resume
            </NavLink>
            <NavLink
              to="/c/resume-analyzer"
              className={({ isActive }) =>
                cn(
                  "text-muted-foreground no-underline hover:text-foreground",
                  isActive && "text-foreground"
                )
              }
            >
              Resume analyzer
            </NavLink>
            <NavLink
              to="/c/jobs"
              className={({ isActive }) =>
                cn(
                  "text-muted-foreground no-underline hover:text-foreground",
                  isActive && "text-foreground"
                )
              }
            >
              Open jobs
            </NavLink>
            <NavLink
              to="/c/applications"
              className={({ isActive }) =>
                cn(
                  "text-muted-foreground no-underline hover:text-foreground",
                  isActive && "text-foreground"
                )
              }
            >
              Applications
            </NavLink>
            {setup && (
              <NavLink
                to="/c/onboarding"
                className={({ isActive }) =>
                  cn(
                    "rounded-md bg-teal-500/15 px-2 py-1 text-teal-400 no-underline hover:text-teal-300",
                    isActive && "ring-1 ring-teal-500/50"
                  )
                }
              >
                Finish setup
              </NavLink>
            )}
            <button
              type="button"
              className="rounded-md border border-border bg-transparent px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground"
              onClick={toggleTheme}
            >
              {theme === "light" ? "Dark mode" : "Light mode"}
            </button>
            <span className="hidden text-muted-foreground sm:inline">{user?.email}</span>
            <button
              type="button"
              className="rounded-md border border-border bg-transparent px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground"
              onClick={logout}
            >
              Log out
            </button>
          </nav>
        </header>
        <div className="border-l-2 border-teal-500/40 py-8 pl-4 sm:pl-6">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
