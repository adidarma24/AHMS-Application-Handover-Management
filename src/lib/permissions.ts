import type { Application, Role } from "../types";
import type { Page } from "../App";

/**
 * Satu-satunya tempat yang mendefinisikan OTORISASI di AHMS:
 *  1. Halaman mana yang boleh dibuka tiap role   (PAGE_ACCESS)
 *  2. Aksi apa yang boleh dilakukan tiap role    (ROLE_PERMISSIONS)
 *  3. Data aplikasi mana yang boleh dilihat      (visibleApplications)
 * Layout (menu), App (route guard), ApplicationDetail (tombol aksi) dan
 * Profile (daftar hak akses) semuanya membaca dari sini.
 *
 * Catatan: ini kontrol di sisi frontend. Untuk produksi, aturan yang sama
 * WAJIB diulang di backend/API, karena kode frontend bisa diubah pengguna.
 */

export type Permission =
  | "app.submit"
  | "app.review"
  | "approval.final"
  | "actionitem.manage"
  | "report.view"
  | "masterdata.manage"
  | "audit.view";

export const PERMISSION_LABEL: Record<Permission, string> = {
  "app.submit": "Mengajukan handover aplikasi baru",
  "app.review": "Memberi review & persetujuan (approve / tolak)",
  "approval.final": "Memberi Final Approval dan menerbitkan Berita Acara",
  "actionitem.manage": "Menambah dan menyelesaikan action item",
  "report.view": "Melihat Laporan & Analytics",
  "masterdata.manage": "Mengelola Master Data dan status akun pengguna",
  "audit.view": "Melihat dan mengekspor Audit Log (accounting)",
};

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  "Project Manager": ["app.submit", "actionitem.manage"],
  "O&M Application Support": ["app.review", "actionitem.manage"],
  "Reviewer Teknis": ["app.review", "actionitem.manage"],
  "Business Owner": ["app.review", "report.view"],
  "Manager O&M": ["approval.final", "actionitem.manage", "report.view", "audit.view"],
  "System Administrator": ["masterdata.manage", "report.view", "audit.view"],
};

export const ROLE_SCOPE_LABEL: Record<Role, string> = {
  "Project Manager": "Hanya aplikasi yang Anda ajukan atau yang Anda jadikan PIC Project",
  "O&M Application Support": "Semua aplikasi",
  "Reviewer Teknis": "Semua aplikasi",
  "Business Owner": "Hanya aplikasi yang Anda miliki sebagai Business Owner",
  "Manager O&M": "Semua aplikasi",
  "System Administrator": "Semua aplikasi",
};

const EVERYONE: Role[] = [
  "Project Manager",
  "O&M Application Support",
  "Reviewer Teknis",
  "Business Owner",
  "Manager O&M",
  "System Administrator",
];

export const PAGE_ACCESS: Record<Page, Role[]> = {
  dashboard: EVERYONE,
  "handover-form": ["Project Manager"],
  "my-applications": [
    "Project Manager",
    "O&M Application Support",
    "Business Owner",
    "Manager O&M",
    "System Administrator",
  ],
  review: ["O&M Application Support", "Reviewer Teknis", "Business Owner", "Manager O&M"],
  "app-detail": EVERYONE,
  reports: ["Manager O&M", "System Administrator", "Business Owner"],
  "master-data": ["System Administrator"],
  "audit-log": ["Manager O&M", "System Administrator"],
  "action-items": EVERYONE,
  documents: EVERYONE,
  profile: EVERYONE,
};

export function can(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function canAccessPage(role: Role, page: Page): boolean {
  return PAGE_ACCESS[page].includes(role);
}

export function canViewApplication(user: { name: string; role: Role }, app: Application): boolean {
  if (user.role === "Project Manager") {
    return app.pic === user.name || app.history[0]?.user === user.name;
  }
  if (user.role === "Business Owner") {
    return app.businessOwner === user.name;
  }
  return true;
}

export function visibleApplications(
  apps: Application[],
  user: { name: string; role: Role },
): Application[] {
  return apps.filter((a) => canViewApplication(user, a));
}
