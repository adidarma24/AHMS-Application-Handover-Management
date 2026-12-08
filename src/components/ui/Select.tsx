import type { SelectHTMLAttributes } from "react";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {}

/**
 * Wrapper tipis di atas <select> native — hanya untuk menyeragamkan style
 * filter dropdown yang sebelumnya diketik ulang persis sama (className
 * sepanjang satu baris penuh) di MyApplications.tsx, ActionItems.tsx, dan
 * Reports.tsx. Tidak dipakai untuk <select> di dalam form (HandoverForm,
 * MasterData) karena di sana stylingnya terikat ke state validasi error
 * masing-masing form (inputCls(errors.x)) — beda kebutuhan.
 */
export default function Select({ className = "", ...props }: SelectProps) {
  return (
    <select
      className={`px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 ${className}`}
      {...props}
    />
  );
}
