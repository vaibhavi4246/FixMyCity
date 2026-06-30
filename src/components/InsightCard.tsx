import React from "react";
import {
  Sparkles,
  TrendingUp,
  HelpCircle,
  RefreshCw,
  ChevronRight,
} from "lucide-react";

export interface PredictiveInsights {
  top_recurring_issue: string;
  highest_risk_department: string;
  resolution_bottleneck: string;
  community_hotspot: string;
  prediction: string;
  recommendation: string;
  confidence: number;
}

interface InsightCardProps {
  insights: PredictiveInsights | null;
  loading: boolean;
  onRefresh: () => void;
}

export const InsightCard: React.FC<InsightCardProps> = ({
  insights,
  loading,
  onRefresh,
}) => {
  return (
    <div className="panel" id="ai-predictive-insights-card">
      {/* Background radial highlight */}
      <div className="absolute top-0 right-0 w-[200px] h-[200px] rounded-full bg-[var(--primary)] opacity-5 blur-3xl" />

      {/* Header */}
      <div className="flex items-center justify-between mb-4 pb-2 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-5 h-5 text-[var(--primary)] shrink-0" />
          <h3 className="text-[14px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Gemini Predictive Analytics
          </h3>
        </div>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="p-1.5 rounded-full hover:bg-[var(--bg-elevated-hover)] border border-[var(--border-subtle)] flex items-center justify-center transition-colors text-[var(--text-muted)]"
          title="Regenerate predictive analytics"
          id="regenerate-insights-btn"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[var(--primary)]" : ""}`}
          />
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-10 gap-3">
          <div className="loading-bar w-[120px]" />
          <p className="text-xs text-muted mono animate-pulse">
            Running semantic risk modelling...
          </p>
        </div>
      ) : !insights ? (
        <div className="py-8 text-center flex flex-col items-center gap-2">
          <TrendingUp className="w-8 h-8 text-muted opacity-45" />
          <p className="text-xs text-muted">
            Generate dynamic city risk analytics by clicking refresh.
          </p>
          <button
            onClick={onRefresh}
            className="primary-button primary-button--sm mt-2"
          >
            Generate Insights
          </button>
        </div>
      ) : (
        <div className="flex flex-col text-xs gap-4">
          {/* Quick Metrics */}
          <div className="grid grid-cols-2 gap-4">
            <div className="card-nested border-none bg-[var(--bg-elevated)] p-4 rounded-[var(--radius-md)] flex flex-col gap-1">
              <p className="text-[10px] text-[var(--text-muted)] font-bold tracking-wider uppercase">
                Hotspot Proximity
              </p>
              <p className="text-[13px] font-bold text-[var(--text-secondary)]">
                {insights.community_hotspot || "N/A"}
              </p>
            </div>
            <div className="card-nested border-none bg-[var(--bg-elevated)] p-4 rounded-[var(--radius-md)] flex flex-col gap-1">
              <p className="text-[10px] text-[var(--text-muted)] font-bold tracking-wider uppercase">
                Vulnerable Dept
              </p>
              <p className="text-[13px] font-bold text-[var(--critical)]">
                {insights.highest_risk_department || "N/A"}
              </p>
            </div>
          </div>

          {/* Core Prediction */}
          <div className="relative bg-[var(--primary-dim)] rounded-[var(--radius-md)] p-4">
            <div className="absolute top-4 right-4 flex items-center gap-1 text-[var(--primary)] font-bold font-mono text-[9px]">
              <span>{insights.confidence || 85}% Conf</span>
            </div>
            <p className="text-[11px] text-[var(--primary)] font-extrabold uppercase mb-2 tracking-wider">
              Risk Prediction
            </p>
            <p className="text-[var(--text-secondary)] leading-relaxed italic text-[13px]">
              "{insights.prediction}"
            </p>
          </div>

          {/* Action Recommendation */}
          <div className="bg-[var(--success-dim)] rounded-[var(--radius-md)] p-4">
            <p className="text-[11px] text-[var(--success)] font-extrabold uppercase tracking-wider mb-2 font-mono">
              Recommended Action
            </p>
            <div className="flex items-start gap-2 text-[var(--text-secondary)] leading-relaxed text-[13px]">
              <ChevronRight className="w-4 h-4 text-[var(--success)] shrink-0 mt-0.5" />
              <span>{insights.recommendation}</span>
            </div>
          </div>

          {/* Diagnostics footer */}
          <div className="text-[12px] text-[var(--text-muted)] mt-2 font-mono">
            <span>
              Primary driver:{" "}
              <span className="text-[var(--text-secondary)]">
                {insights.top_recurring_issue || "General data"}
              </span>
            </span>
            <br />
            <span>
              Bottleneck:{" "}
              <span className="text-[var(--text-secondary)]">
                {insights.resolution_bottleneck || "None detected"}
              </span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
