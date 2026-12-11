/*
 * Local persistence: saved reports and the in-progress draft. Storage can be
 * unavailable (private mode, disabled), so every access fails quietly.
 */
import type { Submission } from "../scoring/types";
import { sanitizeSubmission } from "./share";

export interface SavedReport {
  id: string;
  createdAt: string;
  submission: Submission;
}

const HISTORY_KEY = "sibt:reports:v2";
const DRAFT_KEY = "sibt:draft:v2";
const MAX_REPORTS = 20;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

export function loadReports(): SavedReport[] {
  const list = read<unknown>(HISTORY_KEY, []);
  if (!Array.isArray(list)) return [];
  return list
    .filter((r): r is SavedReport => !!r && typeof r.id === "string" && !!r.submission)
    .map((r) => ({ ...r, submission: sanitizeSubmission(r.submission) }));
}

export function getReport(id: string): SavedReport | undefined {
  return loadReports().find((r) => r.id === id);
}

export function saveReport(submission: Submission, id?: string): SavedReport {
  const report: SavedReport = {
    id: id ?? Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    createdAt: new Date().toISOString(),
    submission,
  };
  const rest = loadReports().filter((r) => r.id !== report.id);
  write(HISTORY_KEY, [report, ...rest].slice(0, MAX_REPORTS));
  return report;
}

export function deleteReport(id: string): void {
  write(HISTORY_KEY, loadReports().filter((r) => r.id !== id));
}

export interface Draft {
  submission: Submission;
  step: number;
  editingId?: string;
}

export function loadDraft(): Draft | null {
  const d = read<Draft | null>(DRAFT_KEY, null);
  return d && d.submission ? { ...d, submission: sanitizeSubmission(d.submission) } : null;
}

export function saveDraft(draft: Draft | null): void {
  write(DRAFT_KEY, draft);
}
