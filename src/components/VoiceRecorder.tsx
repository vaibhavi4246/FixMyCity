import React, { useState, useEffect, useRef } from "react";
import { Mic, MicOff, AlertCircle, Sparkles, CheckCircle2 } from "lucide-react";

interface VoiceRecorderProps {
  onTranscriptReady: (transcript: string) => void;
  savedTranscript: string;
}

export const VoiceRecorder: React.FC<VoiceRecorderProps> = ({
  onTranscriptReady,
  savedTranscript,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState(savedTranscript);
  const [isSupported, setIsSupported] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Check Speech Recognition support
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";

    rec.onstart = () => {
      setIsRecording(true);
      setErrorMessage("");
    };

    rec.onresult = (event: any) => {
      let interimTranscript = "";
      let finalTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }

      const activeText = finalTranscript || interimTranscript;
      if (activeText.trim()) {
        setTranscript(activeText);
        onTranscriptReady(activeText);
      }
    };

    rec.onerror = (event: any) => {
      console.error("Speech recognition error:", event.error);
      if (event.error === "not-allowed") {
        setErrorMessage(
          "Microphone permission denied. Enable mic access in your browser settings.",
        );
      } else {
        setErrorMessage(`Voice capture error: ${event.error}`);
      }
      setIsRecording(false);
    };

    rec.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = rec;

    // Cleanup on unmount
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, [onTranscriptReady]);

  const toggleRecording = () => {
    if (!recognitionRef.current) return;

    if (isRecording) {
      recognitionRef.current.stop();
    } else {
      setTranscript("");
      recognitionRef.current.start();
    }
  };

  const handleManualTextChange = (
    e: React.ChangeEvent<HTMLTextAreaElement>,
  ) => {
    const text = e.target.value;
    setTranscript(text);
    onTranscriptReady(text);
  };

  return (
    <div
      className="w-full flex flex-col gap-2 p-3 bg-sunken rounded-xl border border-muted"
      id="voice-recorder-widget"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />
          <span className="text-xs font-bold uppercase tracking-wider text-secondary">
            AI Voice Supplement
          </span>
        </div>
        {isRecording && (
          <div className="flex items-center gap-1.5 text-red-500 text-[10px] mono uppercase font-bold animate-pulse">
            <span className="pulse-dot" />
            Listening Live...
          </div>
        )}
      </div>

      <div className="flex gap-3 items-start mt-1">
        {/* Mic toggle button */}
        {isSupported ? (
          <button
            type="button"
            onClick={toggleRecording}
            className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 border transition-all ${
              isRecording
                ? "bg-red-600/20 border-red-500 text-red-400 hover:bg-red-600/30 shadow-md"
                : "bg-primary-dim border-blue-500/20 text-blue-400 hover:bg-hover hover:border-blue-500/40"
            }`}
            title={
              isRecording ? "Stop voice capture" : "Record voice description"
            }
            id="mic-record-btn"
          >
            {isRecording ? (
              <MicOff className="w-5 h-5" />
            ) : (
              <Mic className="w-5 h-5" />
            )}
          </button>
        ) : (
          <div
            className="w-12 h-12 rounded-full bg-muted border border-border-subtle flex items-center justify-center shrink-0 text-muted"
            title="Speech recognition not supported in this browser"
          >
            <MicOff className="w-5 h-5 text-text-muted" />
          </div>
        )}

        {/* Text Area & Live Transcript */}
        <div className="flex-1 min-w-0">
          <textarea
            value={transcript}
            onChange={handleManualTextChange}
            placeholder={
              isSupported
                ? "Click the microphone to speak a voice note, or type manual description context here..."
                : "Speech capture is not supported in this browser. Please type manual description context here..."
            }
            className="w-full bg-input border border-subtle rounded-lg px-3 py-2 text-xs font-medium focus:outline-none focus:border-active resize-none min-h-[70px] placeholder:text-muted"
            id="voice-transcript-textarea"
          />
        </div>
      </div>

      {/* Browser Support Warning & Error Logs */}
      {!isSupported && (
        <div className="flex items-center gap-1.5 text-amber-500 text-[10px] mono leading-tight mt-1 bg-amber-500/5 p-2 rounded-lg border border-amber-500/10">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          Speech-to-text not supported in this iframe. Try typing manually or
          running in a new tab!
        </div>
      )}

      {errorMessage && (
        <div className="flex items-center gap-1.5 text-red-400 text-[10px] mono leading-tight mt-1 bg-red-500/5 p-2 rounded-lg border border-red-500/10">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          {errorMessage}
        </div>
      )}

      {transcript && !isRecording && (
        <div className="flex items-center gap-1 text-[10px] text-green-400 mono font-bold">
          <CheckCircle2 className="w-3 h-3" />
          Supplement ready for analysis
        </div>
      )}
    </div>
  );
};
