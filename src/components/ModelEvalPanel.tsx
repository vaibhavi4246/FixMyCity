import React from "react";
import { Terminal, CheckCircle2, ChevronRight, Activity } from "lucide-react";

interface ModelEvalResult {
  model: string;
  success: boolean;
  latencyMs: number;
  data?: {
    issue_type: string;
    severity: string;
    department: string;
    description: string;
    confidence: number;
  };
  error?: string;
}

interface ModelEvalPanelProps {
  results: ModelEvalResult[];
  agreementScore: number;
  winningModel: string;
}

export const ModelEvalPanel: React.FC<ModelEvalPanelProps> = ({
  results,
  agreementScore,
  winningModel,
}) => {
  return (
    <div
      className="panel bg-sunken border-subtle p-4 mt-2"
      id="model-eval-transparency-panel"
    >
      {/* Title */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1.5">
          <Terminal className="w-4 h-4 text-blue-400 shrink-0" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-secondary">
            Multi-Model Evaluation Harness
          </h4>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-muted mono">Agreement:</span>
          <span
            className={`px-2 py-0.5 rounded text-[10px] font-extrabold mono ${
              agreementScore >= 75
                ? "bg-green-500/15 text-green-400"
                : agreementScore >= 50
                  ? "bg-amber-500/15 text-amber-400"
                  : "bg-red-500/15 text-red-400"
            }`}
          >
            {agreementScore}%
          </span>
        </div>
      </div>

      {/* Comparison Table */}
      <div className="overflow-x-auto rounded-lg border border-muted bg-surface">
        <table className="model-eval-table">
          <thead>
            <tr>
              <th>Model Pipeline</th>
              <th>Issue Type</th>
              <th>Severity</th>
              <th>Conf.</th>
              <th>Latency</th>
            </tr>
          </thead>
          <tbody>
            {results.map((res, idx) => {
              const isWinner = res.model === winningModel;
              return (
                <tr key={idx} className={isWinner ? "winner" : ""}>
                  <td className="mono font-semibold py-2">
                    <div className="flex items-center gap-1.5">
                      {isWinner && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                      )}
                      <span>{res.model}</span>
                    </div>
                  </td>
                  <td>
                    {res.success && res.data ? (
                      <span className="font-medium text-secondary">
                        {res.data.issue_type}
                      </span>
                    ) : (
                      <span className="text-red-400 italic">Error</span>
                    )}
                  </td>
                  <td>
                    {res.success && res.data ? (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          res.data.severity === "Critical"
                            ? "bg-red-500/15 text-red-400"
                            : res.data.severity === "Medium"
                              ? "bg-amber-500/15 text-amber-400"
                              : "bg-green-500/15 text-green-400"
                        }`}
                      >
                        {res.data.severity}
                      </span>
                    ) : (
                      <span className="text-text-muted">-</span>
                    )}
                  </td>
                  <td className="mono text-[11px]">
                    {res.success && res.data ? `${res.data.confidence}%` : "-"}
                  </td>
                  <td className="mono text-[11px] text-muted text-right pr-3">
                    <span className="flex items-center justify-end gap-1">
                      <Activity className="w-3 h-3 text-muted shrink-0" />
                      {res.latencyMs}ms
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="text-[10px] text-muted italic mt-2.5 flex items-center gap-1">
        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        Majority voting picked{" "}
        <span className="text-blue-400 font-bold mono">{winningModel}</span> as
        pipeline winner.
      </div>
    </div>
  );
};
