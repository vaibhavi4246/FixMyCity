import React from "react";
import {
  Star,
  ThumbsUp,
  Layers,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Bookmark,
} from "lucide-react";
import { Issue } from "../services/issues";
import { SLABadge } from "./SLABadge";
import { SEVERITY_META } from "../services/router";

interface IssueFeedProps {
  issues: Issue[];
  selectedIssueId: string | null;
  onSelectIssue: (issue: Issue) => void;
  watchlistIds: string[];
  onToggleWatchlist: (issueId: string) => void;
  onUpvoteToggle: (issueId: string) => void;
  currentUserId: string;
}

export const IssueFeed: React.FC<IssueFeedProps> = ({
  issues,
  selectedIssueId,
  onSelectIssue,
  watchlistIds,
  onToggleWatchlist,
  onUpvoteToggle,
  currentUserId,
}) => {
  return (
    <div className="flex flex-col gap-3" id="civic-issues-feed">
      {issues.length === 0 ? (
        <div className="panel bg-surface border-subtle py-12 text-center flex flex-col items-center gap-3">
          <AlertTriangle className="w-8 h-8 text-muted opacity-50" />
          <h3 className="text-sm font-semibold text-secondary">
            No Reports Found
          </h3>
          <p className="text-xs text-muted max-w-[280px]">
            No issues match your current filter query. Try modifying your
            filters or file a new report!
          </p>
        </div>
      ) : (
        issues.map((issue) => {
          const isSelected = issue.id === selectedIssueId;
          const isWatchlisted = watchlistIds.includes(issue.id);
          const hasUpvoted = issue.upvoted_by.includes(currentUserId);
          const isCommunityVerified = (issue.upvotes || 0) >= 5;
          const sevMeta = SEVERITY_META[issue.severity] || SEVERITY_META.Medium;

          return (
            <div
              key={issue.id}
              onClick={() => onSelectIssue(issue)}
              className={`feed-card issue-card ${
                issue.severity === "Critical"
                  ? "issue-card--critical"
                  : issue.severity === "Medium" || issue.severity === "High"
                    ? "issue-card--medium"
                    : "issue-card--low"
              } ${isSelected ? "active" : ""}`}
              id={`feed-card-${issue.id}`}
            >
              <div className="flex flex-col gap-1.5">
                {/* Primary bold issue type and department under it */}
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-secondary leading-tight">
                    {issue.issue_type}
                  </h4>
                  <p className="text-[10px] text-muted font-bold mono uppercase mt-0.5">
                    {issue.department}
                  </p>
                </div>

                {/* Description Snippet */}
                <p className="text-sm text-secondary line-clamp-1 leading-snug font-medium mt-1">
                  {issue.description}
                </p>

                {/* Single horizontal row of compact metadata chips */}
                <div className="flex flex-wrap gap-2 items-center mt-2.5">
                  {/* Severity Dot + Label */}
                  <span className="sla-badge inline-flex items-center gap-1.5">
                    <span
                      className={`severity-dot ${
                        issue.severity === "Critical"
                          ? "severity-dot--critical"
                          : issue.severity === "Medium" ||
                              issue.severity === "High"
                            ? "severity-dot--medium"
                            : "severity-dot--low"
                      }`}
                    />
                    <span className="text-[9px] font-extrabold mono uppercase text-secondary">
                      {issue.severity}
                    </span>
                  </span>

                  {/* SLA Countdowns */}
                  <SLABadge issue={issue} />

                  {/* Confidence Score Pill */}
                  {issue.confidence && (
                    <span className="sla-badge inline-flex items-center">
                      <span className="text-[9px] font-extrabold mono text-secondary">
                        AI CONF: {issue.confidence}%
                      </span>
                    </span>
                  )}

                  {/* Merged duplicates indicator */}
                  {issue.merged_count > 0 && (
                    <span
                      className="sla-badge warning-state inline-flex items-center gap-1"
                      title={`${issue.merged_count} duplicate reports were merged into this one`}
                    >
                      <Layers className="w-2.5 h-2.5 text-amber-500" />
                      <span className="text-[9px] font-extrabold mono uppercase">
                        +{issue.merged_count} Merged
                      </span>
                    </span>
                  )}

                  {/* Community Verified badge */}
                  {isCommunityVerified && (
                    <span
                      className="sla-badge success-state inline-flex items-center gap-1 border border-green-500/10"
                      title="This issue has over 5 community upvotes!"
                    >
                      <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" />
                      <span className="text-[9px] font-extrabold mono uppercase">
                        Verified
                      </span>
                    </span>
                  )}
                </div>
              </div>

              {/* Feed Card Footer (User avatar & corner action buttons) */}
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-muted/50">
                {/* User Info */}
                <div className="flex items-center gap-2">
                  <img
                    src={
                      issue.userPhoto ||
                      "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=100"
                    }
                    alt={issue.userName}
                    className="w-5.5 h-5.5 rounded-full object-cover border border-subtle"
                    referrerPolicy="no-referrer"
                  />
                  <div className="text-[10px] leading-tight">
                    <p className="font-bold text-secondary">{issue.userName}</p>
                    <p className="text-[9px] text-muted">
                      {issue.timestamp instanceof Date
                        ? issue.timestamp.toLocaleDateString()
                        : new Date(issue.timestamp).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {/* Unified Corner Action Cluster (Watchlist & Upvote) */}
                <div className="flex items-center gap-2 shrink-0">
                  {/* Watchlist button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleWatchlist(issue.id);
                    }}
                    className={`p-1.5 rounded-full border transition-colors ${
                      isWatchlisted
                        ? "text-amber-400 border-amber-500/30 bg-amber-500/10"
                        : "text-muted border-muted hover:bg-hover hover:text-primary"
                    }`}
                    title={
                      isWatchlisted
                        ? "Remove from watchlist"
                        : "Add to watchlist"
                    }
                  >
                    <Bookmark className="w-3 h-3 fill-current" />
                  </button>

                  {/* Upvote interaction */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpvoteToggle(issue.id);
                    }}
                    className={`flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold mono tracking-wide transition-all border ${
                      hasUpvoted
                        ? "bg-blue-600 border-blue-500 text-white shadow-sm"
                        : "bg-sunken border-muted text-secondary hover:bg-hover hover:border-blue-500/20"
                    }`}
                    id={`upvote-btn-${issue.id}`}
                  >
                    <ThumbsUp
                      className={`w-2.5 h-2.5 ${hasUpvoted ? "fill-current" : ""}`}
                    />
                    <span>{issue.upvotes || 0}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};
