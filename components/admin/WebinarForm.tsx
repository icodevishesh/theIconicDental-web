"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import type { WebinarView } from "@/lib/queries";
import { extractYouTubeId } from "@/lib/youtube";
import ImageUploader from "@/components/ImageUploader";
import { VideoUploader, type UploadedVideo } from "./VideoUploader";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-teal focus:ring-1 focus:ring-teal";
const labelClass = "mb-1 block text-xs font-semibold text-slate-700";

type VideoSource = WebinarView["videoSource"];

type FormState = {
  title: string;
  description: string;
  topic: string;
  speakerName: string;
  speakerRole: string;
  /**
   * Value of the datetime-local input (admin's local time). null = untouched,
   * i.e. show the saved date converted to the browser's time zone.
   */
  scheduledLocal: string | null;
  durationMinutes: number;
  registerUrl: string;
  videoSource: VideoSource;
  youtube: string;
  video: UploadedVideo | null;
  thumbnailUrl: string;
  featured: boolean;
  published: boolean;
};

/** ISO (UTC) → "YYYY-MM-DDTHH:mm" in the browser's local time zone. */
function isoToLocalInput(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromWebinar(w?: WebinarView): FormState {
  return {
    title: w?.title ?? "",
    description: w?.description ?? "",
    topic: w?.topic ?? "",
    speakerName: w?.speakerName ?? "",
    speakerRole: w?.speakerRole ?? "",
    scheduledLocal: null,
    durationMinutes: w?.durationMinutes ?? 60,
    registerUrl: w?.registerUrl ?? "",
    videoSource: w?.videoSource ?? "none",
    youtube: w?.youtube?.watchUrl ?? "",
    video: w?.videoUrl ? { url: w.videoUrl, publicId: w.videoPublicId } : null,
    thumbnailUrl: w?.thumbnailUrl ?? "",
    featured: w?.featured ?? false,
    published: w?.published ?? true,
  };
}

const noopSubscribe = () => () => {};

const SOURCE_OPTIONS: { value: VideoSource; label: string; hint: string }[] = [
  { value: "none", label: "No video yet", hint: "Upcoming live session" },
  { value: "youtube", label: "YouTube", hint: "Link, embed code or ID" },
  { value: "upload", label: "Upload video", hint: "MP4 / MOV / WebM" },
];

export function WebinarForm({ webinar }: { webinar?: WebinarView }) {
  const router = useRouter();
  const editing = !!webinar;
  const [form, setForm] = useState<FormState>(fromWebinar(webinar));
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [videoUploading, setVideoUploading] = useState(false);
  // Local time depends on the browser's time zone, so it is only computed once
  // hydrated (the server render shows an empty field instead of a wrong time).
  const inBrowser = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const timeZone = inBrowser ? Intl.DateTimeFormat().resolvedOptions().timeZone : "";
  const scheduledLocal =
    form.scheduledLocal ?? (inBrowser ? isoToLocalInput(webinar?.scheduledAt ?? "") : "");

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  const previewId = form.videoSource === "youtube" ? extractYouTubeId(form.youtube) : null;
  const youtubeInvalid = form.videoSource === "youtube" && form.youtube.trim() !== "" && !previewId;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFields({});

    const scheduled = new Date(scheduledLocal);
    if (!scheduledLocal || Number.isNaN(scheduled.getTime())) {
      setFields({ scheduledAt: "Enter a valid date & time." });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title,
        description: form.description,
        topic: form.topic,
        speakerName: form.speakerName,
        speakerRole: form.speakerRole,
        scheduledAt: scheduled.toISOString(),
        durationMinutes: form.durationMinutes,
        registerUrl: form.registerUrl,
        videoSource: form.videoSource,
        youtube: form.videoSource === "youtube" ? form.youtube : "",
        videoUrl: form.videoSource === "upload" ? form.video?.url ?? "" : "",
        videoPublicId: form.videoSource === "upload" ? form.video?.publicId ?? "" : "",
        thumbnailUrl: form.thumbnailUrl,
        featured: form.featured,
        published: form.published,
      };
      const url = editing ? `/api/admin/webinars/${webinar!.id}` : "/api/admin/webinars";
      const res = await fetch(url, {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Save failed");
        if (data.fields) setFields(data.fields);
        return;
      }
      router.push("/admin/webinars");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const fieldError = (key: string) =>
    fields[key] ? <p className="mt-1 text-xs text-red-600">{fields[key]}</p> : null;

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">{editing ? "Edit Webinar" : "New Webinar"}</h2>
        <button
          type="button"
          onClick={() => router.push("/admin/webinars")}
          className="text-xs font-medium text-slate-500 hover:text-slate-900"
        >
          ← Back
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <div>
        <label className={labelClass}>Title *</label>
        <input
          className={inputClass}
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
          placeholder="Digital Denture Masterclass"
          required
        />
        {fieldError("title")}
      </div>

      <div>
        <label className={labelClass}>Description *</label>
        <textarea
          className={inputClass}
          rows={4}
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder="What attendees will learn…"
          required
        />
        {fieldError("description")}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className={labelClass}>Topic</label>
          <input
            className={inputClass}
            value={form.topic}
            onChange={(e) => set("topic", e.target.value)}
            placeholder="Digital dentures"
          />
          {fieldError("topic")}
        </div>
        <div>
          <label className={labelClass}>Speaker name</label>
          <input className={inputClass} value={form.speakerName} onChange={(e) => set("speakerName", e.target.value)} />
          {fieldError("speakerName")}
        </div>
        <div>
          <label className={labelClass}>Speaker role</label>
          <input
            className={inputClass}
            value={form.speakerRole}
            onChange={(e) => set("speakerRole", e.target.value)}
            placeholder="Lead CAD Designer"
          />
          {fieldError("speakerRole")}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label className={labelClass}>Date &amp; time *</label>
          <input
            type="datetime-local"
            className={inputClass}
            value={scheduledLocal}
            onChange={(e) => set("scheduledLocal", e.target.value)}
            required
          />
          <p className="mt-1 text-[11px] text-slate-400">
            Your local time{timeZone ? ` (${timeZone})` : ""}. Future dates show as Upcoming; past dates as Recorded.
          </p>
          {fieldError("scheduledAt")}
        </div>
        <div>
          <label className={labelClass}>Duration (minutes)</label>
          <input
            type="number"
            min={1}
            max={600}
            className={inputClass}
            value={form.durationMinutes}
            onChange={(e) => set("durationMinutes", Number(e.target.value))}
          />
          {fieldError("durationMinutes")}
        </div>
      </div>

      <div>
        <label className={labelClass}>Registration link (optional)</label>
        <input
          className={inputClass}
          value={form.registerUrl}
          onChange={(e) => set("registerUrl", e.target.value)}
          placeholder="https://zoom.us/webinar/register/…"
        />
        <p className="mt-1 text-[11px] text-slate-400">
          Shown as &ldquo;Register&rdquo; on upcoming sessions. If blank, visitors are sent to the contact page.
        </p>
        {fieldError("registerUrl")}
      </div>

      {/* Video */}
      <fieldset className="rounded-xl border border-slate-200 p-4">
        <legend className="px-1 text-xs font-semibold text-slate-700">Video</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {SOURCE_OPTIONS.map((opt) => {
            const active = form.videoSource === opt.value;
            return (
              <label
                key={opt.value}
                className={`flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2.5 text-sm transition-colors ${
                  active ? "border-teal bg-teal/5" : "border-slate-200 hover:border-slate-300"
                } ${videoUploading ? "pointer-events-none opacity-60" : ""}`}
              >
                <input
                  type="radio"
                  name="videoSource"
                  className="mt-1 accent-teal"
                  checked={active}
                  onChange={() => set("videoSource", opt.value)}
                />
                <span>
                  <b className="block font-semibold text-slate-900">{opt.label}</b>
                  <span className="text-xs text-slate-500">{opt.hint}</span>
                </span>
              </label>
            );
          })}
        </div>

        {form.videoSource === "youtube" && (
          <div className="mt-4">
            <label className={labelClass}>YouTube video (URL, embed code, or ID) *</label>
            <textarea
              className={inputClass}
              rows={2}
              value={form.youtube}
              onChange={(e) => set("youtube", e.target.value)}
              placeholder="https://www.youtube.com/watch?v=…  or  <iframe …>  or  dQw4w9WgXcQ"
            />
            {youtubeInvalid && (
              <p className="mt-1 text-xs text-red-600">Could not detect a YouTube video ID.</p>
            )}
            {fieldError("youtube")}
            {previewId && (
              <div className="mt-3 overflow-hidden rounded-lg border border-slate-200">
                <iframe
                  className="aspect-video w-full"
                  src={`https://www.youtube-nocookie.com/embed/${previewId}`}
                  title="YouTube preview"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            )}
          </div>
        )}

        {form.videoSource === "upload" && (
          <div className="mt-4">
            <VideoUploader
              value={form.video}
              onChange={(v) => set("video", v)}
              onUploadingChange={setVideoUploading}
            />
            {fieldError("videoUrl")}
          </div>
        )}
      </fieldset>

      <div>
        <label className={labelClass}>Cover image (optional)</label>
        <p className="mb-2 text-[11px] text-slate-400">
          Leave empty to use the video&apos;s own thumbnail.
        </p>
        <ImageUploader value={form.thumbnailUrl} onChange={(url) => set("thumbnailUrl", url)} />
        {fieldError("thumbnailUrl")}
      </div>

      <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            className="accent-teal h-4 w-4 rounded border-slate-300"
            checked={form.published}
            onChange={(e) => set("published", e.target.checked)}
          />
          Published (visible on site)
        </label>
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            className="accent-teal h-4 w-4 rounded border-slate-300"
            checked={form.featured}
            onChange={(e) => set("featured", e.target.checked)}
          />
          Featured (highlighted at the top of the webinars page)
        </label>
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={saving || youtubeInvalid || videoUploading}
          className="rounded-lg bg-teal px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-teal/90 disabled:opacity-60"
        >
          {saving ? "Saving…" : videoUploading ? "Waiting for upload…" : editing ? "Save Changes" : "Create Webinar"}
        </button>
      </div>
    </form>
  );
}
