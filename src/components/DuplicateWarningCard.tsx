import React from "react";
import { AlertTriangle, MapPin, Layers, Merge, ArrowRight } from "lucide-react";
import { DuplicateCandidate } from "../services/embeddings";

interface DuplicateWarningCardProps {
  candidate: DuplicateCandidate;
  onSelectMerge: () => void;
  onSelectNew: () => void;
}

export const DuplicateWarningCard: React.FC<DuplicateWarningCardProps> = ({
  candidate,
  onSelectMerge,
  onSelectNew,
}) => {
  const overlapPercent = Math.round(candidate.similarity * 100);
  const distance = candidate.distanceMeters;

  return (
    <div
      className="duplicate-warning-card panel border-amber-500/30 bg-amber-500/5 flex flex-col gap-3"
      id="duplicate-alert-card"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <div>
          <h4 className="text-sm font-bold text-amber-400">
            Potential Duplicate Detected
          </h4>
          <p className="text-xs text-secondary mt-0.5 leading-relaxed">
            Our civic semantic model found an active report nearby covering a
            very similar issue.
          </p>
        </div>
      </div>

      {/* Existing Duplicated Issue Summary */}
      <div className="bg-sunken border border-muted p-3 rounded-lg flex flex-col gap-1.5 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded text-[10px] uppercase">
            {candidate.issue.issue_type}
          </span>
          <div className="flex items-center gap-2 text-muted text-[10px] mono">
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3 text-red-400" />
              {distance}m away
            </span>
            <span className="flex items-center gap-1 text-emerald-400 font-bold">
              <Layers className="w-3 h-3 text-emerald-400" />
              {overlapPercent}% Match
            </span>
          </div>
        </div>
        <p className="text-secondary italic line-clamp-2">
          "{candidate.issue.description}"
        </p>
        <div className="text-[10px] text-muted">
          Current status:{" "}
          <span className="font-bold text-primary">
            {candidate.issue.status}
          </span>{" "}
          • Upvotes:{" "}
          <span className="font-bold text-primary">
            {candidate.issue.upvotes}
          </span>
        </div>
      </div>

      {/* Decision actions */}
      <div className="flex flex-col sm:flex-row gap-2 mt-1">
        <button
          type="button"
          onClick={onSelectMerge}
          className="flex-1 primary-button primary-button--outline hover:bg-amber-500/10 hover:border-amber-500/50 flex items-center justify-center gap-1 text-xs py-2 h-auto"
          id="merge-duplicate-btn"
        >
          <Merge className="w-3.5 h-3.5 text-amber-400" />
          Yes, same issue — Merge & Upvote
        </button>

        <button
          type="button"
          onClick={onSelectNew}
          className="flex-1 primary-button primary-button--sm flex items-center justify-center gap-1 text-xs py-2 h-auto"
          id="ignore-duplicate-btn"
        >
          No, this is different — File Separately
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
