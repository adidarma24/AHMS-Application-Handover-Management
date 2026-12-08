import type { CSSProperties } from "react";

/**
 * Token visual bersama untuk semua chart Recharts (Dashboard, Reports).
 * Sebelumnya object style tooltip yang identik di-copy-paste di banyak
 * tempat (4x di Reports.tsx saja, plus Dashboard.tsx) — sekarang cukup
 * import dari sini supaya kalau mau ganti tampilan tooltip, cukup di
 * satu tempat.
 */
export const CHART_TOOLTIP_STYLE: CSSProperties = {
  fontSize: 12,
  borderRadius: 8,
  border: "1px solid #e5e7eb",
  boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
};

export const CHART_TOOLTIP_CURSOR = { fill: "#f8fafc" };

export const CHART_AXIS_TICK = { fontSize: 11, fill: "#9ca3af" };

export const CHART_GRID_STROKE = "#f1f5f9";

// Warna netral untuk seri "diajukan/total" di berbagai chart tren — dipakai
// bareng oleh Dashboard & Reports supaya nuansa indigo-nya senada.
export const CHART_NEUTRAL_FILL = "#c7d2fe";

// Palet kategorikal untuk chart yang datanya TIDAK punya makna status/
// kritikalitas sendiri (mis. "Top PIC by Volume") — sengaja dipisah dari
// BADGE_HEX supaya tidak "meminjam" warna yang sudah bermakna di tempat lain.
export const CHART_CATEGORICAL_PALETTE = [
  "#4f46e5",
  "#0891b2",
  "#7c3aed",
  "#16A34A",
  "#D97706",
  "#DC2626",
];
