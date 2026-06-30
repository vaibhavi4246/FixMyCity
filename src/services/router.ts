export interface SeverityMeta {
  label: string;
  emoji: string;
  color: string;
  bg: string;
  border: string;
  priority: number;
  slaHours: number;
}

export const SEVERITY_META: Record<string, SeverityMeta> = {
  Critical: {
    label: "Critical",
    emoji: "🔴",
    color: "#ef4444",
    bg: "rgba(239, 68, 68, 0.12)",
    border: "rgba(239, 68, 68, 0.3)",
    priority: 1,
    slaHours: 48, // 48 hours (2 days)
  },
  Medium: {
    label: "Medium",
    emoji: "🟡",
    color: "#f59e0b",
    bg: "rgba(245, 158, 11, 0.12)",
    border: "rgba(245, 158, 11, 0.3)",
    priority: 2,
    slaHours: 96, // 96 hours (4 days)
  },
  Low: {
    label: "Low",
    emoji: "🟢",
    color: "#22c55e",
    bg: "rgba(34, 197, 94, 0.12)",
    border: "rgba(34, 197, 94, 0.3)",
    priority: 3,
    slaHours: 336, // 336 hours (14 days)
  },
};

export interface DepartmentMeta {
  name: string;
  icon: string;
  contact: string;
  description: string;
}

export const DEPARTMENT_META: Record<string, DepartmentMeta> = {
  "Roads & Infrastructure": {
    name: "Roads & Infrastructure",
    icon: "🛣️",
    contact: "roads@fixmycity.gov",
    description:
      "Potholes, broken asphalt, sidewalk cracks, traffic signs, and road safety.",
  },
  "Water & Sewage": {
    name: "Water & Sewage",
    icon: "💧",
    contact: "water@fixmycity.gov",
    description:
      "Water leaks, burst pipes, open sewage drains, and water logging.",
  },
  "Electrical & Street Lighting": {
    name: "Electrical & Street Lighting",
    icon: "💡",
    contact: "electrical@fixmycity.gov",
    description:
      "Broken streetlights, dangling wires, open meter panels, and power outages.",
  },
  "Sanitation & Waste": {
    name: "Sanitation & Waste",
    icon: "♻️",
    contact: "sanitation@fixmycity.gov",
    description:
      "Garbage overflow, illegal dumps, litter bins, and community waste control.",
  },
  "Parks & Public Spaces": {
    name: "Parks & Public Spaces",
    icon: "🌳",
    contact: "parks@fixmycity.gov",
    description:
      "Damaged park benches, broken playground swings, wild weeds, and public safety.",
  },
};

export const FALLBACK_DEPT: DepartmentMeta = {
  name: "General City Administration",
  icon: "🏛️",
  contact: "info@fixmycity.gov",
  description: "Routed to central municipality triage team for manual routing.",
};

export interface RouteInfo {
  severity: SeverityMeta;
  department: DepartmentMeta;
  urgencyMessage: string;
  sla_due_at: Date;
}

export function routeIssue(analysis: {
  severity: string;
  department: string;
}): RouteInfo {
  const severityVal = analysis.severity || "Medium";
  const deptVal = analysis.department || "General City Administration";

  const severity = SEVERITY_META[severityVal] || SEVERITY_META.Medium;
  const department = DEPARTMENT_META[deptVal] || {
    name: deptVal,
    ...FALLBACK_DEPT,
  };

  const hoursToAdd = severity.slaHours;
  const sla_due_at = new Date();
  sla_due_at.setHours(sla_due_at.getHours() + hoursToAdd);

  let urgencyMessage = "";
  if (severity.label === "Critical") {
    urgencyMessage = `🚨 Urgent — ${department.name} department has been automatically notified. Expected response within 48 hours.`;
  } else if (severity.label === "Medium") {
    urgencyMessage = `⚠️ Moderate priority — routed to ${department.name}. Expected response: 3–5 business days.`;
  } else {
    urgencyMessage = `ℹ️ Low priority — logged with ${department.name}. Expected response: 7–14 business days.`;
  }

  return {
    severity,
    department,
    urgencyMessage,
    sla_due_at,
  };
}

export function computeSlaStatus(issue: any): {
  breached: boolean;
  hoursRemaining: number;
} {
  if (!issue.sla_due_at) {
    return { breached: false, hoursRemaining: 0 };
  }

  // Handle Firestore Timestamp or standard ISO/Date formats
  let dueTime = 0;
  if (issue.sla_due_at.seconds) {
    dueTime = issue.sla_due_at.seconds * 1000;
  } else if (issue.sla_due_at instanceof Date) {
    dueTime = issue.sla_due_at.getTime();
  } else {
    dueTime = new Date(issue.sla_due_at).getTime();
  }

  const now = Date.now();
  const diffMs = dueTime - now;
  const hoursRemaining = diffMs / (1000 * 60 * 60);

  // SLA is breached if hoursRemaining is negative and status is not Resolved
  const breached = hoursRemaining < 0 && issue.status !== "Resolved";

  return {
    breached,
    hoursRemaining,
  };
}
