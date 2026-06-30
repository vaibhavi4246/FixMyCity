import React, { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Sparkles,
  TrendingUp,
  ShieldAlert,
  BadgeCheck,
  ClipboardList,
  Activity,
  BarChart3,
  PieChart as PieChartIcon,
} from "lucide-react";
import { Issue } from "../services/issues";
import { InsightCard, PredictiveInsights } from "../components/InsightCard";
import { ObservabilityPanel } from "../components/ObservabilityPanel";
import { generatePredictiveInsights } from "../services/gemini";
import {
  logTelemetryCall,
  fetchTelemetryLogs,
  TelemetryRecord,
} from "../services/telemetry";

interface DashboardPageProps {
  issues: Issue[];
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ issues }) => {
  const [insights, setInsights] = useState<PredictiveInsights | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [telemetryLogs, setTelemetryLogs] = useState<TelemetryRecord[]>([]);

  // 1. Calculate Core Statistics
  const totalReports = issues.length;
  const criticalOpen = issues.filter(
    (i) => i.severity === "Critical" && i.status !== "Resolved",
  ).length;
  const communityVerified = issues.filter((i) => (i.upvotes || 0) >= 5).length;
  const resolvedRate =
    totalReports > 0
      ? Math.round(
          (issues.filter((i) => i.status === "Resolved").length /
            totalReports) *
            100,
        )
      : 0;

  // 2. Format Recharts Data (Category distribution)
  const categoryCount: Record<string, number> = {};
  issues.forEach((i) => {
    const deptShort = i.department.split(" & ")[0]; // shorten for chart labels
    categoryCount[deptShort] = (categoryCount[deptShort] || 0) + 1;
  });
  const categoryData = Object.entries(categoryCount).map(([name, count]) => ({
    name,
    count,
  }));

  // 3. Format Recharts Data (Severity distribution)
  const severityCount = { Critical: 0, Medium: 0, Low: 0 };
  issues.forEach((i) => {
    if (i.severity in severityCount) {
      severityCount[i.severity as "Critical" | "Medium" | "Low"] += 1;
    }
  });
  const severityData = [
    { name: "Critical", value: severityCount.Critical, color: "#f0586a" },
    { name: "Medium", value: severityCount.Medium, color: "#f5a623" },
    { name: "Low", value: severityCount.Low, color: "#3ecf8e" },
  ].filter((item) => item.value > 0); // exclude empty categories to prevent Pie errors

  // 4. Fetch telemetry and initial insights
  const loadTelemetry = async () => {
    const logs = await fetchTelemetryLogs();
    setTelemetryLogs(logs);
  };

  const handleFetchInsights = async () => {
    setInsightsLoading(true);
    try {
      const result = await generatePredictiveInsights(issues);
      setInsights(result.insights);

      // Log insights call
      await logTelemetryCall({
        callType: "insights",
        model: result.telemetry.model,
        latencyMs: result.telemetry.latencyMs,
        success: result.telemetry.success,
        fallbackTriggered: result.telemetry.fallbackTriggered,
      });

      // Reload telemetry list
      await loadTelemetry();
    } catch (err) {
      console.error("Failed to fetch predictive insights:", err);
    } finally {
      setInsightsLoading(false);
    }
  };

  const [hasFetchedInitialInsights, setHasFetchedInitialInsights] = useState(false);

  useEffect(() => {
    loadTelemetry();
  }, []);

  useEffect(() => {
    // Fetch insights only once when we have initial issues, or if it hasn't run yet
    if (issues.length > 0 && !hasFetchedInitialInsights) {
      setHasFetchedInitialInsights(true);
      handleFetchInsights();
    }
  }, [issues, hasFetchedInitialInsights]);

  // Handle responsive chart height
  const [windowWidth, setWindowWidth] = React.useState(
    typeof window !== "undefined" ? window.innerWidth : 1200,
  );

  React.useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const chartHeight = windowWidth <= 640 ? 280 : 260;

  return (
    <div className="flex flex-col gap-5" id="dashboard-analytics-page">
      {/* Page Title */}
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-bold tracking-tight text-secondary">
          Urban Intelligence Dashboard
        </h2>
        <p className="text-xs text-muted">
          Realtime civic pressure points, service latency, and machine learning
          diagnostics.
        </p>
      </div>

      {/* Dynamic Statistics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 dashboard-stats-grid">
        {/* Total Issues logged */}
        <div className="stat-card">
          <p className="text-[12px] uppercase text-[var(--text-muted)]">
            Active Complaints
          </p>
          <p className="stat-value text-[32px] font-bold font-[Space_Grotesk] text-[var(--text-primary)]">
            {totalReports}
          </p>
          <p className="text-[12px] text-[var(--text-secondary)]">
            +1 logged today
          </p>
        </div>

        {/* Critical Issues Overdue */}
        <div className="stat-card stat-card--critical">
          <p className="text-[12px] uppercase text-[var(--text-muted)]">
            Critical Open
          </p>
          <p className="stat-value text-[32px] font-bold font-[Space_Grotesk] text-[var(--text-primary)]">
            {criticalOpen}
          </p>
          <p className="text-[12px] text-[var(--text-secondary)]">
            Requires immediate triage
          </p>
        </div>

        {/* Community Verified (Upvotes >= 5) */}
        <div className="stat-card">
          <p className="text-[12px] uppercase text-[var(--text-muted)]">
            Peer Verified
          </p>
          <p className="stat-value text-[32px] font-bold font-[Space_Grotesk] text-[var(--text-primary)]">
            {communityVerified}
          </p>
          <p className="text-[12px] text-[var(--text-secondary)]">
            Community approved
          </p>
        </div>

        {/* Resolution rate % */}
        <div className="stat-card">
          <p className="text-[12px] uppercase text-[var(--text-muted)]">
            Resolution Rate
          </p>
          <p className="stat-value text-[32px] font-bold font-[Space_Grotesk] text-[var(--text-primary)]">
            {resolvedRate}%
          </p>
          <p className="text-[12px] text-[var(--text-secondary)]">
            Target exceeds 85%
          </p>
        </div>
      </div>

      {/* Recharts visualizations side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 dashboard-charts-grid">
        {/* Category breakdown bar chart */}
        <div
          className="panel bg-surface border-subtle p-5 flex flex-col gap-4 min-h-[360px]"
          id="department-bar-chart"
        >
          <div className="flex items-center gap-2 pb-2.5 border-b border-muted">
            <BarChart3 className="w-4 h-4 text-blue-400" />
            <h3 className="text-xs font-extrabold uppercase tracking-widest text-muted font-mono">
              Complaints by Department
            </h3>
          </div>
          <div className="flex-1 w-full" style={{ height: chartHeight }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryData}
                margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border-subtle)"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  stroke="var(--text-muted)"
                  fontSize={11}
                  tickLine={false}
                />
                <YAxis
                  stroke="var(--text-muted)"
                  fontSize={11}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--bg-elevated)",
                    borderColor: "var(--border-subtle)",
                    borderRadius: "var(--radius-sm)",
                  }}
                  labelStyle={{
                    color: "var(--text-primary)",
                    fontWeight: "bold",
                  }}
                  itemStyle={{ color: "var(--primary)" }}
                />
                <Bar
                  dataKey="count"
                  fill="#5b8dff"
                  radius={[6, 6, 0, 0]}
                  barSize={34}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Severity distribution donut chart */}
        <div
          className="panel bg-surface border-subtle p-5 flex flex-col gap-4 min-h-[360px]"
          id="severity-donut-chart"
        >
          <div className="flex items-center gap-2 pb-2.5 border-b border-muted">
            <PieChartIcon className="w-4 h-4 text-orange-400" />
            <h3 className="text-xs font-extrabold uppercase tracking-widest text-muted font-mono">
              Severity Proportions
            </h3>
          </div>
          <div className="flex-1 w-full flex items-center justify-center relative" style={{ height: chartHeight }}>
            {severityData.length === 0 ? (
              <p className="text-xs text-muted italic">
                No severity data available yet.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={severityData}
                    cx="50%"
                    cy="45%"
                    innerRadius={58}
                    outerRadius={94}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {severityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-subtle)",
                      borderRadius: "var(--radius-sm)",
                    }}
                    itemStyle={{ color: "var(--text-primary)" }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    align="center"
                    layout="horizontal"
                    iconType="circle"
                    iconSize={8}
                    fontSize={11}
                    wrapperStyle={{
                      color: "var(--text-secondary)",
                      paddingTop: "10px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}

            {/* Center stats summary overlay */}
            <div className="absolute top-[39%] left-[50%] translate-x-[-50%] translate-y-[-50%] flex flex-col items-center pointer-events-none">
              <span className="text-xl font-bold mono">{totalReports}</span>
              <span className="text-[9px] font-semibold text-muted uppercase tracking-wider">
                Reports
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Gemini Predictions & Telemetry Widget */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 dashboard-insights-grid">
        <InsightCard
          insights={insights}
          loading={insightsLoading}
          onRefresh={handleFetchInsights}
        />
        <ObservabilityPanel telemetryLogs={telemetryLogs} />
      </div>
    </div>
  );
};
