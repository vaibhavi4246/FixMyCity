export interface AnalysisResult {
  issue_type: string;
  severity: "Critical" | "Medium" | "Low";
  department: string;
  description: string;
  confidence: number;
}

export interface TelemetryLog {
  model: string;
  latencyMs: number;
  fallbackTriggered: boolean;
  success: boolean;
}

// Convert a standard HTML File object to a Base64 string (stripping metadata prefix)
export function fileToBase64(
  file: File,
): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const resultStr = reader.result as string;
      // Extract the raw base64 portion
      const base64 = resultStr.split(",")[1];
      resolve({ base64, mimeType: file.type });
    };
    reader.onerror = (error) => reject(error);
  });
}

// Proxies to server to analyze issue image via Gemini Vision API
export async function analyzeImageBase64(
  base64: string,
  mimeType: string,
  transcript?: string,
): Promise<{ analysis: AnalysisResult; telemetry: TelemetryLog }> {
  const res = await fetch("/api/analyze-image", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ base64, mimeType, transcript }),
  });

  if (!res.ok) {
    const errObj = await res.json().catch(() => ({}));
    throw new Error(
      errObj.error || `Server returned error status ${res.status}`,
    );
  }

  return res.json();
}

// Proxies to server to run multi-model comparison on the issue photo
export async function analyzeImageMultiModel(
  base64: string,
  mimeType: string,
): Promise<{ results: any[]; agreementScore: number; winningModel: string }> {
  const res = await fetch("/api/analyze-image-multimodel", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ base64, mimeType }),
  });

  if (!res.ok) {
    const errObj = await res.json().catch(() => ({}));
    throw new Error(
      errObj.error || `Server returned error status ${res.status}`,
    );
  }

  return res.json();
}

// Proxies to server to draft complaint letter
export async function draftComplaintLetter(issueData: {
  issue_type: string;
  severity: string;
  department: string;
  description: string;
}): Promise<{ letter: string; telemetry: TelemetryLog }> {
  const res = await fetch("/api/draft-complaint", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(issueData),
  });

  if (!res.ok) {
    const errObj = await res.json().catch(() => ({}));
    throw new Error(
      errObj.error || `Server returned error status ${res.status}`,
    );
  }

  return res.json();
}

// Proxies to server to generate predictive insights on dashboard
export async function generatePredictiveInsights(
  issues: any[],
): Promise<{ insights: any; telemetry: TelemetryLog }> {
  const res = await fetch("/api/predictive-insights", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ issues }),
  });

  if (!res.ok) {
    const errObj = await res.json().catch(() => ({}));
    throw new Error(
      errObj.error || `Server returned error status ${res.status}`,
    );
  }

  return res.json();
}

// Proxies to server to generate vector embeddings for semantic deduplication
export async function generateEmbedding(
  text: string,
): Promise<{ embedding: number[]; telemetry: TelemetryLog }> {
  const res = await fetch("/api/generate-embedding", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });

  if (!res.ok) {
    const errObj = await res.json().catch(() => ({}));
    throw new Error(
      errObj.error || `Server returned error status ${res.status}`,
    );
  }

  return res.json();
}

// Proxies to server to compare before & after photo and verify resolution
export async function verifyResolutionPhoto(
  beforeDescription: string,
  afterBase64: string,
  mimeType: string,
): Promise<{
  verification: { resolved: boolean; confidence: number; notes: string };
  telemetry: TelemetryLog;
}> {
  const res = await fetch("/api/verify-resolution", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ beforeDescription, afterBase64, mimeType }),
  });

  if (!res.ok) {
    const errObj = await res.json().catch(() => ({}));
    throw new Error(
      errObj.error || `Server returned error status ${res.status}`,
    );
  }

  return res.json();
}
