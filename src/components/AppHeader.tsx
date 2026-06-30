import React, { useState } from "react";
import {
  Sun,
  Moon,
  LogIn,
  LogOut,
  Shield,
  Award,
  Map,
  BarChart3,
  Users,
  ToggleLeft,
  ToggleRight,
  Menu,
  X,
} from "lucide-react";
import { Logo } from "./Logo";

interface AppHeaderProps {
  user: any;
  userRole: "citizen" | "admin";
  setUserRole: (role: "citizen" | "admin") => void;
  page: string;
  setPage: (page: "home" | "dashboard" | "leaderboard" | "admin") => void;
  theme: "light" | "dark";
  toggleTheme: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  user,
  userRole,
  setUserRole,
  page,
  setPage,
  theme,
  toggleTheme,
  onSignIn,
  onSignOut,
}) => {
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);
  const [showMobileNav, setShowMobileNav] = useState(false);

  return (
    <header className="app-header relative">
      {/* Brand Logo */}
      <div
        className="flex items-center gap-3 cursor-pointer"
        onClick={() => setPage("home")}
      >
        <Logo className="w-10 h-10 shrink-0" />
        <div>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[var(--text-primary)]">
            FixMyCity
          </h1>
          <p className="hidden sm:block text-[10px] text-[var(--text-muted)] font-mono tracking-wider uppercase">
            Civic Intelligence Platform
          </p>
        </div>
      </div>

      {/* Tabs / Navigation - Desktop */}
      <nav className="nav-pills">
        <button
          onClick={() => setPage("home")}
          className={`nav-pill ${page === "home" ? "nav-pill--active" : ""}`}
        >
          Map View
        </button>

        <button
          onClick={() => setPage("dashboard")}
          className={`nav-pill ${page === "dashboard" ? "nav-pill--active" : ""}`}
        >
          Dashboard
        </button>

        <button
          onClick={() => setPage("leaderboard")}
          className={`nav-pill ${page === "leaderboard" ? "nav-pill--active" : ""}`}
        >
          Leaderboard
        </button>

        {userRole === "admin" && (
          <button
            onClick={() => setPage("admin")}
            className={`nav-pill ${page === "admin" ? "nav-pill--active" : ""}`}
          >
            Admin Queue
          </button>
        )}
      </nav>

      {/* Settings, Auth & Developer Role Options */}
      <div className="flex items-center gap-2 sm:gap-3 w-auto justify-end">
        {/* Mobile Nav Toggle */}
        <button
          onClick={() => setShowMobileNav(!showMobileNav)}
          className="nav-hamburger w-9 h-9 rounded-full bg-[var(--bg-sunken)] hover:bg-[var(--bg-elevated-hover)] flex items-center justify-center transition-colors text-[var(--text-secondary)]"
          aria-label="Toggle navigation"
        >
          {showMobileNav ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        {/* Mobile Navigation Dropdown */}
        {showMobileNav && (
          <nav className="nav-pills nav-pills--mobile">
            <button
              onClick={() => {
                setPage("home");
                setShowMobileNav(false);
              }}
              className={`nav-pill ${page === "home" ? "nav-pill--active" : ""}`}
            >
              Map View
            </button>
            <button
              onClick={() => {
                setPage("dashboard");
                setShowMobileNav(false);
              }}
              className={`nav-pill ${page === "dashboard" ? "nav-pill--active" : ""}`}
            >
              Dashboard
            </button>
            <button
              onClick={() => {
                setPage("leaderboard");
                setShowMobileNav(false);
              }}
              className={`nav-pill ${page === "leaderboard" ? "nav-pill--active" : ""}`}
            >
              Leaderboard
            </button>
            {userRole === "admin" && (
              <button
                onClick={() => {
                  setPage("admin");
                  setShowMobileNav(false);
                }}
                className={`nav-pill ${page === "admin" ? "nav-pill--active" : ""}`}
              >
                Admin Queue
              </button>
            )}
          </nav>
        )}

        {/* Developer Sandbox Role Toggle */}
        <div className="relative">
          <button
            onClick={() => setShowRoleDropdown(!showRoleDropdown)}
            className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-full text-xs font-semibold uppercase bg-[var(--bg-sunken)] border border-[var(--border-subtle)] text-[var(--text-secondary)] min-h-[40px] sm:min-h-0"
          >
            <Shield className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Mode:</span> {userRole}
          </button>
          {showRoleDropdown && (
            <div className="absolute right-0 mt-2 w-48 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shadow-xl p-2 z-50">
              <p className="text-[10px] text-[var(--text-muted)] font-mono uppercase p-2 border-b border-[var(--border-subtle)]">
                Developer Sandbox
              </p>
              <button
                onClick={() => {
                  setUserRole("citizen");
                  setShowRoleDropdown(false);
                  if (page === "admin") setPage("home");
                }}
                className={`w-full text-left px-3 py-2 text-xs rounded-md flex items-center justify-between hover:bg-[var(--bg-elevated-hover)] ${
                  userRole === "citizen"
                    ? "bg-[var(--primary-dim)] font-bold text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                <span>Citizen View</span>
                {userRole === "citizen" && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--primary)]" />
                )}
              </button>
              <button
                onClick={() => {
                  setUserRole("admin");
                  setShowRoleDropdown(false);
                }}
                className={`w-full text-left px-3 py-2 text-xs rounded-md flex items-center justify-between hover:bg-[var(--bg-elevated-hover)] ${
                  userRole === "admin"
                    ? "bg-[var(--primary-dim)] font-bold text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                <span>Admin Triage</span>
                {userRole === "admin" && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--critical)]" />
                )}
              </button>
            </div>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="w-9 h-9 rounded-full bg-[var(--bg-sunken)] hover:bg-[var(--bg-elevated-hover)] flex items-center justify-center transition-colors text-[var(--text-secondary)]"
          title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
        >
          {theme === "light" ? (
            <Moon className="w-4 h-4" />
          ) : (
            <Sun className="w-4 h-4 text-yellow-400" />
          )}
        </button>

        {/* Auth Interface */}
        {user ? (
          <div className="flex items-center gap-2 sm:gap-2.5 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-full py-1.5 px-1.5 sm:px-3 pr-1.5">
            <img
              src={
                user.photoURL ||
                "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=100"
              }
              alt={user.displayName}
              className="w-8 h-8 rounded-full object-cover border border-[var(--border-subtle)]"
              referrerPolicy="no-referrer"
            />
            <div className="hidden md:block text-left">
              <p className="text-xs font-semibold text-[var(--text-primary)] truncate max-w-[100px] leading-tight">
                {user.displayName}
              </p>
              <p className="text-[11px] text-[var(--text-muted)] truncate max-w-[100px] leading-tight">
                {user.email}
              </p>
            </div>
            <button
              onClick={onSignOut}
              className="p-1.5 rounded-full hover:bg-[var(--bg-elevated-hover)] text-red-400 transition-colors ml-1 w-9 h-9 flex items-center justify-center"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={onSignIn}
            className="primary-button primary-button--outline primary-button--sm gap-1.5 min-h-[40px] px-3 sm:px-6"
          >
            <LogIn className="w-4 h-4" />
            <span className="hidden sm:inline">Sign In with Google</span>
            <span className="sm:hidden">Sign In</span>
          </button>
        )}
      </div>
    </header>
  );
};
