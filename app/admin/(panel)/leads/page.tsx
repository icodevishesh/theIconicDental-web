"use client";

import { useCallback, useEffect, useState } from "react";
import type { LeadView, LeadsResponse } from "@/app/api/admin/leads/route";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";

const PAGE_SIZE = 5;

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminLeadsPage() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<LeadsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<LeadView | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/admin/leads?page=${page}&limit=${PAGE_SIZE}`);
        if (!res.ok) throw new Error((await res.json()).error || "Failed to load");
        const json: LeadsResponse = await res.json();
        if (active) {
          setData(json);
          setError("");
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Failed to load leads");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [page, reloadKey]);

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const currentPage = data?.page ?? page;
  const from = total === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const to = (currentPage - 1) * PAGE_SIZE + items.length;

  /** Fetch another page (or refetch the current one when p === currentPage). */
  function goToPage(p: number) {
    setLoading(true);
    if (p === page) setReloadKey((k) => k + 1);
    else setPage(p);
  }

  function openDelete(lead: LeadView) {
    setDeleteError("");
    setPendingDelete(lead);
  }

  const closeDelete = useCallback(() => {
    setPendingDelete(null);
    setDeleteError("");
  }, []);

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const res = await fetch(`/api/admin/leads/${pendingDelete.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error || "Failed to delete");
      setPendingDelete(null);
      // Step back a page if we just removed the last row on it; otherwise refetch
      // so the next lead slides up into the current page.
      goToPage(items.length === 1 && currentPage > 1 ? currentPage - 1 : currentPage);
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : "Failed to delete lead");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-slate-900">Leads</h2>
        <p className="text-sm text-slate-500">{total} contact form submission(s)</p>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading && !data ? (
        <p className="py-10 text-center text-slate-400">Loading…</p>
      ) : total === 0 && !error ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 py-12 text-center text-slate-500">
          No leads yet.
        </div>
      ) : (
        <>
          <div className={`overflow-x-auto rounded-xl border border-slate-200 ${loading ? "opacity-60" : ""}`}>
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Phone</th>
                  <th className="px-4 py-3 font-semibold">Are you a</th>
                  <th className="px-4 py-3 font-semibold">Product category</th>
                  <th className="px-4 py-3 font-semibold">Submitted</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {items.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                      {lead.firstName || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {lead.email ? (
                        <a href={`mailto:${lead.email}`} className="text-teal hover:underline">
                          {lead.email}
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                      {[lead.countryCode, lead.phone].filter(Boolean).join(" ") || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700">{lead.role || "—"}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                      {lead.productCategory || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                      {formatDate(lead.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        onClick={() => openDelete(lead)}
                        className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-xs text-slate-500">
              Showing {from}–{to} of {total}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => goToPage(Math.max(1, currentPage - 1))}
                disabled={loading || currentPage <= 1}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                ← Previous
              </button>
              <span className="text-xs text-slate-600">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => goToPage(Math.min(totalPages, currentPage + 1))}
                disabled={loading || currentPage >= totalPages}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next →
              </button>
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete this lead?"
        busy={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={closeDelete}
      >
        This will permanently remove the submission from{" "}
        <b className="text-slate-900">{pendingDelete?.firstName || "this contact"}</b>
        {pendingDelete?.email && <> ({pendingDelete.email})</>}. This can&apos;t be undone.
      </ConfirmDialog>
    </div>
  );
}
