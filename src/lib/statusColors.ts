import type { AppStatus, Criticality, ActionItem } from "../types";

export type BadgeVariant =
  | "draft"
  | "waiting"
  | "inprogress"
  | "approved"
  | "rejected"
  | "conditional"
  | "accepted"
  | "overdue"
  | "critical"
  | "high"
  | "medium"
  | "low"
  | "open"
  | "done"
  | "default";

/**
 * Satu sumber kebenaran untuk warna status/kritikalitas/prioritas di seluruh
 * aplikasi. Sebelum ini, mapping yang sama ditulis ulang secara terpisah di
 * MyApplications.tsx (getStatusVariant), ActionItems.tsx (statusVariant,
 * priorityVariant), ApplicationDetail.tsx (statusVariant, critVariant, dst),
 * Reports.tsx (getStatusVariant, critColor), MasterData.tsx (critBadgeVariant),
 * dan Dashboard.tsx — beberapa di antaranya bahkan tidak konsisten satu sama
 * lain (mis. warna "Medium" di pie chart Reports berbeda dari Badge di
 * halaman lain). Import dari sini supaya semua halaman otomatis seragam.
 */

// Urutan alur status, mengikuti definisi AppStatus di types.ts.
export const STATUS_ORDER: AppStatus[] = [
  "Draft",
  "Waiting for O&M Review",
  "Under Technical Review",
  "Rejected",
  "Approved",
  "Handover Accepted",
];

export const STATUS_BADGE_VARIANT: Record<AppStatus, BadgeVariant> = {
  Draft: "draft",
  "Waiting for O&M Review": "waiting",
  "Under Technical Review": "inprogress",
  Rejected: "rejected",
  Approved: "approved",
  "Handover Accepted": "accepted",
};

// Label pendek untuk ruang sempit (chart, badge di layar kecil) — status
// panjang seperti "Waiting for O&M Review" dipersingkat tanpa kehilangan makna.
export const STATUS_SHORT_LABEL: Record<AppStatus, string> = {
  Draft: "Draft",
  "Waiting for O&M Review": "Waiting O&M",
  "Under Technical Review": "Review Teknis",
  Rejected: "Ditolak",
  Approved: "Approved",
  "Handover Accepted": "Accepted",
};

export const CRITICALITY_BADGE_VARIANT: Record<Criticality, BadgeVariant> = {
  Critical: "critical",
  High: "high",
  Medium: "medium",
  Low: "low",
};

export const ACTION_ITEM_BADGE_VARIANT: Record<ActionItem["status"], BadgeVariant> = {
  overdue: "overdue",
  completed: "done",
  open: "open",
};

export const ACTION_ITEM_STATUS_LABEL: Record<ActionItem["status"], string> = {
  overdue: "OVERDUE",
  completed: "DONE",
  open: "OPEN",
};

export const PRIORITY_BADGE_VARIANT: Record<ActionItem["priority"], BadgeVariant> = {
  high: "high",
  medium: "medium",
  low: "low",
};

// Hex warna solid yang senada dengan tiap Badge variant di atas (dicocokkan
// dari kelas Tailwind di Badge.tsx) — dipakai untuk elemen non-Badge yang
// butuh warna solid: bar chart, pie chart, dot indikator, dll.
export const BADGE_HEX: Record<BadgeVariant, string> = {
  draft: "#9CA3AF",
  waiting: "#D97706",
  inprogress: "#2563EB",
  approved: "#16A34A",
  rejected: "#DC2626",
  conditional: "#2563EB",
  accepted: "#15803D",
  overdue: "#DC2626",
  critical: "#DC2626",
  high: "#EA580C",
  medium: "#D97706",
  low: "#6B7280",
  open: "#D97706",
  done: "#16A34A",
  default: "#9CA3AF",
};

export function statusBadgeVariant(status: string): BadgeVariant {
  return (STATUS_BADGE_VARIANT as Record<string, BadgeVariant>)[status] ?? "default";
}

export function criticalityBadgeVariant(criticality: string): BadgeVariant {
  return (CRITICALITY_BADGE_VARIANT as Record<string, BadgeVariant>)[criticality] ?? "default";
}

export function actionItemBadgeVariant(status: string): BadgeVariant {
  return (ACTION_ITEM_BADGE_VARIANT as Record<string, BadgeVariant>)[status] ?? "default";
}

export function priorityBadgeVariant(priority: string): BadgeVariant {
  return (PRIORITY_BADGE_VARIANT as Record<string, BadgeVariant>)[priority] ?? "default";
}

export function statusColor(status: string): string {
  return BADGE_HEX[statusBadgeVariant(status)];
}

export function criticalityColor(criticality: string): string {
  return BADGE_HEX[criticalityBadgeVariant(criticality)];
}
