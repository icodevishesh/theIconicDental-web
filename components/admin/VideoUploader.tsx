"use client";

import { useRef, useState, type DragEvent } from "react";

export interface UploadedVideo {
  url: string;
  publicId: string;
}

type Props = {
  value: UploadedVideo | null;
  onChange: (video: UploadedVideo | null) => void;
  /** Lets the parent block saving while an upload is running. */
  onUploadingChange?: (uploading: boolean) => void;
};

// Cloudinary's single-request upload limit on standard plans.
const MAX_BYTES = 100 * 1024 * 1024;

/**
 * Uploads a video straight from the browser to Cloudinary using a signature
 * from /api/admin/webinars/upload-signature, with a progress bar.
 */
export function VideoUploader({ value, onChange, onUploadingChange }: Props) {
  const [dragActive, setDragActive] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);

  const uploading = progress !== null;

  function setUploading(on: boolean) {
    onUploadingChange?.(on);
    if (!on) setProgress(null);
  }

  async function handleFile(file?: File | null) {
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      setError("Please choose a video file (MP4, MOV or WebM).");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Video is larger than 100 MB. Upload it to YouTube instead, or compress it.");
      return;
    }

    setError("");
    setProgress(0);
    setUploading(true);

    try {
      const sigRes = await fetch("/api/admin/webinars/upload-signature", { method: "POST" });
      const sig = await sigRes.json();
      if (!sigRes.ok) throw new Error(sig.error || "Could not start upload");

      const form = new FormData();
      form.append("file", file);
      form.append("api_key", sig.apiKey);
      form.append("timestamp", String(sig.timestamp));
      form.append("signature", sig.signature);
      form.append("folder", sig.folder);

      const result = await new Promise<{ secure_url: string; public_id: string }>(
        (resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhrRef.current = xhr;
          xhr.open("POST", sig.uploadUrl);
          xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100));
          };
          xhr.onload = () => {
            let data: { secure_url?: string; public_id?: string; error?: { message?: string } } = {};
            try {
              data = JSON.parse(xhr.responseText);
            } catch {
              /* non-JSON error page */
            }
            if (xhr.status >= 200 && xhr.status < 300 && data.secure_url && data.public_id) {
              resolve({ secure_url: data.secure_url, public_id: data.public_id });
            } else {
              reject(new Error(data.error?.message || `Upload failed (${xhr.status})`));
            }
          };
          xhr.onerror = () => reject(new Error("Network error during upload"));
          xhr.onabort = () => reject(new Error("Upload cancelled"));
          xhr.send(form);
        }
      );

      onChange({ url: result.secure_url, publicId: result.public_id });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      xhrRef.current = null;
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragActive(false);
    if (!uploading) handleFile(e.dataTransfer.files?.[0]);
  }

  return (
    <div>
      {!value && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={onDrop}
          onClick={() => !uploading && inputRef.current?.click()}
          className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-8 text-center text-sm transition-colors ${
            uploading ? "cursor-default" : "cursor-pointer"
          } ${
            dragActive
              ? "border-teal bg-teal/5 text-teal"
              : "border-slate-300 bg-slate-50 text-slate-500 hover:border-teal/60"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="video/mp4,video/quicktime,video/webm,video/*"
            hidden
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          {uploading ? (
            <div className="w-full max-w-sm">
              <p className="mb-2 text-xs font-medium text-slate-600">Uploading… {progress}%</p>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div className="h-full bg-teal transition-[width]" style={{ width: `${progress}%` }} />
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  xhrRef.current?.abort();
                }}
                className="mt-3 text-xs font-medium text-red-600 hover:underline"
              >
                Cancel upload
              </button>
            </div>
          ) : (
            <>
              <p>
                <span className="font-semibold text-teal">Click to upload</span> or drag &amp; drop a video
              </p>
              <p className="mt-1 text-xs text-slate-400">MP4, MOV or WebM · up to 100 MB</p>
            </>
          )}
        </div>
      )}

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

      {value && (
        <div className="space-y-2">
          <video src={value.url} controls preload="metadata" className="aspect-video w-full rounded-lg border border-slate-200 bg-black" />
          <div className="flex items-center justify-between text-xs">
            <span className="text-emerald-600">Uploaded</span>
            <button
              type="button"
              onClick={() => onChange(null)}
              className="font-medium text-red-600 hover:underline"
            >
              Remove &amp; upload a different video
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
