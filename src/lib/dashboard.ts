/**
 * Reconciles admin dashboard application figures so the overview table and the
 * status cards cannot disagree during a partial data load.
 */
export interface ApplicationOverviewInput {
  /** Total from the paginated admin applications endpoint (authoritative). */
  allTotal: number | null;
  /** Total from the aggregate stats endpoint (fallback only). */
  statsTotal: number | null;
  /** Pending total from the filtered admin applications endpoint. */
  pendingTotal: number | null;
}

export interface ApplicationOverview {
  total: number;
  pending: number;
  isEmpty: boolean;
}

export function reconcileApplicationOverview({
  allTotal,
  statsTotal,
  pendingTotal,
}: ApplicationOverviewInput): ApplicationOverview {
  const total = allTotal ?? statsTotal ?? 0;
  const pending = Math.max(0, Math.min(pendingTotal ?? 0, total));
  return { total, pending, isEmpty: total === 0 };
}
