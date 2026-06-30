import React, { useState } from "react";
import {
  Shield,
  Users,
  Clock,
  AlertTriangle,
  CheckCircle,
  ChevronRight,
  CheckSquare,
  Square,
  Filter,
  SlidersHorizontal,
  Eye,
} from "lucide-react";
import { Issue, buildAdminQueue, updateIssueStatus } from "../services/issues";
import { computeSlaStatus } from "../services/router";
import { SLABadge } from "../components/SLABadge";

interface AdminPageProps {
  issues: Issue[];
  userRole: "citizen" | "admin";
  onSelectIssue: (issue: Issue) => void;
  onStatusChange: (issueId: string, status: Issue["status"]) => void;
  onRefreshIssues: () => void;
  setPage: (page: "home" | "dashboard" | "leaderboard" | "admin") => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({
  issues,
  userRole,
  onSelectIssue,
  onStatusChange,
  onRefreshIssues,
  setPage,
}) => {
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>("All");
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<Issue["status"]>("Verified");

  // Route Guard: Gated by userRole
  if (userRole !== "admin") {
    return (
      <div className="panel bg-surface border-subtle py-12 text-center flex flex-col items-center justify-center gap-3">
        <Shield className="w-10 h-10 text-red-500 animate-bounce" />
        <h3 className="text-sm font-bold text-red-400">
          Access Denied (Route Guarded)
        </h3>
        <p className="text-xs text-muted max-w-[280px]">
          Administrative operations are gated and require active Administrator
          privileges. Please swap your role mode in the header dropdown to
          proceed.
        </p>
        <button
          onClick={() => setPage("home")}
          className="primary-button primary-button--sm mt-2"
        >
          Back to Map View
        </button>
      </div>
    );
  }

  // 1. Get Administrative Queue
  const queue = buildAdminQueue(issues);

  // 2. Compute Summary Statistics for summary bar
  const openIssues = issues.filter((i) => i.status !== "Resolved");
  const breachedCount = openIssues.filter(
    (i) => computeSlaStatus(i).breached,
  ).length;
  const criticalCount = openIssues.filter(
    (i) => i.severity === "Critical",
  ).length;
  const dueWithin24hCount = openIssues.filter((i) => {
    const { hoursRemaining } = computeSlaStatus(i);
    return hoursRemaining > 0 && hoursRemaining <= 24;
  }).length;

  // 3. Filter Queue by Department
  const filteredQueue =
    selectedDeptFilter === "All"
      ? queue
      : queue.filter((i) => i.department === selectedDeptFilter);

  // 4. Bulk operations
  const handleToggleRow = (issueId: string) => {
    if (selectedRows.includes(issueId)) {
      setSelectedRows(selectedRows.filter((id) => id !== issueId));
    } else {
      setSelectedRows([...selectedRows, issueId]);
    }
  };

  const handleToggleSelectAll = () => {
    if (selectedRows.length === filteredQueue.length) {
      setSelectedRows([]);
    } else {
      setSelectedRows(filteredQueue.map((i) => i.id));
    }
  };

  const handleBulkStatusSubmit = async () => {
    if (selectedRows.length === 0) return;

    const confirm = window.confirm(
      `Apply bulk status update: "${bulkStatus}" to ${selectedRows.length} active complaints?`,
    );
    if (!confirm) return;

    try {
      await Promise.all(
        selectedRows.map((id) => updateIssueStatus(id, bulkStatus)),
      );
      setSelectedRows([]);
      onRefreshIssues();
    } catch (err) {
      console.error("Bulk status change failed:", err);
      alert("Failed to update status for selected rows.");
    }
  };

  return (
    <div className="flex flex-col gap-5" id="admin-triage-panel-page">
      {/* Header Info */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-secondary">
            Department Triage Queue
          </h2>
          <p className="text-xs text-muted">
            Track response compliance (SLAs), verify image repairs, and manage
            municipal queues.
          </p>
        </div>
      </div>

      {/* SLA Triage Summary Dashboard Bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-sunken border border-muted p-4 rounded-xl">
        <div className="flex items-center gap-3 px-1">
          <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
          <div className="leading-tight">
            <p className="text-[10px] text-muted font-bold uppercase tracking-wider">
              Breached SLAs
            </p>
            <p className="text-lg font-extrabold text-red-500 mt-0.5">
              {breachedCount}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 px-1 border-t md:border-t-0 md:border-l border-muted pt-3 md:pt-0 md:pl-4">
          <Clock className="w-5 h-5 text-amber-500 shrink-0" />
          <div className="leading-tight">
            <p className="text-[10px] text-muted font-bold uppercase tracking-wider">
              Due within 24h
            </p>
            <p className="text-lg font-extrabold text-amber-500 mt-0.5">
              {dueWithin24hCount}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 px-1 border-t md:border-t-0 md:border-l border-muted pt-3 md:pt-0 md:pl-4">
          <Shield className="w-5 h-5 text-blue-500 shrink-0" />
          <div className="leading-tight">
            <p className="text-[10px] text-muted font-bold uppercase tracking-wider">
              Critical Open
            </p>
            <p className="text-lg font-extrabold text-blue-500 mt-0.5">
              {criticalCount}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 px-1 border-t md:border-t-0 md:border-l border-muted pt-3 md:pt-0 md:pl-4">
          <Users className="w-5 h-5 text-emerald-500 shrink-0" />
          <div className="leading-tight">
            <p className="text-[10px] text-muted font-bold uppercase tracking-wider">
              Total Open Reports
            </p>
            <p className="text-lg font-extrabold text-emerald-500 mt-0.5">
              {openIssues.length}
            </p>
          </div>
        </div>
      </div>

      {/* Queue Filters and Actions Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-surface p-3 border border-panel-border rounded-xl">
        {/* Department filter */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-muted shrink-0" />
          <select
            value={selectedDeptFilter}
            onChange={(e) => setSelectedDeptFilter(e.target.value)}
            className="bg-sunken border border-subtle rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-active w-full sm:w-48 text-secondary font-medium"
            id="admin-dept-filter-dropdown"
          >
            <option value="All">All Departments</option>
            <option value="Roads & Infrastructure">
              Roads & Infrastructure
            </option>
            <option value="Water & Sewage">Water & Sewage</option>
            <option value="Electrical & Street Lighting">
              Electrical & Street Lighting
            </option>
            <option value="Sanitation & Waste">Sanitation & Waste</option>
            <option value="Parks & Public Spaces">Parks & Public Spaces</option>
          </select>
        </div>

        {/* Bulk Action Controls */}
        {selectedRows.length > 0 && (
          <div className="flex items-center gap-2 bg-blue-950/20 border border-blue-500/20 p-1.5 pr-2 rounded-lg text-xs w-full sm:w-auto justify-end">
            <span className="text-[11px] font-bold text-primary mono pl-1.5">
              {selectedRows.length} Selected
            </span>
            <div className="h-4 w-[1px] bg-muted mx-1" />
            <select
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value as any)}
              className="bg-sunken border border-subtle rounded px-2 py-1 text-[11px] outline-none"
              id="bulk-status-dropdown"
            >
              <option value="Verified">Verified</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>
            <button
              onClick={handleBulkStatusSubmit}
              className="primary-button primary-button--sm text-[10px] font-bold py-1 min-h-0 bg-blue-600"
              id="bulk-apply-status-btn"
            >
              Apply Status
            </button>
          </div>
        )}
      </div>

      {/* Queue Data Table */}
      <div
        className="panel bg-surface border-subtle p-0 overflow-hidden"
        id="admin-queue-table-container"
      >
        {filteredQueue.length === 0 ? (
          <div className="py-12 text-center text-muted text-xs italic">
            No active reports match this queue filter.
          </div>
        ) : (
          <div className="flex flex-col">
            {/* Header row */}
            <div className="flex items-center px-4 py-2 bg-sunken text-[10px] font-extrabold uppercase tracking-widest border-b border-muted text-muted font-mono">
              <button
                onClick={handleToggleSelectAll}
                className="p-1 text-muted hover:text-primary mr-3 shrink-0"
              >
                {selectedRows.length === filteredQueue.length ? (
                  <CheckSquare className="w-4 h-4 text-blue-500" />
                ) : (
                  <Square className="w-4 h-4" />
                )}
              </button>
              <div className="w-[110px] shrink-0">Priority SLA</div>
              <div className="flex-1 min-w-0 pr-4">
                Complaint Topic & Location
              </div>
              <div className="w-[180px] shrink-0 hidden md:block">
                Department
              </div>
              <div className="w-[110px] shrink-0">Status</div>
              <div className="w-[40px] shrink-0 text-center">View</div>
            </div>

            {/* List entries */}
            <div className="divide-y divide-muted">
              {filteredQueue.map((issue) => {
                const isChecked = selectedRows.includes(issue.id);
                return (
                  <div
                    key={issue.id}
                    className={`admin-queue-row flex items-center px-4 py-3 ${
                      issue.sla_breached ? "breached" : ""
                    }`}
                  >
                    {/* Bulk select check */}
                    <button
                      onClick={() => handleToggleRow(issue.id)}
                      className="p-1 mr-3 text-secondary hover:text-primary shrink-0"
                      id={`select-row-btn-${issue.id}`}
                    >
                      {isChecked ? (
                        <CheckSquare className="w-4 h-4 text-blue-500" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>

                    {/* SLA countdown status */}
                    <div className="w-[110px] shrink-0">
                      <SLABadge issue={issue} />
                    </div>

                    {/* Issue summary description and location */}
                    <div className="flex-1 min-w-0 pr-4 text-xs">
                      <p className="font-bold text-secondary truncate">
                        {issue.description}
                      </p>
                      <p className="text-[10px] text-muted truncate mt-0.5">
                        By {issue.userName} • File ID: {issue.id}
                      </p>
                    </div>

                    {/* Department */}
                    <div className="w-[180px] shrink-0 text-xs text-muted font-medium truncate hidden md:block">
                      {issue.department}
                    </div>

                    {/* Quick status dropdown */}
                    <div className="w-[110px] shrink-0">
                      <select
                        value={issue.status}
                        onChange={(e) => {
                          onStatusChange(issue.id, e.target.value as any);
                        }}
                        className="bg-sunken border border-subtle rounded px-2 py-1 text-xs outline-none focus:border-active w-[95px]"
                        id={`row-status-select-${issue.id}`}
                      >
                        <option value="Reported">Reported</option>
                        <option value="Verified">Verified</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </div>

                    {/* Visualise button */}
                    <button
                      onClick={() => onSelectIssue(issue)}
                      className="w-[40px] shrink-0 flex items-center justify-center p-1 rounded-full hover:bg-hover text-secondary hover:text-primary"
                      title="Inspect full details"
                      id={`inspect-issue-btn-${issue.id}`}
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
