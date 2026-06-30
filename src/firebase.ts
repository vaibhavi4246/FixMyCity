import { initializeApp, getApp, getApps } from "firebase/app";
import { getFirestore, collection } from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

let db: any = null;
let auth: any = null;
let googleProvider: any = null;
let firebaseReady = false;

// Async initializer to fetch credentials from the backend dynamically
export async function initFirebase() {
  if (firebaseReady) {
    return { db, auth, googleProvider, firebaseReady: true };
  }
  try {
    const res = await fetch("/api/firebase-config");
    if (!res.ok) {
      throw new Error("HTTP error " + res.status);
    }
    const config = await res.json();
    if (config && config.apiKey) {
      const app = getApps().length === 0 ? initializeApp(config) : getApp();
      db = getFirestore(app);
      auth = getAuth(app);
      googleProvider = new GoogleAuthProvider();
      firebaseReady = true;
      console.log("[FixMyCity Firebase] Client initialized successfully.");
    } else {
      console.warn(
        "[FixMyCity Firebase] Running in fallback demo mode (No API Key).",
      );
    }
  } catch (err) {
    console.error(
      "[FixMyCity Firebase] Initialization failed, using fallback demo mode:",
      err,
    );
  }
  return { db, auth, googleProvider, firebaseReady };
}

export function getIssuesCollection() {
  if (!db) return null;
  return collection(db, "issues");
}

export function getTelemetryCollection() {
  if (!db) return null;
  return collection(db, "telemetry");
}

export { db, auth, googleProvider, firebaseReady };
