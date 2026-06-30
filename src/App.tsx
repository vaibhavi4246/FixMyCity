import React, {
  useState,
  useEffect,
  useMemo,
  Component,
  ErrorInfo,
  ReactNode,
} from "react";
import {
  Search,
  FileSpreadsheet,
  Plus,
  Bookmark,
  Activity,
  ChevronRight,
  Info,
  Sparkles,
  AlertCircle,
  RefreshCw,
  ThumbsUp,
} from "lucide-react";
import { AppHeader } from "./components/AppHeader";
import { SignInModal } from "./components/SignInModal";
import { MapsPanel } from "./components/MapsPanel";
import { IssueFeed } from "./components/IssueFeed";
import { IssueDetail } from "./components/IssueDetail";
import { initFirebase } from "./firebase";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as fbSignOut,
  GoogleAuthProvider,
} from "firebase/auth";
import {
  Issue,
  subscribeToIssues,
  upvoteIssue,
  removeUpvote,
  updateIssueStatus,
  DEFAULT_DEMO_ISSUES,
} from "./services/issues";
import { Report } from "./pages/Report";
import { DashboardPage } from "./pages/DashboardPage";
import { LeaderboardPage } from "./pages/LeaderboardPage";
import { AdminPage } from "./pages/AdminPage";
import { computeSlaStatus } from "./services/router";

// ────────────────────────────────────────
// CLASS-BASED ERROR BOUNDARY
// ────────────────────────────────────────

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("[FixMyCity Crash Barrier] Error caught:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-[#0f1218] p-6 text-center">
          <div className="panel max-w-[480px] border-red-500/20 bg-red-950/10 flex flex-col items-center gap-4 p-6">
            <span className="text-4xl">🚨</span>
            <h1 className="text-lg font-bold text-red-400">
              Application Render Crash
            </h1>
            <p className="text-xs text-[#b8c2d6] leading-relaxed">
              A component rendering exception was safely caught. Click reload to
              restore the interface.
            </p>
            <pre className="text-[10px] text-left p-3 rounded bg-black/40 text-red-300 font-mono overflow-auto max-w-full max-h-[120px] w-full">
              {this.state.error?.message || "Unknown exception"}
            </pre>
            <button
              onClick={() => window.location.reload()}
              className="primary-button primary-button--sm bg-red-600 mt-2"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return (this as any).props.children;
  }
}

// ────────────────────────────────────────
// MAIN APP COMPONENT
// ────────────────────────────────────────

function MainApp() {
  // Page routing
  const [page, setPage] = useState<
    "home" | "dashboard" | "leaderboard" | "admin"
  >("home");
  const [filingReport, setFilingReport] = useState<boolean>(false);

  // Authentication & Role
  const [user, setUser] = useState<any>(null);
  const [userRole, setUserRole] = useState<"citizen" | "admin">("citizen");
  const [firebaseReady, setFirebaseReady] = useState(false);
  const [auth, setAuth] = useState<any>(null);
  const [googleProvider, setGoogleProvider] = useState<any>(null);
  const [showSignInModal, setShowSignInModal] = useState(false);

  // Theme
  const [theme, setTheme] = useState<"light" | "dark">(
    (localStorage.getItem("fmc-theme") as "light" | "dark") ||
      (window.matchMedia("(prefers-color-scheme: light)").matches
        ? "light"
        : "dark"),
  );

  // Registry issues
  const [issues, setIssues] = useState<Issue[]>(DEFAULT_DEMO_ISSUES);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);

  // Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortBy, setSortBy] = useState<"newest" | "upvotes" | "critical">(
    "newest",
  );
  const [watchlistOnly, setWatchlistOnly] = useState(false);
  const [watchlistIds, setWatchlistIds] = useState<string[]>(
    JSON.parse(localStorage.getItem("fmc-watchlist") || "[]"),
  );

  // Map settings
  const [heatmapMode, setHeatmapMode] = useState<boolean>(false);

  // 1. Initialize Firebase Auth + Firestore
  useEffect(() => {
    initFirebase().then((res) => {
      setFirebaseReady(res.firebaseReady);
      if (res.firebaseReady) {
        setAuth(res.auth);
        setGoogleProvider(res.googleProvider);

        // Listen to Auth State
        onAuthStateChanged(res.auth, (fbUser) => {
          if (fbUser) {
            setUser(fbUser);
          } else {
            // Restore mock user from session if any
            const mock = localStorage.getItem("fmc_mock_user");
            if (mock) {
              const parsed = JSON.parse(mock);
              setUser(parsed);
              if (parsed.role) {
                setUserRole(parsed.role);
              }
            }
          }
        });
      } else {
        // Fallback local mock user persistence on startup
        const mock = localStorage.getItem("fmc_mock_user");
        if (mock) {
          const parsed = JSON.parse(mock);
          setUser(parsed);
          if (parsed.role) {
            setUserRole(parsed.role);
          }
        } else {
          // Provide default guest citizen details
          const guest = {
            displayName: "Guest Citizen",
            email: "citizen@fixmycity.gov",
            photoURL:
              "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150",
            uid: "guest-uid-123",
          };
          setUser(guest);
        }
      }
    });
  }, []);

  // 2. Real-time issues subscription (realtime firestore or polling fallback)
  useEffect(() => {
    const unsubscribe = subscribeToIssues((list) => {
      setIssues(list);
      // Auto-focus first issue if none selected
      setSelectedIssue((prev) => {
        if (list.length > 0 && !prev) {
          return list[0];
        }
        return prev;
      });
    });
    return () => unsubscribe();
  }, []);

  // 3. Theme application to HTML node
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("fmc-theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(theme === "light" ? "dark" : "light");
  };

  // 4. Watchlist Toggle Handler
  const handleToggleWatchlist = (issueId: string) => {
    let list = [...watchlistIds];
    if (list.includes(issueId)) {
      list = list.filter((id) => id !== issueId);
    } else {
      list.push(issueId);
    }
    setWatchlistIds(list);
    localStorage.setItem("fmc-watchlist", JSON.stringify(list));
  };

  // 5. Upvote Toggle Handler
  const handleUpvoteToggle = async (issueId: string) => {
    const currentUserId = user?.uid || "guest-uid-123";
    const matched = issues.find((i) => i.id === issueId);
    if (!matched) return;

    if (matched.upvoted_by.includes(currentUserId)) {
      await removeUpvote(issueId, currentUserId);
    } else {
      await upvoteIssue(issueId, currentUserId);
    }
  };

  // 6. Auth Actions
  const handleSignIn = () => {
    setShowSignInModal(true);
  };

  const handleGoogleSignIn = async (): Promise<boolean> => {
    if (firebaseReady && auth && googleProvider) {
      try {
        const res = await signInWithPopup(auth, googleProvider);
        setUser(res.user);
        localStorage.removeItem("fmc_mock_user");
        return true;
      } catch (err: any) {
        console.error("Firebase Google login failed:", err);
        throw err;
      }
    } else {
      throw new Error(
        "Firebase Authentication is not initialized yet. Please ensure your API keys are configured correctly or use the Sandbox.",
      );
    }
  };

  const handleSandboxSignIn = (profile: {
    displayName: string;
    email: string;
    photoURL: string;
    uid: string;
    role?: "citizen" | "admin";
  }) => {
    setUser(profile);
    if (profile.role) {
      setUserRole(profile.role);
    }
    localStorage.setItem("fmc_mock_user", JSON.stringify(profile));
  };

  const handleSignOut = async () => {
    if (firebaseReady && auth) {
      try {
        await fbSignOut(auth);
      } catch (err) {
        console.error("Sign-out failed:", err);
      }
    }
    setUser(null);
    setUserRole("citizen");
    localStorage.removeItem("fmc_mock_user");
  };

  // 7. CSV complaints export
  const handleExportCSV = () => {
    const headers = [
      "ID",
      "Issue Type",
      "Severity",
      "Department",
      "Status",
      "Upvotes",
      "Confidence",
      "Latitude",
      "Longitude",
      "Timestamp",
      "SLA Breached",
      "Merged Count",
    ];

    const rows = filteredIssues.map((issue) => [
      issue.id,
      issue.issue_type,
      issue.severity,
      issue.department,
      issue.status,
      issue.upvotes,
      issue.confidence,
      issue.location?.lat || "",
      issue.location?.lng || "",
      issue.timestamp instanceof Date
        ? issue.timestamp.toISOString()
        : new Date(issue.timestamp).toISOString(),
      issue.sla_breached ? "TRUE" : "FALSE",
      issue.merged_count || 0,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [
        headers.join(","),
        ...rows.map((row) =>
          row.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(","),
        ),
      ].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "FixMyCity-Complaints-Export.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 8. Triage Status Update Trigger
  const handleStatusChange = async (
    issueId: string,
    status: Issue["status"],
  ) => {
    await updateIssueStatus(issueId, status);
  };

  // 9. Compute filtered issues list
  const filteredIssues = useMemo(() => {
    return issues
      .filter((i) => {
        // Search query
        const textToSearch =
          `${i.issue_type} ${i.department} ${i.status} ${i.description}`.toLowerCase();
        const matchesSearch = textToSearch.includes(searchQuery.toLowerCase());

        // Severity filter
        const matchesSeverity =
          severityFilter === "All" || i.severity === severityFilter;

        // Status filter
        const matchesStatus =
          statusFilter === "All" || i.status === statusFilter;

        // Watchlist filter
        const matchesWatchlist = !watchlistOnly || watchlistIds.includes(i.id);

        return (
          matchesSearch && matchesSeverity && matchesStatus && matchesWatchlist
        );
      })
      .sort((a, b) => {
        if (sortBy === "upvotes") {
          return (b.upvotes || 0) - (a.upvotes || 0);
        }
        if (sortBy === "critical") {
          const priorityA =
            a.severity === "Critical" ? 1 : a.severity === "Medium" ? 2 : 3;
          const priorityB =
            b.severity === "Critical" ? 1 : b.severity === "Medium" ? 2 : 3;
          return priorityA - priorityB;
        }
        // Newest default
        const dateA = new Date(a.timestamp).getTime();
        const dateB = new Date(b.timestamp).getTime();
        return dateB - dateA;
      });
  }, [
    issues,
    searchQuery,
    severityFilter,
    statusFilter,
    sortBy,
    watchlistOnly,
    watchlistIds,
  ]);

  // Pipeline steps for welcome visual board
  const pipelineSteps = [
    {
      id: "Capture",
      label: "Evidence",
      sub: "Photo & Voice Input",
      emoji: "🎤📷",
    },
    { id: "Vision", label: "Analyze", sub: "Gemini Vision", emoji: "🔍" },
    {
      id: "Deduplicate",
      label: "Deduplicate",
      sub: "Vector Match",
      emoji: "🧬",
    },
    {
      id: "Auto-Route",
      label: "Auto-Route",
      sub: "Priority Decision",
      emoji: "🎯",
    },
    {
      id: "Complaint",
      label: "Complaint",
      sub: "Complaint Letter",
      emoji: "✉️",
    },
    { id: "Insights", label: "Insights", sub: "Risk Modelling", emoji: "🧠" },
  ];

  return (
    <div className="page-shell" id="app-viewport">
      {/* HEADER SECTION */}
      <AppHeader
        user={user}
        userRole={userRole}
        setUserRole={setUserRole}
        page={page}
        setPage={(p) => {
          setPage(p);
          setFilingReport(false);
        }}
        theme={theme}
        toggleTheme={toggleTheme}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      {/* SIGN IN MODAL */}
      <SignInModal
        isOpen={showSignInModal}
        onClose={() => setShowSignInModal(false)}
        onGoogleSignIn={handleGoogleSignIn}
        onSandboxSignIn={handleSandboxSignIn}
      />

      {/* CORE ROUTING AND PAGES */}
      {filingReport ? (
        /* Report filing flow */
        <div className="animate-fade-in-scale bento-report">
          <div className="mb-3 flex items-center justify-between">
            <button
              onClick={() => setFilingReport(false)}
              className="primary-button primary-button--outline primary-button--sm"
            >
              Back to Map view
            </button>
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted font-mono">
              Secure Reporting Tunnel
            </h2>
          </div>
          <Report
            issues={issues}
            currentUserId={user?.uid || "guest-uid-123"}
            currentUserName={user?.displayName || "Guest Citizen"}
            currentUserEmail={user?.email || "citizen@fixmycity.gov"}
            currentUserPhoto={
              user?.photoURL ||
              "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150"
            }
            onNavigateHome={() => setFilingReport(false)}
            onRefreshIssues={(onRefreshIssues) => {}}
          />
        </div>
      ) : page === "dashboard" ? (
        <DashboardPage issues={issues} />
      ) : page === "leaderboard" ? (
        <LeaderboardPage issues={issues} />
      ) : page === "admin" ? (
        <AdminPage
          issues={issues}
          userRole={userRole}
          onSelectIssue={(issue) => {
            setSelectedIssue(issue);
            setPage("home");
          }}
          onStatusChange={handleStatusChange}
          onRefreshIssues={() => {}}
          setPage={setPage}
        />
      ) : (
        /* HOME MAP AND GRID PAGE BENTO LAYOUT */
        <div
          className="home-bento grid grid-cols-12 gap-5"
          id="bento-grid-viewport"
        >
          {/* Bento Hero Welcome Panel - Now Full Width */}
          <div className="panel bento-hero col-span-12 flex flex-col md:flex-row justify-between gap-6 items-center">
            <div className="flex-1">
              <div className="flex items-center gap-1.5 bg-blue-600/10 border border-blue-500/10 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest text-blue-400 w-fit">
                <Sparkles className="w-3.5 h-3.5" />
                <span>FixMyCity AI Platform</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black mt-2 tracking-tight">
                Welcome back,{" "}
                <span className="text-blue-400">{user?.displayName?.split(" ")[0] || "Citizen"}</span>
              </h1>
              <p className="text-xs text-[var(--text-secondary)] mt-1.5 max-w-xl leading-relaxed">
                Our AI systems have detected{" "}
                <span className="font-bold text-[var(--text-primary)]">
                  {issues.filter(i => i.status !== "Resolved").length} unresolved issues
                </span>{" "}
                in your monitored zones. Your contributions help maintain city
                standards and safety.
              </p>
            </div>

            {/* Quick Stats in Hero */}
            <div className="hidden lg:flex items-center gap-8 bg-[var(--bg-sunken)] px-6 py-4 rounded-2xl border border-[var(--border-subtle)]">
              <div className="text-center">
                <p className="text-[10px] font-bold text-muted uppercase tracking-widest mb-1">Active</p>
                <p className="text-xl font-black">{issues.length}</p>
              </div>
              <div className="w-px h-8 bg-[var(--border-subtle)]" />
              <div className="text-center">
                <p className="text-[10px] font-bold text-muted uppercase tracking-widest mb-1">Resolved</p>
                <p className="text-xl font-black text-emerald-400">
                  {issues.filter(i => i.status === "Resolved").length}
                </p>
              </div>
              <div className="w-px h-8 bg-[var(--border-subtle)]" />
              <div className="text-center">
                <p className="text-[10px] font-bold text-muted uppercase tracking-widest mb-1">Critical</p>
                <p className="text-xl font-black text-red-400">
                  {issues.filter(i => i.severity === "Critical").length}
                </p>
              </div>
            </div>

            <button
              onClick={() => setFilingReport(true)}
              className="primary-button group shadow-lg shadow-blue-500/20 whitespace-nowrap"
            >
              <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform" />
              File New Complaint
            </button>
          </div>

          {/* Map View Section (Span 8) */}
          <div className="bento-map col-span-12 lg:col-span-8 h-[500px] relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-sunken)] p-0">
            <MapsPanel
              issues={filteredIssues}
              selectedIssue={selectedIssue}
              onSelectIssue={setSelectedIssue}
              heatmapMode={heatmapMode}
              setHeatmapMode={setHeatmapMode}
            />
          </div>

          {/* Sidebar Column (Span 4) - Stacking Controls and Triage */}
          <div className="col-span-12 lg:col-span-4 flex flex-col gap-5">
            {/* Bento Controls */}
            <div className="panel bento-controls flex-1 flex flex-col gap-3.5 justify-between">
              <div>
                <p className="text-[10px] font-bold text-muted uppercase tracking-wider mb-2 font-mono whitespace-nowrap">
                  Complaint Registry Filter
                </p>
                <div className="relative mb-3">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted shrink-0 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search keywords..."
                    className="form-input !pl-10 text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={severityFilter}
                    onChange={(e) => setSeverityFilter(e.target.value)}
                    className="form-input text-xs"
                  >
                    <option value="All">All Priority</option>
                    <option value="Critical">🔴 Critical</option>
                    <option value="Medium">🟡 Medium</option>
                    <option value="Low">🟢 Low</option>
                  </select>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="form-input text-xs"
                  >
                    <option value="All">All Status</option>
                    <option value="Reported">Reported</option>
                    <option value="Verified">Verified</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-[10px] font-bold text-muted uppercase tracking-wider flex-wrap gap-2">
                <div className="flex items-center gap-1.5 text-blue-400">
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                  Cloud Sync Active
                </div>
                <button
                  onClick={handleExportCSV}
                  className="hover:text-primary transition-colors flex items-center gap-1"
                >
                  <FileSpreadsheet className="w-3 h-3" />
                  Export CSV
                </button>
              </div>
            </div>

            {/* Bento Triage */}
            <div className="panel bento-triage flex-1 flex flex-col gap-3.5 overflow-hidden justify-between">
              <div>
                <p className="text-[10px] uppercase font-bold tracking-wider text-muted mb-2 font-mono whitespace-nowrap">
                  Municipal Severity Triage
                </p>
                <div className="flex flex-col gap-2">
                  {filteredIssues.slice(0, 3).map((issue) => {
                    const isOverdue = computeSlaStatus(issue).breached;
                    return (
                      <div
                        key={issue.id}
                        onClick={() => setSelectedIssue(issue)}
                        className="triage-item"
                      >
                        <div className="min-w-0 pr-2">
                          <h4 className="text-xs font-bold text-secondary truncate">
                            {issue.issue_type}
                          </h4>
                          <p className="text-[9px] text-muted mt-0.5 truncate">
                            {issue.department}
                          </p>
                        </div>
                        <span
                          className={`text-[9px] font-extrabold mono px-1.5 py-0.5 rounded shrink-0 ${
                            isOverdue
                              ? "bg-red-500/15 text-red-400 animate-pulse"
                              : "bg-blue-600/10 text-blue-400"
                          }`}
                        >
                          {isOverdue ? "BREACHED" : "AI TRIAGE"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Lower Section: Feed and Detail */}
          <div className="col-span-12 grid grid-cols-12 gap-5">
            <div className={`bento-feed flex flex-col gap-3 hidden sm:flex ${selectedIssue ? 'lg:col-span-7' : 'col-span-12'}`}>
              <div className="flex items-center justify-between mb-1 bg-[var(--bg-surface)] p-3 border border-[var(--border-subtle)] rounded-xl">
                <h3 className="text-xs font-extrabold uppercase tracking-widest text-muted font-mono">
                  Complaints Registry Feed
                </h3>
                <span className="text-[11px] font-bold text-secondary px-2.5 py-0.5 rounded-full bg-sunken border border-muted mono">
                  {filteredIssues.length} Results
                </span>
              </div>
              <IssueFeed
                issues={filteredIssues}
                selectedIssueId={selectedIssue?.id || null}
                onSelectIssue={setSelectedIssue}
                watchlistIds={watchlistIds}
                onToggleWatchlist={handleToggleWatchlist}
                onUpvoteToggle={handleUpvoteToggle}
                currentUserId={user?.uid || "guest-uid-123"}
              />
            </div>
            
            {selectedIssue && (
              <div className="bento-detail lg:col-span-5 col-span-12">
                <IssueDetail
                  issue={selectedIssue}
                  userRole={userRole}
                  onStatusChange={handleStatusChange}
                  onUpvoteToggle={handleUpvoteToggle}
                  currentUserId={user?.uid || "guest-uid-123"}
                  onClose={() => setSelectedIssue(null)}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
