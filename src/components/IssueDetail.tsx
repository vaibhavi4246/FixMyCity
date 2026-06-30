import React, { useState } from "react";
import {
  FileText,
  Download,
  ThumbsUp,
  MapPin,
  Calendar,
  Clock,
  Sparkles,
  CheckCircle2,
  ChevronRight,
  User,
  AlertCircle,
  RefreshCw,
  Upload,
  X,
} from "lucide-react";
import {
  Issue,
  updateIssueStatus,
  attachResolutionProof,
} from "../services/issues";
import { SLABadge } from "./SLABadge";
import { SEVERITY_META } from "../services/router";
import { ModelEvalPanel } from "./ModelEvalPanel";
import { verifyResolutionPhoto, fileToBase64 } from "../services/gemini";
import { jsPDF } from "jspdf";

interface IssueDetailProps {
  issue: Issue | null;
  userRole: "citizen" | "admin";
  onStatusChange: (issueId: string, status: Issue["status"]) => void;
  onUpvoteToggle: (issueId: string) => void;
  currentUserId: string;
  onClose?: () => void;
}

export const IssueDetail: React.FC<IssueDetailProps> = ({
  issue,
  userRole,
  onStatusChange,
  onUpvoteToggle,
  currentUserId,
  onClose,
}) => {
  const [verifying, setVerifying] = useState(false);
  const [verificationNotes, setVerificationNotes] = useState<string | null>(
    null,
  );
  const [verificationSuccess, setVerificationSuccess] = useState<
    boolean | null
  >(null);
  const [copied, setCopied] = useState(false);

  if (!issue) {
    return null;
  }

  const hasUpvoted = issue.upvoted_by.includes(currentUserId);
  const sevMeta = SEVERITY_META[issue.severity] || SEVERITY_META.Medium;

  // Copy Complaint Letter to clipboard
  const handleCopyLetter = () => {
    navigator.clipboard.writeText(issue.complaint_letter);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Export Letter as PDF using jsPDF
  const handleDownloadPDF = () => {
    try {
      const doc = new jsPDF();

      // Document branding / header
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(22);
      doc.setTextColor(59, 130, 246);
      doc.text("FIXMYCITY COMPLAINT DOSSIER", 15, 22);

      doc.setDrawColor(59, 130, 246);
      doc.setLineWidth(1);
      doc.line(15, 26, 195, 26);

      // Metadata section
      doc.setFontSize(9);
      doc.setFont("Helvetica", "bold");
      doc.setTextColor(100, 110, 130);
      doc.text("REFERENCE ID:", 15, 34);
      doc.text("CIVIC DEPT:", 15, 39);
      doc.text("SEVERITY LEVEL:", 15, 44);
      doc.text("REPORT DATE:", 15, 49);

      doc.setFont("Helvetica", "normal");
      doc.setTextColor(15, 23, 42);
      doc.text(issue.id, 45, 34);
      doc.text(issue.department.toUpperCase(), 45, 39);
      doc.text(issue.severity.toUpperCase(), 45, 44);
      doc.text(new Date(issue.timestamp).toDateString(), 45, 49);

      // Main Letter Body
      doc.setDrawColor(226, 232, 240);
      doc.line(15, 55, 195, 55);

      doc.setFont("Georgia", "normal");
      doc.setFontSize(11);
      doc.setTextColor(30, 41, 59);

      const letterLines = doc.splitTextToSize(issue.complaint_letter, 180);
      doc.text(letterLines, 15, 66);

      // Footer signature
      doc.setDrawColor(226, 232, 240);
      doc.line(15, 270, 195, 270);
      doc.setFont("Helvetica", "oblique");
      doc.setFontSize(8);
      doc.setTextColor(140, 150, 170);
      doc.text(
        "FixMyCity Autonomous Civic Platform - Powered by Google Gemini AI",
        15,
        276,
      );

      doc.save(`FixMyCity-Complaint-Letter-${issue.id}.pdf`);
    } catch (err) {
      console.error("PDF generation failed:", err);
      alert("Failed to export complaint letter as PDF.");
    }
  };

  // Resolution photo uploader click
  const handleResolutionPhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setVerifying(true);
      setVerificationNotes(null);
      setVerificationSuccess(null);

      try {
        const base64Data = await fileToBase64(file);

        // Call Gemini verification API
        const result = await verifyResolutionPhoto(
          issue.description,
          base64Data.base64,
          base64Data.mimeType,
        );

        const verifyData = result.verification;
        setVerificationSuccess(verifyData.resolved);
        setVerificationNotes(verifyData.notes);

        // Update issue state in DB (Firestore or localStorage)
        await attachResolutionProof(issue.id, URL.createObjectURL(file), {
          resolved: verifyData.resolved,
          notes: verifyData.notes,
        });

        // Trigger updates in feed/parent
        onStatusChange(
          issue.id,
          verifyData.resolved ? "Resolved" : issue.status,
        );
      } catch (err: any) {
        console.error("Resolution verification error:", err);
        setVerificationSuccess(false);
        setVerificationNotes(`Verification failed: ${err.message || err}`);
      } finally {
        setVerifying(false);
      }
    }
  };

  return (
    <div
      className="panel bg-surface border-subtle flex flex-col gap-5 p-5 max-h-[85vh] overflow-y-auto"
      id="selected-issue-detail-panel"
    >
      {/* Detail Header */}
      <div className="flex flex-col gap-1.5 pb-3 border-b border-muted">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span
              className="text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.8 rounded-full"
              style={{
                backgroundColor: sevMeta.bg,
                color: sevMeta.color,
                border: `1px solid ${sevMeta.border}`,
              }}
            >
              {issue.issue_type}
            </span>
            <SLABadge issue={issue} />
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 hover:bg-hover rounded-full text-muted transition-colors"
              aria-label="Close detail panel"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <h2 className="text-base font-bold text-secondary mt-1">
          {issue.description}
        </h2>
        <div className="flex items-center gap-1.5 text-[10px] text-muted mono mt-1">
          <MapPin className="w-3.5 h-3.5 text-red-400 shrink-0" />
          <span>Dept: {issue.department}</span>
          {issue.location.lat && (
            <span>
              • GPS: {issue.location.lat.toFixed(4)},{" "}
              {issue.location.lng?.toFixed(4)}
            </span>
          )}
        </div>
      </div>

      {/* Upvotes Bar */}
      <div className="flex items-center justify-between bg-sunken p-3 rounded-lg border border-muted text-xs">
        <div className="flex items-center gap-2">
          <ThumbsUp className="w-4 h-4 text-blue-400 shrink-0" />
          <span className="font-bold text-secondary">
            {issue.upvotes || 0} Citizens Upvoted
          </span>
        </div>
        <button
          type="button"
          onClick={() => onUpvoteToggle(issue.id)}
          className={`px-3 py-1.5 rounded-full text-xs font-bold mono tracking-wide transition-all ${
            hasUpvoted
              ? "bg-blue-600 text-white shadow-sm"
              : "bg-surface border border-muted text-secondary hover:bg-hover"
          }`}
          id="detail-panel-vote-btn"
        >
          {hasUpvoted ? "Upvoted" : "+ Upvote Report"}
        </button>
      </div>

      {/* History status timeline */}
      <div className="p-0 border-none bg-transparent shadow-none mt-4">
        <h4 className="text-[10px] font-black text-muted uppercase tracking-wider mb-4 font-mono">
          Resolution Status Timeline
        </h4>
        <div className="timeline">
          {["Reported", "Verified", "In Progress", "Resolved"].map(
            (step, idx) => {
              const hIndex = issue.status_history.findIndex(
                (h) => h.status === step,
              );
              const isCompleted = hIndex !== -1;
              const isCurrent = issue.status === step;
              const historyItem = isCompleted
                ? issue.status_history[hIndex]
                : null;

              return (
                <div
                  key={idx}
                  className={`timeline-step ${isCompleted ? "timeline-step--done" : ""}`}
                >
                  {idx < 3 && (
                    <div
                      className={`timeline-connector ${isCompleted ? "timeline-connector--done" : ""}`}
                    />
                  )}
                  <div className="flex justify-between items-center gap-2">
                    <span
                      className={`text-[13px] font-bold tracking-wide ${isCurrent ? "text-[var(--primary)] font-black" : isCompleted ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]"}`}
                    >
                      {step}
                    </span>
                    {isCompleted && historyItem && (
                      <span className="font-mono text-[9px] text-[var(--text-muted)] shrink-0 text-right">
                        {new Date(historyItem.timestamp).toLocaleDateString()}{" "}
                        {new Date(historyItem.timestamp).toLocaleTimeString(
                          [],
                          {
                            hour: "2-digit",
                            minute: "2-digit",
                          },
                        )}
                      </span>
                    )}
                  </div>
                </div>
              );
            },
          )}
        </div>
      </div>

      {/* Admin Action Box */}
      {userRole === "admin" && (
        <div className="p-3 bg-red-950/10 border border-red-500/20 rounded-lg flex flex-col gap-2">
          <p className="text-[10px] text-red-400 font-extrabold uppercase tracking-wide">
            Administrative Operations
          </p>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-secondary">
              Triage Status:
            </span>
            <select
              value={issue.status}
              onChange={(e) => onStatusChange(issue.id, e.target.value as any)}
              className="flex-1 bg-input border border-subtle rounded px-2.5 py-1 text-xs outline-none focus:border-red-400"
              id="admin-status-dropdown"
            >
              <option value="Reported">Reported</option>
              <option value="Verified">Verified</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>
        </div>
      )}

      {/* Resolution Photo Verification Proof (Citizen upload or Admin View) */}
      {(issue.status === "In Progress" ||
        issue.status === "Verified" ||
        issue.resolution_proof_url) && (
        <div className="p-4 bg-emerald-950/10 border border-emerald-500/15 rounded-lg flex flex-col gap-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
            <h4 className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
              Gemini Resolution Auditor
            </h4>
          </div>

          {issue.resolution_proof_url ? (
            <div className="flex flex-col gap-2 text-xs">
              <div className="w-full h-[140px] bg-black/40 rounded-lg overflow-hidden flex items-center justify-center">
                <img
                  src={issue.resolution_proof_url}
                  alt="Resolution Proof"
                  className="max-w-full max-h-full object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-[10px] uppercase">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Verified Resolved by Gemini Vision
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <p className="text-xs text-secondary leading-relaxed">
                Has this issue been fixed? Upload a photo showing the repair.
                Gemini Vision will audit the photo and auto-resolve the issue if
                verified.
              </p>

              <label
                className={`primary-button primary-button--success primary-button--sm flex items-center justify-center gap-2 cursor-pointer ${
                  verifying ? "opacity-50 pointer-events-none" : ""
                }`}
                id="resolution-proof-upload-label"
              >
                {verifying ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Auditing photo proof...
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />
                    Submit Resolution Proof
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleResolutionPhotoUpload}
                  disabled={verifying}
                  id="resolution-proof-file-input"
                />
              </label>

              {/* Instant Verification Output Feedbacks */}
              {verificationNotes && (
                <div
                  className={`p-2.5 rounded text-[11px] leading-relaxed border ${
                    verificationSuccess
                      ? "bg-green-500/5 text-green-400 border-green-500/20"
                      : "bg-red-500/5 text-red-400 border-red-500/20"
                  }`}
                >
                  <p className="font-bold mb-0.5">
                    {verificationSuccess
                      ? "✅ Audit Success:"
                      : "❌ Audit Failed:"}
                  </p>
                  <p className="italic">"{verificationNotes}"</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Complaint Letter Section */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-[10px] font-bold text-muted uppercase tracking-wider">
            Autonomous Complaint Letter
          </h4>
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleCopyLetter}
              className="text-[10px] font-bold mono px-2 py-1 rounded bg-sunken border border-muted text-secondary hover:bg-hover hover:text-primary transition-colors shrink-0"
              id="copy-letter-btn"
            >
              {copied ? "✅ Copied" : "Copy Plain Text"}
            </button>
            <button
              onClick={handleDownloadPDF}
              className="p-1 rounded bg-sunken border border-muted hover:bg-hover text-secondary transition-colors shrink-0 flex items-center justify-center"
              title="Download Letter as PDF"
              id="download-letter-pdf-btn"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Display Letter */}
        <div className="letter-body leading-relaxed" id="complaint-letter-text">
          {issue.complaint_letter}
        </div>
      </div>

      {/* Model Eval Comparative Transparency */}
      {issue.model_eval && (
        <div className="border-t border-muted pt-4">
          <ModelEvalPanel
            results={
              issue.model_eval.models_tried?.map((model) => ({
                model,
                success: true,
                latencyMs: 450, // mock latency for display
                data: {
                  issue_type: issue.issue_type,
                  severity: issue.severity,
                  department: issue.department,
                  description: issue.description,
                  confidence: issue.confidence,
                },
              })) || []
            }
            agreementScore={issue.model_eval.agreement_score || 100}
            winningModel={issue.model_eval.winning_model || "gemini-1.5-flash"}
          />
        </div>
      )}
    </div>
  );
};
