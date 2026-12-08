import { useSyncExternalStore } from "react";
import type { AppState, Application } from "../types";

/**
 * ACCOUNTING di AHMS: catatan audit "siapa melakukan apa, kapan, dan hasilnya".
 *
 * Yang dicatat: login/logout/sesi berakhir/login gagal (auth), akses ditolak
 * (access), perubahan data aplikasi (data), perubahan master data (master),
 * serta cetak/unduh/export (export).
 *
 * Catatan: log disimpan di localStorage browser (demo, maks 2000 entri terbaru)
 * dan sengaja TIDAK punya fungsi hapus/ubah. Untuk produksi, log harus ditulis
 * ke server secara append-only supaya tidak bisa dimanipulasi dari browser.
 */

export type AuditCategory = "auth" | "access" | "data" | "master" | "export";
export type AuditResult = "success" | "failure" | "denied";

export interface AuditEntry {
  id: string;
  timestamp: string; // ISO
  user: string;
  role: string;
  category: AuditCategory;
  action: string;
  result: AuditResult;
}

const KEY = "ahms_audit_log";
const MAX_ENTRIES = 2000;

let cache: AuditEntry[] | null = null;
const listeners = new Set<() => void>();

function load(): AuditEntry[] {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? (JSON.parse(raw) as AuditEntry[]) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function notify() {
  listeners.forEach((fn) => fn());
}

if (typeof window !== "undefined") {
  // Sinkron antar tab browser
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      cache = null;
      notify();
    }
  });
}

export function logAudit(entry: Omit<AuditEntry, "id" | "timestamp">) {
  const full: AuditEntry = {
    ...entry,
    id: `au-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  };
  cache = [full, ...load()].slice(0, MAX_ENTRIES);
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // penyimpanan penuh/tidak tersedia — log tetap ada di memori selama sesi
  }
  notify();
}

export function getAuditLog(): AuditEntry[] {
  return load();
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Hook: daftar log (terbaru dulu), otomatis update saat ada entri baru */
export function useAuditLog(): AuditEntry[] {
  return useSyncExternalStore(subscribe, getAuditLog);
}

/** Ringkas perubahan pada satu aplikasi menjadi kalimat-kalimat audit */
export function describeAppChange(prev: Application, updates: Partial<Application>): string[] {
  const out: string[] = [];
  const name = prev.name;

  if (updates.status && updates.status !== prev.status) {
    out.push(`Status "${name}": ${prev.status} → ${updates.status}`);
  }
  if (updates.beritaAcaraNumber && updates.beritaAcaraNumber !== prev.beritaAcaraNumber) {
    out.push(`Berita Acara ${updates.beritaAcaraNumber} diterbitkan untuk "${name}"`);
  }
  if (updates.reviewers) {
    updates.reviewers.forEach((r) => {
      const old = prev.reviewers.find((x) => x.role === r.role && x.name === r.name) ?? prev.reviewers.find((x) => x.role === r.role);
      if (old && old.status !== r.status) {
        out.push(`Review ${r.role} (${r.name}) untuk "${name}": ${old.status} → ${r.status}`);
      }
    });
  }
  if (updates.actionItems) {
    const before = new Map(prev.actionItems.map((a) => [a.id, a]));
    updates.actionItems.forEach((a) => {
      const old = before.get(a.id);
      if (!old) out.push(`Action item ditambahkan di "${name}": ${a.title}`);
      else if (old.status !== a.status) out.push(`Action item "${a.title}" di "${name}": ${old.status} → ${a.status}`);
    });
  }
  if (out.length === 0 && Object.keys(updates).some((k) => k !== "history")) {
    out.push(`Data aplikasi "${name}" diperbarui (${Object.keys(updates).filter((k) => k !== "history").join(", ")})`);
  }
  return out;
}

const MASTER_LABEL: Record<string, string> = {
  users: "Pengguna",
  picList: "PIC",
  vendors: "Vendor",
  environments: "Environment",
  checklistItems: "Checklist",
};

/** Ringkas perubahan master data (tambah / hapus / ubah per koleksi) */
export function describeStateChange(prev: AppState, updates: Partial<AppState>): string[] {
  const out: string[] = [];
  (Object.keys(updates) as (keyof AppState)[]).forEach((key) => {
    if (key === "applications") return;
    const before = (prev[key] as unknown as { id: string; name?: string }[]) ?? [];
    const after = (updates[key] as unknown as { id: string; name?: string }[]) ?? [];
    const label = MASTER_LABEL[key] ?? String(key);
    const beforeMap = new Map(before.map((x) => [x.id, x]));
    const afterMap = new Map(after.map((x) => [x.id, x]));

    after.forEach((x) => {
      const old = beforeMap.get(x.id);
      const display = (x as { name?: string; text?: string }).name ?? (x as { text?: string }).text ?? x.id;
      if (!old) out.push(`Master ${label}: menambah "${display}"`);
      else if (JSON.stringify(old) !== JSON.stringify(x)) {
        const o = old as unknown as Record<string, unknown>;
        const n = x as unknown as Record<string, unknown>;
        if (key === "users" && o.active !== n.active) {
          out.push(`Master Pengguna: akun "${display}" ${n.active ? "diaktifkan" : "dinonaktifkan"}`);
        } else if (key === "users" && o.role !== n.role) {
          out.push(`Master Pengguna: role "${display}" ${String(o.role)} → ${String(n.role)}`);
        } else {
          out.push(`Master ${label}: mengubah "${display}"`);
        }
      }
    });
    before.forEach((x) => {
      if (!afterMap.has(x.id)) {
        const display = (x as { name?: string; text?: string }).name ?? (x as { text?: string }).text ?? x.id;
        out.push(`Master ${label}: menghapus "${display}"`);
      }
    });
  });
  return out;
}
