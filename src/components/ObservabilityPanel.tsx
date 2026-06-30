import React from "react";
import {
  Activity,
  Clock,
  Sliders,
  Zap,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";
import { TelemetryRecord } from "../services/telemetry";

interface ObservabilityPanelProps {
  telemetryLogs: TelemetryRecord[];
}

export const ObservabilityPanel: React.FC<ObservabilityPanelProps> = ({
  telemetryLogs,
}) => {
  const totalCalls = telemetryLogs.length;
  const successCalls = telemetryLogs.filter((l) => l.success).length;
  const fallbackCalls = telemetryLogs.filter((l) => l.fallbackTriggered).length;

  // Calculate average latency
  const avgLatency =
    totalCalls > 0
      ? Math.round(
          telemetryLogs.reduce((acc, curr) => acc + curr.latencyMs, 0) /
            totalCalls,
        )
      : 0;

  const successRate =
    totalCalls > 0 ? Math.round((successCalls / totalCalls) * 100) : 100;
  const fallbackRate =
    totalCalls > 0 ? Math.round((fallbackCalls / totalCalls) * 100) : 0;

  const getModelDotClass = (modelName: string) => {
    const lower = modelName.toLowerCase();
    if (lower.includes("pro")) return "bg-purple-400";
    if (lower.includes("flash") || lower.includes("gemini-1.5-flash"))
      return "bg-emerald-400";
    if (
      lower.includes("embedding") ||
      lower.includes("text-embedding-004")
    )
      return "bg-blue-400";
    return "bg-slate-400";
  };

  const getLatencyColor = (ms: number) => {
    return ms < 500 ? "text-emerald-400" : "text-amber-400";
  };

  return (
    <div className="panel" id="observability-widget-container">
      {/* Title */}
      <div className="flex items-center justify-between mb-4 pb-2 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-1.5">
          <Activity className="w-5 h-5 text-[var(--primary)] shrink-0" />
          <h3 className="text-[12px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            LLM Observability Panel
          </h3>
        </div>
        <span className="text-[11px] font-bold tracking-wider uppercase px-2 py-0.5 rounded bg-[var(--primary-dim)] text-[var(--primary)] font-mono">
          Live Telemetry
        </span>
      </div>

      {/* Stats Grid - styled as 4 equal stat tiles matching the dashboard stat card style */}
      <div className="grid grid-cols-4 gap-[12px] mb-4">
        <div className="stat-card">
          <p className="text-[12px] uppercase text-[var(--text-muted)]">
            API Calls
          </p>
          <p className="stat-value text-[24px] font-bold font-[Space_Grotesk] text-[var(--text-primary)]">
            {totalCalls}
          </p>
        </div>

        <div className="stat-card">
          <p className="text-[12px] uppercase text-[var(--text-muted)]">
            Avg Latency
          </p>
          <p className="stat-value text-[24px] font-bold font-[Space_Grotesk] text-[var(--text-primary)]">
            {avgLatency}
            <span className="text-[14px] text-[var(--text-muted)] ml-1">
              ms
            </span>
          </p>
        </div>

        <div className="stat-card">
          <p className="text-[12px] uppercase text-[var(--text-muted)]">
            Success Rate
          </p>
          <p className="stat-value text-[24px] font-bold font-[Space_Grotesk] text-[var(--text-primary)]">
            {successRate}%
          </p>
        </div>

        <div className="stat-card stat-card--critical">
          <p className="text-[12px] uppercase text-[var(--text-muted)]">
            Fallback
          </p>
          <p className="stat-value text-[24px] font-bold font-[Space_Grotesk] text-[var(--text-primary)]">
            {fallbackRate}%
          </p>
        </div>
      </div>

      {/* Activity Logs Stream */}
      <div>
        <h4 className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-2 font-mono">
          System Activity Stream
        </h4>
        <div
          className="max-h-[160px] overflow-y-auto font-mono"
          id="telemetry-logs-stream"
        >
          {telemetryLogs.length === 0 ? (
            <div className="p-4 text-center text-[var(--text-muted)] italic">
              No model logs recorded yet in this session.
            </div>
          ) : (
            telemetryLogs.map((log, index) => {
              const latencyColor =
                log.latencyMs < 3000
                  ? "text-[var(--success)]"
                  : log.latencyMs <= 8000
                    ? "text-[var(--warning)]"
                    : "text-[var(--critical)]";

              return (
                <div key={index} className="activity-row">
                  {/* Column 1: 8px dot */}
                  <div
                    className={`w-[8px] h-[8px] rounded-full shrink-0 ${log.success ? "bg-[var(--primary)]" : "bg-[var(--critical)]"}`}
                  />

                  {/* Column 2: model name */}
                  <span
                    className="text-[var(--text-secondary)] truncate text-[13px]"
                    title={log.model}
                  >
                    {log.model}
                  </span>

                  {/* Column 3: latency right-aligned */}
                  <span
                    className={`text-[13px] font-bold text-right ${latencyColor}`}
                  >
                    {log.latencyMs}ms
                  </span>

                  {/* Column 4: fallback tag */}
                  <div>
                    {log.fallbackTriggered ? (
                      <span className="bg-[var(--warning-dim)] text-[var(--warning)] px-[8px] py-[2px] rounded-full text-[11px] font-bold ml-auto block w-fit">
                        FALLBACK
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
