import { Inbox } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  message: string;
  icon?: LucideIcon;
  className?: string;
}

/**
 * State "tidak ada data" yang seragam untuk tabel/list kosong. Sebelumnya
 * tiap halaman menulis teks ini sendiri dengan padding & ukuran beda-beda —
 * bahkan Review.tsx pakai inline style={{fontSize:14}} alih-alih Tailwind.
 * Dipakai langsung di dalam <td colSpan> untuk baris tabel, atau berdiri
 * sendiri untuk list/card kosong.
 */
export default function EmptyState({
  message,
  icon: Icon = Inbox,
  className = "",
}: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center gap-2 py-10 text-center ${className}`}>
      <Icon size={22} className="text-gray-300" />
      <p className="text-xs text-gray-400">{message}</p>
    </div>
  );
}
