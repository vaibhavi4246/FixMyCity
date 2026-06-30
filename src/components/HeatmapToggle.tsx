import React from "react";
import { MapPin, Flame } from "lucide-react";

interface HeatmapToggleProps {
  heatmapMode: boolean;
  setHeatmapMode: (mode: boolean) => void;
}

export const HeatmapToggle: React.FC<HeatmapToggleProps> = ({
  heatmapMode,
  setHeatmapMode,
}) => {
  return (
    <div
      className="card-nested !p-1 flex items-center w-fit gap-1"
      id="map-viz-toggle-selector"
    >
      <button
        type="button"
        onClick={() => setHeatmapMode(false)}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-sm)] text-[11px] font-bold uppercase tracking-wider transition-all ${
          !heatmapMode
            ? "bg-[var(--primary)] text-white"
            : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated-hover)]"
        }`}
        id="pin-view-btn"
      >
        <MapPin className="w-3.5 h-3.5 shrink-0" />
        Pin Map
      </button>

      <button
        type="button"
        onClick={() => setHeatmapMode(true)}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-sm)] text-[11px] font-bold uppercase tracking-wider transition-all ${
          heatmapMode
            ? "bg-[var(--primary)] text-white"
            : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated-hover)]"
        }`}
        id="heatmap-view-btn"
      >
        <Flame className="w-3.5 h-3.5 shrink-0" />
        Density Heatmap
      </button>
    </div>
  );
};
