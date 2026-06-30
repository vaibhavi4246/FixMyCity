import React, { useEffect, useState } from "react";
import { Clock, AlertTriangle, CheckCircle2 } from "lucide-react";
import { computeSlaStatus } from "../services/router";

interface SLABadgeProps {
  issue: any;
}

export const SLABadge: React.FC<SLABadgeProps> = ({ issue }) => {
  const [sla, setSla] = useState(computeSlaStatus(issue));

  useEffect(() => {
    // Recompute SLA state periodically
    setSla(computeSlaStatus(issue));
    const handle = setInterval(() => {
      setSla(computeSlaStatus(issue));
    }, 10000); // 10 seconds refresh
    return () => clearInterval(handle);
  }, [issue]);

  if (issue.status === "Resolved") {
    return (
      <span className="sla-badge success-state">
        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
        SLA Met (Resolved)
      </span>
    );
  }

  const { breached, hoursRemaining } = sla;

  if (breached) {
    const overdueHours = Math.abs(Math.round(hoursRemaining));
    return (
      <span
        className="sla-badge critical-state animate-pulse border border-red-500/20"
        title="SLA Breached! Action required."
      >
        <AlertTriangle className="w-3 h-3 text-red-500" />
        Overdue by {overdueHours}h
      </span>
    );
  }

  const hoursLeft = Math.round(hoursRemaining);
  if (hoursLeft <= 24) {
    return (
      <span
        className="sla-badge warning-state border border-amber-500/20"
        title="SLA expires within 24 hours!"
      >
        <Clock className="w-3 h-3 text-amber-500" />
        {hoursLeft}h remaining
      </span>
    );
  }

  // Safe and green
  return (
    <span className="sla-badge success-state" title="SLA is active and safe.">
      <Clock className="w-3 h-3 text-green-500" />
      {hoursLeft}h left
    </span>
  );
};
