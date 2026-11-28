"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useAuth } from "@/lib/api/auth";
import { communityApi } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { ParticipantLayout } from "@/components/participant/participant-layout";
import { StatusBadge } from "@/components/dashboard/status-badge";

type Task = {
  id: string;
  title: string;
  description?: string | null;
  program_name?: string | null;
  priority?: string | null;
  status: string;
  due_date?: string | null;
  created_at?: string | null;
  feedback?: string | null;
  submission_description?: string | null;
  submission_link?: string | null;
  submission_file_url?: string | null;
  submitted_at?: string | null;
  instructions?: string | null;
  resources?: Array<{ label?: string; url?: string }> | null;
};

const STATUSES = ["pending", "in_progress", "submitted", "completed", "overdue", "changes_requested"];

export default function MemberTasksPage() {
  const { accessToken, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Task | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitDesc, setSubmitDesc] = useState("");
  const [submitLink, setSubmitLink] = useState("");
  const [submitFile, setSubmitFile] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!accessToken) { setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      const res = await communityApi.getMyTasks(accessToken);
      if (res.ok) setTasks(res.data ?? []);
      else setError(res.error?.message || "Failed to load tasks.");
    } catch {
      setError("Unable to load tasks.");
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => { load(); }, [load]);

  if (isLoading || loading) {
    return (
      <ParticipantLayout>
        <div className="p-6 text-ink-muted">Loading tasks…</div>
      </ParticipantLayout>
    );
  }
  if (!isAuthenticated) {
    return (
      <ParticipantLayout>
        <div className="p-6 text-ink-muted">Please sign in to view your tasks.</div>
      </ParticipantLayout>
    );
  }

  const filtered = tasks.filter((t) => {
    if (filter !== "all" && t.status !== filter) return false;
    const q = search.toLowerCase();
    if (q && !t.title.toLowerCase().includes(q)) return false;
    return true;
  });

  const stats = {
    total: tasks.length,
    pending: tasks.filter((t) => t.status === "pending").length,
    inProgress: tasks.filter((t) => t.status === "in_progress").length,
    submitted: tasks.filter((t) => t.status === "submitted").length,
    completed: tasks.filter((t) => t.status === "completed").length,
    overdue: tasks.filter((t) => t.status === "overdue").length,
  };

  async function markInProgress(task: Task) {
    if (!accessToken) return;
    await communityApi.updateMyTaskStatus(accessToken, task.id, "in_progress");
    await load();
  }

  async function submitTask(task: Task) {
    if (!accessToken) return;
    setSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(null);
    try {
      const res = await communityApi.submitMyTask(accessToken, task.id, {
        description: submitDesc,
        link: submitLink || undefined,
        file_url: submitFile || undefined,
      });
      if (res.ok) {
        setSubmitSuccess("Task submitted successfully.");
        setSubmitDesc("");
        setSubmitLink("");
        setSubmitFile("");
        await load();
        const updated = (res.data as Task) ?? task;
        setSelected(updated);
      } else {
        setSubmitError(res.error?.message || "Submission failed.");
      }
    } catch {
      setSubmitError("Unable to submit task.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ParticipantLayout>
      <div className="space-y-6 p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-ink">My Tasks</h1>
        </div>

        {error && <div className="rounded-md border border-danger-soft bg-danger-soft p-3 text-sm text-danger" role="alert">{error}</div>}

        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-lg border border-line bg-surface p-3 text-center"><div className="text-xl font-bold">{stats.total}</div><div className="text-xs text-ink-muted">Total</div></div>
          <div className="rounded-lg border border-line bg-surface p-3 text-center"><div className="text-xl font-bold">{stats.pending}</div><div className="text-xs text-ink-muted">Pending</div></div>
          <div className="rounded-lg border border-line bg-surface p-3 text-center"><div className="text-xl font-bold">{stats.inProgress}</div><div className="text-xs text-ink-muted">In progress</div></div>
          <div className="rounded-lg border border-line bg-surface p-3 text-center"><div className="text-xl font-bold">{stats.submitted}</div><div className="text-xs text-ink-muted">Submitted</div></div>
          <div className="rounded-lg border border-line bg-surface p-3 text-center"><div className="text-xl font-bold">{stats.completed}</div><div className="text-xs text-ink-muted">Completed</div></div>
          <div className="rounded-lg border border-line bg-surface p-3 text-center"><div className="text-xl font-bold">{stats.overdue}</div><div className="text-xs text-ink-muted">Overdue</div></div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Input placeholder="Search tasks…" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-md border border-line bg-surface px-3 py-2 text-sm">
            <option value="all">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl border border-line bg-surface p-8 text-center text-ink-muted">No tasks found.</div>
        ) : (
          <div className="space-y-3">
            {filtered.map((task) => (
              <div key={task.id} className="rounded-xl border border-line bg-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-ink">{task.title}</h3>
                    {task.description && <p className="mt-1 text-sm text-ink-muted line-clamp-2">{task.description}</p>}
                    <div className="mt-2 flex flex-wrap gap-2 text-xs text-ink-muted">
                      {task.program_name && <span>{task.program_name}</span>}
                      {task.priority && <span>Priority: {task.priority}</span>}
                      {task.due_date && <span>Due: {new Date(task.due_date).toLocaleDateString()}</span>}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <StatusBadge status={task.status as any} />
                    <Button size="sm" variant="outline" onClick={() => setSelected(task)}>View</Button>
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
                {selected.description && <p className="text-sm text-ink">{selected.description}</p>}
                <div className="text-sm text-ink-muted">
                  {selected.program_name && <div>Program: {selected.program_name}</div>}
                  {selected.priority && <div>Priority: {selected.priority}</div>}
                  {selected.due_date && <div>Due: {new Date(selected.due_date).toLocaleDateString()}</div>}
                  <div>Status: {selected.status}</div>
                </div>
                {selected.feedback && (
                  <div className="rounded-md border border-line bg-surface-raised p-3 text-sm">
                    <div className="font-medium text-ink">Feedback</div>
                    <div className="text-ink-muted">{selected.feedback}</div>
                  </div>
                )}
                {selected.submission_description && (
                  <div className="rounded-md border border-line bg-surface-raised p-3 text-sm">
                    <div className="font-medium text-ink">Your submission</div>
                    <div className="text-ink-muted">{selected.submission_description}</div>
                    {selected.submission_link && <a href={selected.submission_link} className="text-emerald underline" target="_blank" rel="noreferrer">{selected.submission_link}</a>}
                  </div>
                )}
                {selected.status === "pending" && (
                  <Button size="sm" onClick={() => markInProgress(selected)}>Start task</Button>
                )}
                {["pending", "in_progress", "changes_requested"].includes(selected.status) && (
                  <div className="space-y-3 border-t border-line pt-4">
                    <h3 className="font-medium text-ink">Submit work</h3>
                    <Field label="Description">
                      <Textarea value={submitDesc} onChange={(e) => setSubmitDesc(e.target.value)} placeholder="Describe your work…" />
                    </Field>
                    <Field label="GitHub / project URL">
                      <Input value={submitLink} onChange={(e) => setSubmitLink(e.target.value)} placeholder="https://…" />
                    </Field>
                    <Field label="External resource link">
                      <Input value={submitFile} onChange={(e) => setSubmitFile(e.target.value)} placeholder="https://…" />
                    </Field>
                    {submitError && <div className="text-sm text-danger" role="alert">{submitError}</div>}
                    {submitSuccess && <div className="text-sm text-emerald">{submitSuccess}</div>}
                    <Button onClick={() => submitTask(selected)} disabled={submitting}>
                      {submitting ? "Submitting…" : "Submit"}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </ParticipantLayout>
  );
}