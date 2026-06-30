import { db } from "../firebase";
import {
  collection,
  addDoc,
  serverTimestamp,
  getDocs,
  query,
  orderBy,
  limit,
} from "firebase/firestore";

export interface TelemetryRecord {
  callType:
    | "vision"
    | "letter"
    | "insights"
    | "embedding"
    | "eval"
    | "verify-resolution";
  model: string;
  latencyMs: number;
  success: boolean;
  fallbackTriggered: boolean;
  timestamp?: any;
}

const LOCAL_TELEMETRY_KEY = "fmc_telemetry_logs";

// Log a Gemini call
export async function logTelemetryCall(record: TelemetryRecord): Promise<void> {
  const timestamp = new Date();

  // 1. Write to Firestore if connected
  if (db) {
    try {
      const colRef = collection(db, "telemetry");
      await addDoc(colRef, {
        ...record,
        timestamp: serverTimestamp(),
      });
      return;
    } catch (err) {
      console.warn(
        "[Telemetry] Failed to write to Firestore, saving locally instead:",
        err,
      );
    }
  }

  // 2. Write to LocalStorage fallback
  try {
    const raw = localStorage.getItem(LOCAL_TELEMETRY_KEY);
    const logs: TelemetryRecord[] = raw ? JSON.parse(raw) : [];
    logs.unshift({ ...record, timestamp: timestamp.toISOString() });
    // Keep max 100 entries locally
    localStorage.setItem(
      LOCAL_TELEMETRY_KEY,
      JSON.stringify(logs.slice(0, 100)),
    );
  } catch (err) {
    console.error("[Telemetry] Failed to save locally:", err);
  }
}

// Fetch recent 50 telemetry logs
export async function fetchTelemetryLogs(): Promise<TelemetryRecord[]> {
  if (db) {
    try {
      const colRef = collection(db, "telemetry");
      const q = query(colRef, orderBy("timestamp", "desc"), limit(50));
      const snap = await getDocs(q);
      const results: TelemetryRecord[] = [];
      snap.forEach((doc) => {
        const data = doc.data();
        results.push({
          callType: data.callType,
          model: data.model,
          latencyMs: data.latencyMs,
          success: data.success,
          fallbackTriggered: data.fallbackTriggered,
          timestamp: data.timestamp?.toDate() || new Date(),
        });
      });
      return results;
    } catch (err) {
      console.warn(
        "[Telemetry] Firestore read failed, reading local logs:",
        err,
      );
    }
  }

  // Read LocalStorage fallback
  try {
    const raw = localStorage.getItem(LOCAL_TELEMETRY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return parsed.map((item: any) => ({
        ...item,
        timestamp: new Date(item.timestamp),
      }));
    }
  } catch (err) {
    console.error("[Telemetry] Failed to parse local logs:", err);
  }

  return [];
}
