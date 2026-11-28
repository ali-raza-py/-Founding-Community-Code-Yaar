"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/api/auth";
import { communityApi } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { StatusBadge } from "@/components/dashboard/status-badge";

type Task = {
  id: string;
  title: string;
  description?: string | null;
  program_name?: string | null;
  assigned_name?: string | null;
  assigned_email?: string | null;
  priority?: string | null;
  status: string;
  due_date?: string | null;
  submission_description?: string | null;
  submission_link?: string | null;
  submission_file_url?: string | null;
  feedback?: string | null;
  created_at?: string | null;
};

export default function AdminTasksReviewPage() {
  const { accessToken, isAuthenticated, isLoading, isAdmin } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Task | null>(null);
  const [feedback, setFeedback] = useState("");
  const [reason, setReason] = useState("");
  const [acting, setActing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!accessToken) { setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      const res = await communityApi.getAdminTasks(accessToken, { page: 1, pageSize: 50 });
      if (res.ok) setTasks(res.data?.items ?? []);
      else setError(res.error?.message || "Failed to load tasks.");
    } catch {
      setError("Unable to load tasks.");
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => { load(); }, [load]);

  if (isLoading || loading) return <div className="p-6 text-ink-muted">Loading…</div>;
  if (!isAuthenticated || !isAdmin) return <div className="p-6 text-ink-muted">Admin access required.</div>;

  async function approve(task: Task) {
    if (!accessToken) return;
    setActing(true); setActionError(null);
    try {
      const res = await communityApi.completeAdminTask(accessToken, task.id);
      if (res.ok) { setSelected(null); await load(); }
      else setActionError(res.error?.message || "Approve failed.");
    } catch { setActionError("Unable to approve."); }
    finally { setActing(false); }
  }

  async function requestChanges(task: Task) {
    if (!accessToken) return;
    setActing(true); setActionError(null);
    try {
      const res = await communityApi.updateAdminTask(accessToken, task.id, { status: "changes_requested", feedback });
      if (res.ok) { setSelected(null); setFeedback(""); await load(); }
      else setActionError(res.error?.message || "Request changes failed.");
    } catch { setActionError("Unable to request changes."); }
    finally { setActing(false); }
  }

  async function reject(task: Task) {
    if (!accessToken) return;
    setActing(true); setActionError(null);
    try {
      const res = await communityApi.updateAdminTask(accessToken, task.id, { status: "cancelled", feedback: reason || "Rejected" });
      if (res.ok) { setSelected(null); setReason(""); await load(); }
      else setActionError(res.error?.message || "Reject failed.");
    } catch { setActionError("Unable to reject."); }
    finally { setActing(false); }
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <h1 className="text-2xl font-bold text-ink">Task Review</h1>
      {error && <div className="rounded-md border border-danger-soft bg-danger-soft p-3 text-sm text-danger" role="alert">{error}</div>}
      {tasks.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface p-8 text-center text-ink-muted">No tasks.</div>
      ) : (
        <div className="space-y-3">
          {tasks.map((t) => (
            <div key={t.id} className="rounded-xl border border-line bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-semibold text-ink">{t.title}</h3>
                  <div className="mt-1 text-xs text-ink-muted">
                    {t.assigned_name || "Not provided"} · {t.assigned_email || "—"} · {t.program_name || "—"}
                  </div>
                  {t.submission_description && (
                    <p className="mt-2 text-sm text-ink-muted line-clamp-2">{t.submission_description}</p>
                  )}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <StatusBadge status={t.status} />
                  <Button size="sm" variant="outline" onClick={() => { setSelected(t); setFeedback(t.feedback || ""); setReason(""); setActionError(null); }}>Review</Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <div className="flex max-h-[calc(100dvh-2rem)] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-lg">
            <div className="flex shrink-0 items-start justify-between p-6">
              <h2 className="text-lg font-semibold text-ink">{selected.title}</h2>
              <button type="button" onClick={() => setSelected(null)} className="rounded-md p-2 text-ink-muted hover:bg-surface-raised" aria-label="Close">✕</button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-6 space-y-4">
              <div className="text-sm text-ink-muted">
                <div>Participant: {selected.assigned_name || "Not provided"} ({selected.assigned_email || "—"})</div>
                <div>Program: {selected.program_name || "—"}</div>
                <div>Status: {selected.status}</div>
                {selected.due_date && <div>Due: {new Date(selected.due_date).toLocaleDateString()}</div>}
              </div>
              {selected.description && <p className="text-sm text-ink">{selected.description}</p>}
              {selected.submission_description && (
                <div className="rounded-md border border-line bg-surface-raised p-3 text-sm">
                  <div className="font-medium text-ink">Submission</div>
                  <div className="text-ink-muted">{selected.submission_description}</div>
                  {selected.submission_link && <a href={selected.submission_link} target="_blank" rel="noreferrer" className="text-emerald underline">{selected.submission_link}</a>}
                  {selected.submission_file_url && <a href={selected.submission_file_url} target="_blank" rel="noreferrer" className="text-emerald underline">{selected.submission_file_url}</a>}
                </div>
              )}
              {selected.feedback && (
                <div className="rounded-md border border-line bg-surface-raised p-3 text-sm">
                  <div className="font-medium text-ink">Previous feedback</div>
                  <div className="text-ink-muted">{selected.feedback}</div>
                </div>
              )}
              <Field label="Feedback">
                <Textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Feedback for the participant…" />
              </Field>
              <Field label="Rejection reason (if rejecting)">
                <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason…" />
              </Field>
              {actionError && <div className="text-sm text-danger" role="alert">{actionError}</div>}
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => approve(selected)} disabled={acting}>{acting ? "…" : "Approve"}</Button>
                <Button variant="outline" onClick={() => requestChanges(selected)} disabled={acting}>{acting ? "…" : "Request changes"}</Button>
                <Button variant="outline" onClick={() => reject(selected)} disabled={acting}>{acting ? "…" : "Reject"}</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}