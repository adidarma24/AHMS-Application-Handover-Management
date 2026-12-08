import type { LucideIcon } from "lucide-react";
import Card from "./Card";

interface KpiCardProps {
  label: string;
  value: number | string;
  sub: string;
  icon: LucideIcon;
  /** Kelas warna teks Tailwind, mis. 'text-indigo-600' */
  color: string;
  /** Kelas warna latar kotak ikon, mis. 'bg-indigo-50' */
  bg: string;
  /** 0–100, opsional: tampilkan progress bar tipis di bawah sub-label */
  progress?: number;
  className?: string;
}

/**
 * Kartu KPI (ikon kotak warna + angka besar + label + sub). Sebelumnya blok
 * JSX ini di-copy-paste persis di Dashboard.tsx, ActionItems.tsx,
 * Documents.tsx, dan Reports.tsx (salah satunya bahkan berkomentar eksplisit
 * "Sama seperti kpiCards di Dashboard.tsx"). Sekarang tinggal reuse.
 */
export default function KpiCard({
  label,
  value,
  sub,
  icon: Icon,
  color,
  bg,
  progress,
  className = "",
}: KpiCardProps) {
  return (
    <Card className={`flex items-start gap-3 ${className}`}>
      <div
        className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center flex-shrink-0`}
      >
        <Icon size={17} className={color} />
      </div>
      <div className="min-w-0 flex-1">
        <div className={`text-2xl font-bold font-mono ${color}`}>{value}</div>
        <div className="text-xs font-medium text-gray-700 mt-0.5">{label}</div>
        <div className="text-xs text-gray-400">{sub}</div>
        {progress !== undefined && (
          <div className="mt-1.5 h-1 rounded-full bg-emerald-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        )}
      </div>
    </Card>
  );
}
