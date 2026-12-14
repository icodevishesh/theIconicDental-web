"use client";

import { useEffect } from "react";
import type { WebinarView } from "@/lib/queries";

/** Inline player for a webinar's YouTube or uploaded video. */
export function WebinarVideo({ webinar, autoPlay = false }: { webinar: WebinarView; autoPlay?: boolean }) {
  if (webinar.youtube) {
    return (
      <iframe
        className="h-full w-full"
        src={`${webinar.youtube.embedUrl}${autoPlay ? "?autoplay=1" : ""}`}
        title={webinar.title}
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }
  if (webinar.videoUrl) {
    return (
      <video
        className="h-full w-full bg-black object-contain"
        src={webinar.videoUrl}
        poster={webinar.coverUrl || undefined}
        controls
        autoPlay={autoPlay}
        preload="metadata"
        playsInline
      />
    );
  }
  return null;
}

/** Full-screen modal that plays a recorded session. */
export function WebinarPlayerModal({
  webinar,
  onClose,
}: {
  webinar: WebinarView | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!webinar) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [webinar, onClose]);

  if (!webinar) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-deep/85 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={webinar.title}
        className="w-full max-w-[1000px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between gap-4 text-paper">
          <div>
            {webinar.topic && <span className="eyebrow no-rule text-aqua">{webinar.topic}</span>}
            <h3 className="text-[1.25rem] font-medium leading-snug">{webinar.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close video"
            className="grid h-10 w-10 flex-none place-items-center rounded-full border border-white/30 text-lg text-paper transition-colors hover:bg-white/10"
          >
            ✕
          </button>
        </div>
        <div className="aspect-video overflow-hidden rounded-[20px] bg-black shadow-[0_30px_80px_-30px_rgba(0,0,0,.8)]">
          <WebinarVideo webinar={webinar} autoPlay />
        </div>
      </div>
    </div>
  );
}
