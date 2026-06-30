import React, { useState, useEffect } from "react";
import {
  Camera,
  Sparkles,
  MapPin,
  CheckCircle2,
  ChevronRight,
  RefreshCw,
  Layers,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Mail,
  ClipboardCheck,
  AlertTriangle,
} from "lucide-react";
import { PhotoUploader } from "../components/PhotoUploader";
import { VoiceRecorder } from "../components/VoiceRecorder";
import {
  analyzeImageBase64,
  analyzeImageMultiModel,
  draftComplaintLetter,
  generateEmbedding,
} from "../services/gemini";
import { routeIssue, computeSlaStatus } from "../services/router";
import {
  findPossibleDuplicates,
  DuplicateCandidate,
} from "../services/embeddings";
import { createIssue, mergeIntoExisting, Issue } from "../services/issues";
import { logTelemetryCall } from "../services/telemetry";
import { DuplicateWarningCard } from "../components/DuplicateWarningCard";
import { ModelEvalPanel } from "../components/ModelEvalPanel";

interface ReportProps {
  issues: Issue[];
  currentUserId: string;
  currentUserName: string;
  currentUserEmail: string;
  currentUserPhoto: string;
  onNavigateHome: () => void;
  onRefreshIssues: () => void;
}

export const Report: React.FC<ReportProps> = ({
  issues,
  currentUserId,
  currentUserName,
  currentUserEmail,
  currentUserPhoto,
  onNavigateHome,
  onRefreshIssues,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitted, setSubmitted] = useState(false);

  // Capture variables
  const [fileData, setFileData] = useState<{
    file: File;
    base64: string;
    mimeType: string;
  } | null>(null);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [runModelComparison, setRunModelComparison] = useState(false);

  // AI Pipeline output variables
  const [analysis, setAnalysis] = useState<any | null>(null);
  const [modelEvalResult, setModelEvalResult] = useState<any | null>(null);
  const [routing, setRouting] = useState<any | null>(null);
  const [letter, setLetter] = useState<string>("");
  const [embedding, setEmbedding] = useState<number[]>([]);
  const [duplicateCandidates, setDuplicateCandidates] = useState<
    DuplicateCandidate[]
  >([]);

  // Automatic reset timer handle
  useEffect(() => {
    let timer: any;
    if (submitted) {
      timer = setTimeout(() => {
        // Reset full state
        setStep(1);
        setFileData(null);
        setVoiceTranscript("");
        setAnalysis(null);
        setModelEvalResult(null);
        setRouting(null);
        setLetter("");
        setEmbedding([]);
        setDuplicateCandidates([]);
        setSubmitted(false);
        onNavigateHome();
      }, 4000); // 4 seconds reset
    }
    return () => clearTimeout(timer);
  }, [submitted, onNavigateHome]);

  // Phase 2: Run Vision analysis and Deduplication Checks
  const handleRunAIEngine = async () => {
    if (!fileData) {
      setErrorMsg(
        "Please upload or drag-and-drop an issue photograph before proceeding.",
      );
      return;
    }

    setLoading(true);
    setErrorMsg("");
    setLoadingMsg("Running Gemini Vision AI models...");

    try {
      // 1. Analyze image
      const result = await analyzeImageBase64(
        fileData.base64,
        fileData.mimeType,
        voiceTranscript,
      );
      const parsedAnalysis = result.analysis;
      setAnalysis(parsedAnalysis);

      // Log telemetry of main call
      await logTelemetryCall({
        callType: "vision",
        model: result.telemetry.model,
        latencyMs: result.telemetry.latencyMs,
        success: result.telemetry.success,
        fallbackTriggered: result.telemetry.fallbackTriggered,
      });

      // 2. Optionally run multi-model comparative eval (transparency panel)
      if (runModelComparison) {
        setLoadingMsg("Evaluating parallel multi-model vision pipeline...");
        const evalRes = await analyzeImageMultiModel(
          fileData.base64,
          fileData.mimeType,
        );
        setModelEvalResult(evalRes);

        // Log telemetry for comparison
        await logTelemetryCall({
          callType: "eval",
          model: "Multi-Model-Harness",
          latencyMs: evalRes.results.reduce(
            (acc, curr) => acc + curr.latencyMs,
            0,
          ),
          success: true,
          fallbackTriggered: false,
        });
      }

      // 3. Generate Semantic Text Embedding for Deduplication Check
      setLoadingMsg("Generating semantic vector embeddings...");
      const textToEmbed = `${parsedAnalysis.issue_type}: ${parsedAnalysis.description}`;
      const embRes = await generateEmbedding(textToEmbed);
      setEmbedding(embRes.embedding);

      // Log embedding telemetry
      await logTelemetryCall({
        callType: "embedding",
        model: embRes.telemetry.model,
        latencyMs: embRes.telemetry.latencyMs,
        success: embRes.telemetry.success,
        fallbackTriggered: embRes.telemetry.fallbackTriggered,
      });

      // 4. Extract Location and Query Duplicates
      setLoadingMsg("Scanning local registry for duplicate reports...");

      // Get current GPS location (Optional timeout 8s)
      let location: { lat: number | null; lng: number | null } = {
        lat: 40.7128,
        lng: -74.006,
      }; // NY default fallback
      try {
        const coords: any = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve(pos.coords),
            (err) => reject(err),
            { timeout: 8000 },
          );
        });
        location = { lat: coords.latitude, lng: coords.longitude };
      } catch (locErr) {
        console.warn(
          "[GPS Warning] Location failed, defaulting to city center:",
          locErr,
        );
      }

      // Check duplicate matches
      const candidates = findPossibleDuplicates(
        embRes.embedding,
        location,
        issues as any,
      );
      setDuplicateCandidates(candidates);

      // Advance step
      if (candidates.length > 0) {
        setStep(3); // Go to duplicate warning page
      } else {
        // Proceed straight to auto-routing and complaint letter
        await handleComputeRoutingAndLetter(parsedAnalysis, location);
      }
    } catch (err: any) {
      console.error("AI Pipeline failed:", err);
      // Format developer errors user-friendly
      if (err.message?.includes("Quota") || err.message?.includes("429")) {
        setErrorMsg(
          "API Rate Limit (429) hit. Please wait a few seconds, or register your custom GEMINI_API_KEY in the Settings menu.",
        );
      } else if (
        err.message?.includes("Region") ||
        err.message?.includes("404")
      ) {
        setErrorMsg(
          "Gemini model region restriction (404) or bad api endpoint.",
        );
      } else {
        setErrorMsg(`AI systems analysis failed: ${err.message || err}`);
      }
    } finally {
      setLoading(false);
    }
  };

  // Phase 4: Compute department routing and draft complaint letter
  const handleComputeRoutingAndLetter = async (
    parsedAnalysis: any,
    location: { lat: number | null; lng: number | null },
  ) => {
    setLoading(true);
    setLoadingMsg("Auto-routing to city department & drafting letter...");

    try {
      const routed = routeIssue(parsedAnalysis);
      setRouting({ ...routed, location });

      // Call Gemini complaint letter draft proxy
      const letterRes = await draftComplaintLetter({
        issue_type: parsedAnalysis.issue_type,
        severity: parsedAnalysis.severity,
        department: parsedAnalysis.department,
        description: parsedAnalysis.description,
      });
      setLetter(letterRes.letter);

      // Log letter telemetry
      await logTelemetryCall({
        callType: "letter",
        model: letterRes.telemetry.model,
        latencyMs: letterRes.telemetry.latencyMs,
        success: letterRes.telemetry.success,
        fallbackTriggered: letterRes.telemetry.fallbackTriggered,
      });

      setStep(4); // Advance to Route/Letter confirmation view
    } catch (err: any) {
      console.error("Routing/letter failed:", err);
      setErrorMsg(`Failed to draft complaint letter: ${err.message || err}`);
    } finally {
      setLoading(false);
    }
  };

  // Merge report directly into existing report and bypass creating a duplicate
  const handleMergeDuplicate = async (targetIssueId: string) => {
    setLoading(true);
    setLoadingMsg("Merging report and appending citizen upvote...");
    try {
      await mergeIntoExisting(targetIssueId, currentUserId);
      onRefreshIssues();
      setSubmitted(true);
      setStep(5);
    } catch (err: any) {
      setErrorMsg(`Failed to merge reports: ${err.message || err}`);
    } finally {
      setLoading(false);
    }
  };

  // Final submit report payload creation
  const handleSubmitReport = async () => {
    setLoading(true);
    setLoadingMsg("Logging verified complaint to Firestore city register...");

    try {
      const issueInput = {
        issue_type: analysis.issue_type,
        severity: analysis.severity,
        department: analysis.department,
        description: analysis.description,
        complaint_letter: letter,
        location: routing.location,
        upvoted_by: [],
        userId: currentUserId,
        userName: currentUserName,
        userEmail: currentUserEmail,
        userPhoto: currentUserPhoto,
        confidence: analysis.confidence || 90,
        embedding: embedding,
        model_eval: modelEvalResult
          ? {
              models_tried: modelEvalResult.results.map((r: any) => r.model),
              agreement_score: modelEvalResult.agreementScore,
              winning_model: modelEvalResult.winningModel,
            }
          : undefined,
      };

      await createIssue(issueInput as any);
      onRefreshIssues();
      setSubmitted(true);
      setStep(5);
    } catch (err: any) {
      setErrorMsg(`Submit failed: ${err.message || err}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="panel bg-surface border-subtle" id="reporting-flow-page">
      {/* Step Progress Header */}
      <div className="max-w-[500px] mx-auto mt-4 mb-8">
        <div className="step-indicator">
          {[1, 2, 3, 4, 5].map((s) => (
            <div
              key={s}
              className={`step-dot ${
                step === s ? "active" : step > s ? "completed" : ""
              }`}
            >
              {s}
            </div>
          ))}
        </div>
        <div className="text-center mt-2">
          <p className="text-[9px] sm:text-[10px] uppercase font-bold tracking-wider text-muted">
            {step === 1 && "Step 1: Capture Evidence"}
            {step === 2 && "Step 2: AI Verification"}
            {step === 3 && "Step 3: Deduplication"}
            {step === 4 && "Step 4: Router & Letterhead"}
            {step === 5 && "Step 5: Logged Successful"}
          </p>
        </div>
      </div>

      {/* Error banner */}
      {errorMsg && (
        <div className="max-w-[640px] mx-auto mb-4 bg-red-500/10 border border-red-500/20 p-3 rounded-lg flex items-center gap-2 text-xs text-red-400">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main step routing */}
      <div className="max-w-[720px] mx-auto min-h-[340px]">
        {/* Loading overlay */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-12 gap-4">
            <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
            <div className="loading-bar w-[240px]" />
            <p className="text-xs text-secondary font-semibold mono">
              {loadingMsg}
            </p>
          </div>
        )}

        {!loading && (
          <>
            {/* STEP 1: CAPTURE AND UPLOAD */}
            {step === 1 && (
              <div className="flex flex-col gap-5">
                <div className="text-center">
                  <h2 className="text-base font-bold text-secondary">
                    Capture Municipal Evidence
                  </h2>
                  <p className="text-xs text-muted max-w-[480px] mx-auto mt-1 leading-relaxed">
                    Upload a raw photograph of the problem (pothole, burst water
                    main, waste dumping, etc.) and optionally supply extra
                    verbal description context.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted mb-2">
                      Photo Proof
                    </p>
                    <PhotoUploader
                      onFileReady={(data) => setFileData(data)}
                      savedFile={fileData?.file || null}
                    />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted mb-2">
                      Voice Context
                    </p>
                    <VoiceRecorder
                      onTranscriptReady={(txt) => setVoiceTranscript(txt)}
                      savedTranscript={voiceTranscript}
                    />
                  </div>
                </div>

                {/* Multimodel toggle checkbox */}
                <div className="bg-sunken p-3.5 border border-muted rounded-lg flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4.5 h-4.5 text-blue-400 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-secondary">
                        Run multi-model comparison
                      </p>
                      <p className="text-[10px] text-muted">
                        Audits predictions across Gemini Pro, Flash, and
                        Flash-lite
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={runModelComparison}
                    onChange={(e) => setRunModelComparison(e.target.checked)}
                    className="w-4 h-4 text-blue-600 border-subtle focus:ring-0 focus:ring-offset-0 focus:outline-none"
                    id="multimodel-comparison-checkbox"
                  />
                </div>

                {/* Submit to AI */}
                <button
                  type="button"
                  onClick={handleRunAIEngine}
                  disabled={!fileData}
                  className="primary-button w-full flex items-center justify-center gap-2 mt-2 py-3"
                  id="start-ai-analysis-btn"
                >
                  <Sparkles className="w-4.5 h-4.5" />
                  Analyze with Gemini AI Pipeline
                </button>
              </div>
            )}

            {/* STEP 3: DUPLICATE ALERT WARNINGS */}
            {step === 3 && duplicateCandidates.length > 0 && (
              <div className="flex flex-col gap-4">
                <DuplicateWarningCard
                  candidate={duplicateCandidates[0]}
                  onSelectMerge={() =>
                    handleMergeDuplicate(duplicateCandidates[0].issue.id)
                  }
                  onSelectNew={async () => {
                    // Bypass duplicate and compute routed complaint letters
                    await handleComputeRoutingAndLetter(analysis, {
                      lat: 40.7128,
                      lng: -74.006,
                    });
                  }}
                />
              </div>
            )}

            {/* STEP 4: ROUTE, LETTER AND SUBMIT CARD */}
            {step === 4 && analysis && routing && (
              <div className="flex flex-col gap-4">
                {/* Visual Analysis Output */}
                <div className="panel bg-sunken border-subtle p-3 sm:p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between border-b border-muted pb-2">
                    <h3 className="text-xs font-extrabold uppercase tracking-widest text-blue-400">
                      Vision Diagnostic Result
                    </h3>
                    <span className="text-[10px] text-muted mono">
                      AI Confidence: {analysis.confidence || 90}%
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="bg-surface border border-muted p-2 sm:p-2.5 rounded-lg">
                      <span className="text-[9px] text-muted font-bold uppercase tracking-wider">
                        Classification
                      </span>
                      <p className="font-bold text-secondary mt-0.5">
                        {analysis.issue_type}
                      </p>
                    </div>
                    <div className="bg-surface border border-muted p-2 sm:p-2.5 rounded-lg">
                      <span className="text-[9px] text-muted font-bold uppercase tracking-wider">
                        Severity
                      </span>
                      <p className="font-bold text-red-400 mt-0.5">
                        {analysis.severity}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-secondary leading-relaxed bg-surface/50 border border-muted p-2 sm:p-3 rounded-lg italic">
                    "{analysis.description}"
                  </p>

                  <div className="text-xs text-emerald-400 font-bold flex items-center gap-1.5 bg-emerald-500/5 border border-emerald-500/10 p-2 sm:p-3 rounded-lg leading-relaxed">
                    <ShieldCheck className="w-4.5 h-4.5 shrink-0" />
                    <span>{routing.urgencyMessage}</span>
                  </div>
                </div>

                {/* Draft Complaint Letter Preview */}
                <div className="panel border-subtle p-3 sm:p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1">
                      <Mail className="w-4 h-4 text-muted" />
                      <h4 className="text-[10px] font-bold text-muted uppercase tracking-wider">
                        Complaint Letter Preview
                      </h4>
                    </div>
                    <button
                      onClick={() => navigator.clipboard.writeText(letter)}
                      className="text-[9px] font-bold bg-sunken px-2 py-0.8 rounded hover:bg-hover hover:text-primary transition-colors text-secondary"
                    >
                      Copy Letter
                    </button>
                  </div>

                  <div className="letter-body text-xs">{letter}</div>
                </div>

                {/* Multimodel audit summary list */}
                {runModelComparison && modelEvalResult && (
                  <ModelEvalPanel
                    results={modelEvalResult.results}
                    agreementScore={modelEvalResult.agreementScore}
                    winningModel={modelEvalResult.winningModel}
                  />
                )}

                {/* Footer submit */}
                <div className="flex items-center gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="primary-button primary-button--outline py-2.5"
                  >
                    Back to edit
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmitReport}
                    className="flex-1 primary-button py-2.5 flex items-center justify-center gap-2"
                    id="submit-verified-complaint-btn"
                  >
                    <CheckCircle2 className="w-4.5 h-4.5" />
                    Log Complaint to City Register
                  </button>
                </div>
              </div>
            )}

            {/* STEP 5: SUCCESS COMPLETED */}
            {step === 5 && (
              <div className="success-banner flex flex-col items-center justify-center py-10 gap-3 max-w-[480px] mx-auto">
                <div className="w-12 h-12 rounded-full bg-emerald-500/15 flex items-center justify-center text-emerald-400 border border-emerald-500/30">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h2 className="text-base font-extrabold text-secondary mt-1">
                  Complaint Logged Successfully!
                </h2>
                <p className="text-xs text-muted leading-relaxed max-w-[340px]">
                  Your report has been successfully logged, routed to the
                  correct city department, and is now active on the municipal
                  tracking map.
                </p>
                <div className="loading-bar w-[140px] mt-2" />
                <p className="text-[9px] mono text-muted mt-1">
                  Returning to dashboard registry shortly...
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
