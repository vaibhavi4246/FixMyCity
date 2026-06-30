import React, { useState, useRef } from "react";
import { UploadCloud, X, Eye, Image as ImageIcon } from "lucide-react";
import { fileToBase64 } from "../services/gemini";

interface PhotoUploaderProps {
  onFileReady: (
    data: { file: File; base64: string; mimeType: string } | null,
  ) => void;
  savedFile: File | null;
}

export const PhotoUploader: React.FC<PhotoUploaderProps> = ({
  onFileReady,
  savedFile,
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    savedFile ? URL.createObjectURL(savedFile) : null,
  );
  const [fileDetails, setFileDetails] = useState<{
    name: string;
    size: string;
  } | null>(
    savedFile
      ? {
          name: savedFile.name,
          size: (savedFile.size / (1024 * 1024)).toFixed(2) + " MB",
        }
      : null,
  );

  const inputRef = useRef<HTMLInputElement>(null);

  const processFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file (PNG, JPG, etc.).");
      return;
    }

    try {
      const details = {
        name: file.name,
        size: (file.size / (1024 * 1024)).toFixed(2) + " MB",
      };
      setFileDetails(details);

      const pUrl = URL.createObjectURL(file);
      setPreviewUrl(pUrl);

      const base64Data = await fileToBase64(file);
      onFileReady({
        file,
        base64: base64Data.base64,
        mimeType: base64Data.mimeType,
      });
    } catch (err) {
      console.error("Error reading file:", err);
      alert("Failed to read image file.");
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      await processFile(e.target.files[0]);
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPreviewUrl(null);
    setFileDetails(null);
    onFileReady(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const triggerInputClick = () => {
    if (inputRef.current) {
      inputRef.current.click();
    }
  };

  return (
    <div className="w-full">
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept="image/*"
        onChange={handleFileChange}
        id="civic-photo-picker"
      />

      {previewUrl ? (
        <div className="relative border border-subtle rounded-xl overflow-hidden bg-sunken group p-2 flex flex-col gap-2">
          {/* Preview Image Container */}
          <div className="relative w-full h-[160px] sm:h-[210px] bg-black/40 rounded-lg overflow-hidden flex items-center justify-center">
            <img
              src={previewUrl}
              alt="Civic issue preview"
              className="max-w-full max-h-full object-contain rounded-lg"
              referrerPolicy="no-referrer"
            />
            {/* Hover clear button */}
            <button
              onClick={handleClear}
              className="absolute top-2 right-2 p-1.5 rounded-full bg-black/75 hover:bg-black text-white border border-white/20 transition-all shadow-md"
              title="Remove photo"
              id="clear-photo-btn"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Details Bar */}
          <div className="flex items-center justify-between px-2 py-1 bg-surface border border-muted rounded-lg text-xs">
            <div className="flex items-center gap-1.5 truncate max-w-[80%]">
              <ImageIcon className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <span
                className="font-medium truncate text-secondary"
                title={fileDetails?.name}
              >
                {fileDetails?.name}
              </span>
            </div>
            <span className="mono text-[10px] text-muted shrink-0">
              {fileDetails?.size}
            </span>
          </div>
        </div>
      ) : (
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={triggerInputClick}
          className={`uploader__dropzone ${dragActive ? "drag-active" : ""}`}
          id="photo-dropzone-container"
        >
          <div className="flex flex-col items-center justify-center gap-3">
            <div className="w-12 h-12 rounded-full bg-primary-dim border border-blue-500/20 flex items-center justify-center text-blue-400">
              <UploadCloud className="w-6 h-6 animate-bounce" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-wide">
                Drag and drop your issue photo here, or{" "}
                <span className="text-blue-500 hover:underline">browse</span>
              </p>
              <p className="text-[11px] text-muted mt-1">
                Supports JPG, PNG, WebP up to 10MB
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
