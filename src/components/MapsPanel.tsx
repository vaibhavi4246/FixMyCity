import React, { useEffect, useState, useRef } from "react";
import {
  MapPin,
  Info,
  RefreshCw,
  Compass,
  ShieldAlert,
  CheckCircle2,
  Navigation,
} from "lucide-react";
import { Issue } from "../services/issues";
import { SEVERITY_META } from "../services/router";
import { HeatmapToggle } from "./HeatmapToggle";

interface MapsPanelProps {
  issues: Issue[];
  selectedIssue: Issue | null;
  onSelectIssue: (issue: Issue) => void;
  heatmapMode: boolean;
  setHeatmapMode: (mode: boolean) => void;
}

export const MapsPanel: React.FC<MapsPanelProps> = ({
  issues,
  selectedIssue,
  onSelectIssue,
  heatmapMode,
  setHeatmapMode,
}) => {
  const [apiKey, setApiKey] = useState<string>("");
  const [mapsLoaded, setMapsLoaded] = useState<boolean>(false);
  const [mapsError, setMapsError] = useState<boolean>(false);
  const mapRef = useRef<HTMLDivElement>(null);

  // Fetch Maps API Key
  useEffect(() => {
    fetch("/api/gmaps-key")
      .then((res) => res.json())
      .then((data) => {
        if (data && data.key) {
          setApiKey(data.key);
          loadGoogleMapsScript(data.key);
        } else {
          console.warn(
            "Google Maps API key not found in server env. Operating in blueprint grid fallback.",
          );
          setMapsError(true);
        }
      })
      .catch((err) => {
        console.error("Failed to load maps key:", err);
        setMapsError(true);
      });
  }, []);

  const loadGoogleMapsScript = (key: string) => {
    // Check if google maps object is already fully initialized
    if ((window as any).google && (window as any).google.maps) {
      setMapsLoaded(true);
      return;
    }

    // Check if script tag is already in the document (but maybe not finished loading)
    const existingScript = document.querySelector(
      'script[src*="maps.googleapis.com"]',
    );
    if (existingScript || (window as any).__googleMapsScriptLoading) {
      const script =
        existingScript ||
        document.querySelector('script[src*="maps.googleapis.com"]');
      if (script) {
        script.addEventListener("load", () => setMapsLoaded(true));
        script.addEventListener("error", () => setMapsError(true));
      } else {
        const interval = setInterval(() => {
          const s = document.querySelector(
            'script[src*="maps.googleapis.com"]',
          );
          if (s) {
            clearInterval(interval);
            s.addEventListener("load", () => setMapsLoaded(true));
            s.addEventListener("error", () => setMapsError(true));
          }
        }, 50);
      }
      return;
    }

    (window as any).__googleMapsScriptLoading = true;

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${key}&v=weekly&libraries=marker`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      setMapsLoaded(true);
    };
    script.onerror = () => {
      setMapsError(true);
    };
    document.head.appendChild(script);
  };

  // Google Maps Actual Render Loop
  useEffect(() => {
    if (!mapsLoaded || !mapRef.current || !apiKey) return;

    try {
      const center = selectedIssue?.location?.lat
        ? { lat: selectedIssue.location.lat, lng: selectedIssue.location.lng }
        : { lat: 40.7128, lng: -74.006 }; // center NY

      const map = new (window as any).google.maps.Map(mapRef.current, {
        center,
        zoom: 13,
        mapId: "DEMO_MAP_ID", // Required for AdvancedMarkerElement
        mapTypeControl: false,
        fullscreenControl: false,
        streetViewControl: false,
      });

      // Render Pins or Heatmaps
      if (heatmapMode) {
        // Pseudo Heatmap using Circles (HeatmapLayer is deprecated in Maps JS API)
        issues
          .filter((i) => i.location?.lat && i.location?.lng)
          .forEach((i) => {
            const weight =
              i.severity === "Critical" ? 3 : i.severity === "Medium" ? 2 : 1;
            const color =
              i.severity === "Critical"
                ? "#f0586a"
                : i.severity === "Medium"
                ? "#f5a623"
                : "#3ecf8e";

            new (window as any).google.maps.Circle({
              strokeOpacity: 0,
              fillColor: color,
              fillOpacity: 0.15 * weight,
              map,
              center: i.location,
              radius: 150 * weight,
            });
          });
      } else {
        // Advanced pins mode
        issues
          .filter((i) => i.location?.lat && i.location?.lng)
          .forEach((issue) => {
            const isSelected = selectedIssue?.id === issue.id;
            const sevMeta =
              SEVERITY_META[issue.severity] || SEVERITY_META.Medium;

            const pinElement = new (
              window as any
            ).google.maps.marker.PinElement({
              background: sevMeta.color,
              borderColor: isSelected ? "#ffffff" : sevMeta.color,
              glyphColor: "#ffffff",
              scale: isSelected ? 1.25 : 1.0,
            });

            const marker = new (
              window as any
            ).google.maps.marker.AdvancedMarkerElement({
              position: { lat: issue.location.lat, lng: issue.location.lng },
              map,
              content: pinElement.element,
              title: issue.issue_type,
            });

            // Handle clicking pins
            marker.addListener("click", () => {
              onSelectIssue(issue);
            });
          });
      }
    } catch (err) {
      console.error("Error setting up Google Map instance:", err);
      setMapsError(true);
    }
  }, [mapsLoaded, issues, selectedIssue, heatmapMode, apiKey]);

  // ────────────────────────────────────────
  // BLUEPRINT INTERACTIVE GRID FALLBACK
  // ────────────────────────────────────────

  // Map coordinates (lat 40.70 to 40.73, lng -74.03 to -74.00) to relative percentages
  const getRelativeOffset = (lat: number | null, lng: number | null) => {
    if (lat == null || lng == null) return { x: 50, y: 50 };
    // Hardcoded bounding boxes representing NYC Financial/Tribeca area
    const minLat = 40.705;
    const maxLat = 40.725;
    const minLng = -74.025;
    const maxLng = -73.995;

    const yPercent = 100 - ((lat - minLat) / (maxLat - minLat)) * 100;
    const xPercent = ((lng - minLng) / (maxLng - minLng)) * 100;

    return {
      x: Math.max(10, Math.min(90, xPercent)),
      y: Math.max(10, Math.min(90, yPercent)),
    };
  };

  return (
    <div
      className="h-full bg-[var(--bg-surface)] p-0 flex flex-col relative overflow-hidden rounded-[var(--radius-lg)]"
      id="maps-visualization-panel"
    >
      {/* Upper bar with Heatmap controller and compass details */}
      <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between pointer-events-none">
        <div className="pointer-events-auto">
          <HeatmapToggle
            heatmapMode={heatmapMode}
            setHeatmapMode={setHeatmapMode}
          />
        </div>

        <div className="flex items-center gap-1.5 text-[10px] font-extrabold mono text-muted/80 tracking-wider uppercase">
          <Compass className="w-3.5 h-3.5 text-muted/60 animate-spin-slow" />
          <span>NYC GRID-13</span>
        </div>
      </div>

      {/* Map body */}
      <div className="w-full relative h-[480px]">
        {mapsLoaded && !mapsError ? (
          /* Actual Google Maps Container */
          <div
            ref={mapRef}
            className="w-full h-full"
            id="real-google-map"
          />
        ) : (
          /* Interactive Blueprint Fallback Grid */
          <div
            className="absolute inset-0 w-full h-full bg-[#0c0f14] overflow-hidden"
            id="blueprint-map-fallback"
          >
            {/* Tech-grid overlay lines */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:24px_24px]" />
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.04)_120px,transparent_120px),linear-gradient(90deg,rgba(255,255,255,0.04)_120px,transparent_120px)] bg-[size:120px_120px]" />

            {/* Stylized streets visual */}
            <svg className="absolute inset-0 w-full h-full opacity-10 pointer-events-none">
              <line
                x1="10%"
                y1="0%"
                x2="10%"
                y2="100%"
                stroke="white"
                strokeWidth="2"
              />
              <line
                x1="40%"
                y1="0%"
                x2="40%"
                y2="100%"
                stroke="white"
                strokeWidth="3"
              />
              <line
                x1="75%"
                y1="0%"
                x2="75%"
                y2="100%"
                stroke="white"
                strokeWidth="2"
                strokeDasharray="4"
              />
              <line
                x1="0%"
                y1="30%"
                x2="100%"
                y2="30%"
                stroke="white"
                strokeWidth="3"
              />
              <line
                x1="0%"
                y1="65%"
                x2="100%"
                y2="65%"
                stroke="white"
                strokeWidth="2"
              />
              <line
                x1="0%"
                y1="85%"
                x2="100%"
                y2="85%"
                stroke="white"
                strokeWidth="2"
              />
              {/* Central Circle */}
              <circle
                cx="40%"
                cy="65%"
                r="60"
                fill="none"
                stroke="white"
                strokeWidth="2.5"
              />
            </svg>

            {/* Glowing heat pockets in heatmap mode */}
            {heatmapMode && (
              <div className="absolute inset-0 pointer-events-none">
                {issues
                  .filter((i) => i.location?.lat && i.location?.lng)
                  .map((issue) => {
                    const offset = getRelativeOffset(
                      issue.location.lat,
                      issue.location.lng,
                    );
                    const isCritical = issue.severity === "Critical";
                    return (
                      <div
                        key={`heat-${issue.id}`}
                        className={`absolute w-36 h-36 rounded-full blur-[40px] opacity-25 translate-x-[-50%] translate-y-[-50%] ${
                          isCritical ? "bg-red-500" : "bg-yellow-500"
                        }`}
                        style={{ left: `${offset.x}%`, top: `${offset.y}%` }}
                      />
                    );
                  })}
              </div>
            )}

            {/* Dynamic Pins */}
            {!heatmapMode &&
              issues
                .filter((i) => i.location?.lat && i.location?.lng)
                .map((issue) => {
                  const offset = getRelativeOffset(
                    issue.location.lat,
                    issue.location.lng,
                  );
                  const isSelected = selectedIssue?.id === issue.id;
                  const sevMeta =
                    SEVERITY_META[issue.severity] || SEVERITY_META.Medium;

                  return (
                    <button
                      key={issue.id}
                      onClick={() => onSelectIssue(issue)}
                      className="absolute translate-x-[-50%] translate-y-[-50%] p-1.5 focus:outline-none z-10 group"
                      style={{ left: `${offset.x}%`, top: `${offset.y}%` }}
                      id={`blueprint-pin-${issue.id}`}
                    >
                      {/* Glow Ring */}
                      <div
                        className={`absolute inset-0 rounded-full blur-sm transition-all duration-300 ${
                          isSelected
                            ? "bg-white opacity-80 scale-150 animate-ping"
                            : "bg-black/30 group-hover:scale-125"
                        }`}
                      />
                      {/* Active Pin Dot */}
                      <div
                        className="w-4 h-4 rounded-full border border-white flex items-center justify-center shadow-lg relative"
                        style={{ backgroundColor: sevMeta.color }}
                      >
                        <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      </div>

                      {/* Floating mini info on hover */}
                      <div className="absolute bottom-6 left-1/2 translate-x-[-50%] bg-slate-900 border border-slate-700/60 text-[9px] text-white py-1 px-2 rounded shadow-xl whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-30">
                        <p className="font-bold">{issue.issue_type}</p>
                        <p className="opacity-75">{issue.department}</p>
                      </div>
                    </button>
                  );
                })}

            {/* Fallback API note overlay at the bottom */}
            <div className="absolute bottom-3 left-3 right-3 bg-black/60 backdrop-blur p-2.5 rounded-lg border border-white/5 flex items-center gap-2 text-[10px] text-white">
              <Info className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <span>
                {apiKey
                  ? "Google Maps API loading failed. Rendering local grid matrix instead."
                  : "VITE_GMAPS_API_KEY is not defined. Active blueprint coordinate matrix fallback initiated."}
              </span>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
