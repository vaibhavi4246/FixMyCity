import React, { useState } from "react";
import {
  X,
  Chrome,
  User,
  Shield,
  Check,
  Info,
  Sparkles,
  Smile,
  ArrowRight,
} from "lucide-react";

interface SignInModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGoogleSignIn: () => Promise<boolean>;
  onSandboxSignIn: (profile: {
    displayName: string;
    email: string;
    photoURL: string;
    uid: string;
    role?: "citizen" | "admin";
  }) => void;
}

const AVATAR_TEMPLATES = [
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150",
  "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150",
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=150",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150",
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150",
];

const PRESET_PROFILES = [
  {
    displayName: "Sarah Connor",
    email: "sarah@fixmycity.gov",
    role: "citizen" as const,
    photoURL:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150",
    uid: "sandbox-sarah-101",
    desc: "Active Local Citizen & Waste Management Reporter",
  },
  {
    displayName: "John Doe",
    email: "john.doe@fixmycity.gov",
    role: "citizen" as const,
    photoURL:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150",
    uid: "sandbox-john-102",
    desc: "Civic Volunteer & Infrastructure Watcher",
  },
  {
    displayName: "Inspector Vance",
    email: "vance.inspector@fixmycity.gov",
    role: "admin" as const,
    photoURL:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=150",
    uid: "sandbox-vance-201",
    desc: "Municipal Dispatcher & Admin Queue Inspector",
  },
];

export const SignInModal: React.FC<SignInModalProps> = ({
  isOpen,
  onClose,
  onGoogleSignIn,
  onSandboxSignIn,
}) => {
  const [activeTab, setActiveTab] = useState<"google" | "presets" | "custom">(
    "google",
  );
  const [customName, setCustomName] = useState("");
  const [customEmail, setCustomEmail] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState(AVATAR_TEMPLATES[0]);
  const [customRole, setCustomRole] = useState<"citizen" | "admin">("citizen");

  const [googleStatus, setGoogleStatus] = useState<
    "idle" | "loading" | "error"
  >("idle");
  const [googleErrorMessage, setGoogleErrorMessage] = useState("");

  if (!isOpen) return null;

  const getFriendlyErrorMessage = (error: any): string => {
    const code = error?.code || error?.message || "";

    if (code.includes("popup-blocked")) {
      return "The sign-in popup was blocked by your browser. Since the application is running inside a preview iframe, browsers block popups for security. To sign in with Google, please click the 'Open in New Tab' icon at the top right of AI Studio to open the app directly, or select a 'Sandbox Preset' profile below.";
    }
    if (code.includes("operation-not-allowed")) {
      return "Google Sign-In is currently disabled for your Firebase project. To fix this: 1. Go to your Firebase Console. 2. Navigate to Build > Authentication > Sign-in method. 3. Click 'Add new provider' and enable Google. Otherwise, you can use any of the Sandbox Presets below.";
    }
    if (code.includes("unauthorized-domain")) {
      return "This development domain is not added to the Authorized Domains list in your Firebase project. Please add the URL of this applet to Firebase Console > Authentication > Settings > Authorized Domains.";
    }
    if (code.includes("network-request-failed")) {
      return "A network error occurred. Please check your connection and verify that your Firebase config is correct.";
    }

    // Generic fallback if we are in an iframe
    if (typeof window !== "undefined" && window.self !== window.top) {
      return "Google Sign-In popups are blocked inside preview iframes by default. Please click the 'Open in New Tab' icon at the top right of AI Studio to log in with your Google account, or use a Sandbox Preset profile below.";
    }

    return (
      error?.message ||
      "An unexpected authentication error occurred. Please use a Sandbox Preset profile."
    );
  };

  const handleGoogleClick = async () => {
    setGoogleStatus("loading");
    setGoogleErrorMessage("");
    try {
      const success = await onGoogleSignIn();
      if (success) {
        setGoogleStatus("idle");
        onClose();
      } else {
        throw new Error("Could not initialize authentication popups.");
      }
    } catch (err: any) {
      console.error("Google Auth failed:", err);
      setGoogleStatus("error");
      setGoogleErrorMessage(getFriendlyErrorMessage(err));
    }
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;

    const emailToUse =
      customEmail.trim() ||
      `${customName.toLowerCase().replace(/\s+/g, ".")}@sandbox.gov`;

    onSandboxSignIn({
      displayName: customName,
      email: emailToUse,
      photoURL: selectedAvatar,
      uid: `sandbox-custom-${Date.now()}`,
      role: customRole,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in"
      id="sign-in-modal-overlay"
    >
      <div
        className="w-full max-w-[500px] rounded-2xl border border-panel-border bg-[#0f1218] p-6 shadow-2xl flex flex-col gap-5 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        id="sign-in-modal-content"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-muted pb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-extrabold text-sm shadow-sm">
              F
            </div>
            <div>
              <h3 className="text-sm font-bold text-secondary">
                Sign In to FixMyCity
              </h3>
              <p className="text-[10px] text-muted font-mono uppercase tracking-wider">
                Access Civic Infrastructure
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-hover text-muted transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Info Box about Iframes */}
        <div className="bg-blue-600/10 border border-blue-500/15 p-3 rounded-lg flex gap-2 text-[11px] text-[#b8c2d6]">
          <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-bold text-blue-400">Preview Notice:</span>{" "}
            Google Sign-In Popups might be blocked or fail within the AI Studio
            preview iframe. If it doesn't work, please use the{" "}
            <strong className="text-secondary">Sandbox Profiles</strong> or{" "}
            <strong className="text-secondary">Custom Profile</strong> options.
          </div>
        </div>

        {/* Tab Selection */}
        <div className="grid grid-cols-3 bg-sunken p-1 rounded-lg border border-muted">
          <button
            onClick={() => setActiveTab("google")}
            className={`py-1.5 text-xs font-semibold rounded-md transition-all ${
              activeTab === "google"
                ? "bg-surface text-secondary shadow-sm font-bold"
                : "text-muted hover:text-secondary"
            }`}
          >
            Google Auth
          </button>
          <button
            onClick={() => setActiveTab("presets")}
            className={`py-1.5 text-xs font-semibold rounded-md transition-all ${
              activeTab === "presets"
                ? "bg-surface text-secondary shadow-sm font-bold"
                : "text-muted hover:text-secondary"
            }`}
          >
            Sandbox Presets
          </button>
          <button
            onClick={() => setActiveTab("custom")}
            className={`py-1.5 text-xs font-semibold rounded-md transition-all ${
              activeTab === "custom"
                ? "bg-surface text-secondary shadow-sm font-bold"
                : "text-muted hover:text-secondary"
            }`}
          >
            Custom Profile
          </button>
        </div>

        {/* Tab Contents */}
        <div className="flex-1 py-1">
          {activeTab === "google" && (
            <div
              className="flex flex-col gap-4 text-center items-center justify-center py-4"
              id="google-sign-in-tab"
            >
              <div className="w-12 h-12 rounded-full bg-blue-600/10 flex items-center justify-center border border-blue-500/10 text-blue-400">
                <Chrome className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-secondary">
                  Official Google OAuth
                </h4>
                <p className="text-[11px] text-muted max-w-[320px] mx-auto mt-1 leading-normal">
                  Connect using your actual Google Account to sync reports,
                  upvotes, and earn leaderboard points.
                </p>
              </div>

              {googleStatus === "error" && (
                <div className="w-full p-2.5 rounded bg-red-950/10 border border-red-500/15 text-left text-[11px] text-red-400">
                  <p className="font-semibold">
                    ⚠️ Authentication popup blocked or failed:
                  </p>
                  <p className="opacity-90 mt-0.5">{googleErrorMessage}</p>
                </div>
              )}

              <button
                onClick={handleGoogleClick}
                disabled={googleStatus === "loading"}
                className={`primary-button w-full flex items-center justify-center gap-2 py-3 ${
                  googleStatus === "loading"
                    ? "opacity-50 cursor-not-allowed"
                    : ""
                }`}
              >
                {googleStatus === "loading" ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Initializing Secure Login...
                  </>
                ) : (
                  <>
                    <Chrome className="w-4 h-4" />
                    Connect Google Account
                  </>
                )}
              </button>
            </div>
          )}

          {activeTab === "presets" && (
            <div className="flex flex-col gap-3" id="presets-sign-in-tab">
              <div className="text-center mb-1">
                <h4 className="text-xs font-bold text-secondary">
                  Developer Sandbox Identities
                </h4>
                <p className="text-[11px] text-muted">
                  Select an identity to test different system roles immediately.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                {PRESET_PROFILES.map((profile) => (
                  <button
                    key={profile.uid}
                    onClick={() => {
                      onSandboxSignIn(profile);
                      onClose();
                    }}
                    className="flex items-center gap-3 p-3 rounded-xl border border-muted bg-sunken hover:bg-hover hover:border-subtle text-left transition-all"
                  >
                    <img
                      src={profile.photoURL}
                      alt={profile.displayName}
                      className="w-10 h-10 rounded-full object-cover border border-subtle"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h5 className="text-xs font-bold text-secondary truncate">
                          {profile.displayName}
                        </h5>
                        <span
                          className={`text-[9px] px-1.5 py-0.2 rounded font-extrabold uppercase mono ${
                            profile.role === "admin"
                              ? "bg-red-950/20 text-red-400 border border-red-500/25"
                              : "bg-blue-600/10 text-blue-400 border border-blue-500/10"
                          }`}
                        >
                          {profile.role}
                        </span>
                      </div>
                      <p className="text-[10px] text-muted truncate mt-0.5">
                        {profile.desc}
                      </p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-muted shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === "custom" && (
            <form
              onSubmit={handleCustomSubmit}
              className="flex flex-col gap-4"
              id="custom-sign-in-tab"
            >
              <div className="text-center">
                <h4 className="text-xs font-bold text-secondary">
                  Establish Custom Citizen Persona
                </h4>
                <p className="text-[11px] text-muted">
                  Personalize your sandbox citizen credentials directly.
                </p>
              </div>

              {/* Avatar Selector */}
              <div>
                <label className="text-[10px] uppercase font-bold tracking-wider text-muted font-mono block mb-1.5">
                  Select Profile Avatar
                </label>
                <div className="grid grid-cols-6 gap-2">
                  {AVATAR_TEMPLATES.map((url, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setSelectedAvatar(url)}
                      className={`relative aspect-square rounded-full overflow-hidden border-2 transition-all p-0.5 ${
                        selectedAvatar === url
                          ? "border-blue-500 scale-105"
                          : "border-transparent hover:border-muted"
                      }`}
                    >
                      <img
                        src={url}
                        alt={`Avatar option ${index + 1}`}
                        className="w-full h-full rounded-full object-cover"
                      />
                      {selectedAvatar === url && (
                        <div className="absolute inset-0 bg-blue-600/40 flex items-center justify-center rounded-full">
                          <Check className="w-4 h-4 text-white" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Name */}
              <div>
                <label className="text-[10px] uppercase font-bold tracking-wider text-muted font-mono block mb-1.5">
                  Your Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 translate-y-[-50%] w-4 h-4 text-muted" />
                  <input
                    type="text"
                    required
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="e.g., Sarah Connor"
                    className="form-input pl-9 text-xs"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="text-[10px] uppercase font-bold tracking-wider text-muted font-mono block mb-1.5">
                  Email Address (Optional)
                </label>
                <input
                  type="email"
                  value={customEmail}
                  onChange={(e) => setCustomEmail(e.target.value)}
                  placeholder="e.g., sarah@fixmycity.gov"
                  className="form-input text-xs"
                />
              </div>

              {/* System Permission Role */}
              <div>
                <label className="text-[10px] uppercase font-bold tracking-wider text-muted font-mono block mb-1.5">
                  Municipal System Access Level
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCustomRole("citizen")}
                    className={`p-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                      customRole === "citizen"
                        ? "bg-blue-600 border-blue-500 text-white"
                        : "bg-sunken border-muted text-muted hover:text-secondary"
                    }`}
                  >
                    <Smile className="w-3.5 h-3.5" />
                    Citizen Level
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomRole("admin")}
                    className={`p-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                      customRole === "admin"
                        ? "bg-red-600 border-red-500 text-white"
                        : "bg-sunken border-muted text-muted hover:text-secondary"
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" />
                    Admin Level
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="primary-button w-full flex items-center justify-center gap-1.5 py-3 shadow mt-2 text-xs"
              >
                <Sparkles className="w-4 h-4" />
                Initialize Custom Sandbox Identity
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
