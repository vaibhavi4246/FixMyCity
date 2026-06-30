import React from "react";
import { Trophy, Award, ShieldCheck, Flame } from "lucide-react";
import { Issue, buildLeaderboard } from "../services/issues";

interface LeaderboardPageProps {
  issues: Issue[];
}

export const LeaderboardPage: React.FC<LeaderboardPageProps> = ({ issues }) => {
  const leaderboard = buildLeaderboard(issues);

  return (
    <div
      className="flex flex-col gap-5 page-shell"
      id="community-leaderboard-page"
    >
      {/* Header */}
      <div className="text-center flex flex-col items-center gap-2 leaderboard-hero">
        <div className="w-12 h-12 rounded-full bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 flex items-center justify-center shadow-md">
          <Trophy className="w-6 h-6 text-yellow-400" />
        </div>
        <div className="flex items-center gap-2 mt-1">
          <h2 className="text-base font-bold text-secondary">
            Civic Hero Leaderboard
          </h2>
          <span className="px-2 py-0.5 rounded-full bg-blue-600/10 text-blue-400 border border-blue-500/10 text-[9px] font-extrabold mono">
            {leaderboard.length} Contributors
          </span>
        </div>
        <p className="text-xs text-muted max-w-[440px] leading-relaxed">
          Top-ranked citizens organizing cleanup, reporting infrastructure
          concerns, upvoting community issues, and validating fixes.
        </p>
      </div>

      {/* Leaderboard List */}
      <div className="flex flex-col gap-2.5 mt-2" id="leaderboard-ranking-list">
        {leaderboard.length === 0 ? (
          <div className="panel bg-surface border-subtle p-8 text-center text-muted text-xs italic">
            No contributor entries recorded yet. File a report to claim the 🥇
            spot!
          </div>
        ) : (
          leaderboard.map((user, index) => {
            const rank = index + 1;
            const isTopThree = rank <= 3;
            const medal =
              rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : null;

            return (
              <div
                key={user.userId}
                className="leaderboard-row"
                id={`leaderboard-row-rank-${rank}`}
              >
                {/* Column 1 (rank) */}
                <div
                  className={`w-[32px] h-[32px] rounded-full flex items-center justify-center font-bold text-[14px] rank-cell ${
                    rank === 1
                      ? "bg-yellow-500/20 text-yellow-600"
                      : rank === 2
                        ? "bg-slate-400/20 text-slate-500"
                        : rank === 3
                          ? "bg-amber-600/20 text-amber-700"
                          : "bg-[var(--bg-sunken)] text-[var(--text-secondary)]"
                  }`}
                >
                  {rank}
                </div>

                {/* Column 2 (avatar) */}
                <div className="avatar-cell">
                  <img
                    src={
                      user.userPhoto ||
                      `https://api.dicebear.com/7.x/bottts/svg?seed=${user.userId}`
                    }
                    alt={user.userName}
                    className="w-[40px] h-[40px] rounded-full object-cover shrink-0"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as any).src =
                        `https://api.dicebear.com/7.x/initials/svg?seed=${user.userName}`;
                    }}
                  />
                </div>

                {/* Column 3 (name + meta) */}
                <div className="flex flex-col info-cell">
                  <span className="text-[15px] font-semibold text-[var(--text-primary)]">
                    {user.userName}
                  </span>
                  <span className="text-[13px] text-[var(--text-muted)]">
                    {user.issueCount}{" "}
                    {user.issueCount === 1 ? "report" : "reports"} •{" "}
                    {user.totalUpvotes} upvotes
                  </span>
                </div>

                {/* Column 4 (status badge) */}
                <div className="flex items-center justify-end shrink-0 badge-cell">
                  {user.resolvedCount > 0 ? (
                    <span className="min-w-[110px] text-center h-[28px] rounded-full bg-[var(--success-dim)] text-[var(--success)] flex items-center justify-center text-[12px] font-bold px-2">
                      <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                      {user.resolvedCount} Resolved
                    </span>
                  ) : (
                    <span className="min-w-[110px] text-center h-[28px] rounded-full bg-[var(--bg-sunken)] text-[var(--text-secondary)] flex items-center justify-center text-[12px] font-bold px-2">
                      Citizen
                    </span>
                  )}
                </div>

                {/* Column 5 (score) */}
                <div className="flex items-center justify-end shrink-0 score-cell">
                  <div
                    className="w-[40px] h-[40px] rounded-full bg-[var(--bg-sunken)] text-[var(--text-primary)] font-bold flex items-center justify-center"
                    title={`${user.issueCount * 10 + user.totalUpvotes} Civic XP`}
                  >
                    {user.issueCount * 10 + user.totalUpvotes}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
