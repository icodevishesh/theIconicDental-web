"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { WebinarView } from "@/lib/queries";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";

const VIDEO_LABEL: Record<WebinarView["videoSource"], string> = {
  none: "—",
  youtube: "YouTube",
  upload: "Uploaded",
};

function formatDate(iso: string): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminWebinarsPage() {
  const [items, setItems] = useState<WebinarView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingDelete, setPendingDelete] = useState<WebinarView | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/webinars");
        if (!res.ok) throw new Error((await res.json()).error || "Failed to load");
        const data: WebinarView[] = await res.json();
        if (active) setItems(data);
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Failed to load webinars");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const closeDelete = useCallback(() => {
    setPendingDelete(null);
    setDeleteError("");
  }, []);

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const res = await fetch(`/api/admin/webinars/${pendingDelete.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error || "Failed to delete");
      setItems((prev) => prev.filter((i) => i.id !== pendingDelete.id));
      setPendingDelete(null);
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : "Failed to delete webinar");
    } finally {
      setDeleting(false);
    }
  }

  const upcomingCount = items.filter((i) => i.isUpcoming).length;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Webinars</h2>
          <p className="text-sm text-slate-500">
            {items.length} webinar(s) · {upcomingCount} upcoming
          </p>
        </div>
        <Link
          href="/admin/webinars/new"
          className="rounded-lg bg-teal px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-teal/90"
        >
          + New Webinar
        </Link>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="py-10 text-center text-slate-400">Loading…</p>
      ) : items.length === 0 && !error ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 py-12 text-center text-slate-500">
          No webinars yet. Add your first session.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Webinar</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Video</th>
                <th className="px-4 py-3 font-semibold">Visibility</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {items.map((w) => (
                <tr key={w.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {w.coverUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={w.coverUrl}
                          alt=""
                          className="h-12 w-20 flex-none rounded-md border border-slate-200 object-cover"
                        />
                      ) : (
                        <span className="grid h-12 w-20 flex-none place-items-center rounded-md bg-teal/10 text-xs font-semibold text-teal">
                          LIVE
                        </span>
                      )}
                      <div className="min-w-0">
                        <b className="block max-w-[280px] truncate text-slate-900">{w.title}</b>
                        <span className="block max-w-[280px] truncate text-xs text-slate-500">
                          {[w.topic, w.speakerName].filter(Boolean).join(" · ") || "—"}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDate(w.scheduledAt)}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        w.isUpcoming
                          ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border border-slate-200 bg-slate-100 text-slate-600"
                      }`}
                    >
                      {w.isUpcoming ? "Upcoming" : "Recorded"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">{VIDEO_LABEL[w.videoSource]}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs">
                    <span className={w.published ? "text-emerald-700" : "text-slate-500"}>
                      {w.published ? "Published" : "Hidden"}
                    </span>
                    {w.featured && <span className="ml-2 font-medium text-amber-600">★ Featured</span>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Link
                        href={`/admin/webinars/${w.id}/edit`}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50"
                      >
                        Edit
                      </Link>
                      <button
                        onClick={() => {
                          setDeleteError("");
                          setPendingDelete(w);
                        }}
                        className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete this webinar?"
        busy={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={closeDelete}
      >
        This will permanently remove{" "}
        <b className="text-slate-900">{pendingDelete?.title}</b>
        {pendingDelete?.videoSource === "upload" && " and its uploaded video"}. This can&apos;t be
        undone.
      </ConfirmDialog>
    </div>
  );
}
