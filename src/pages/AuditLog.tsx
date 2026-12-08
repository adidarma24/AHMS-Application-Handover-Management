import { useMemo, useState } from 'react'
import { ScrollText, ShieldAlert, KeyRound, FilePen, Download } from 'lucide-react'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import KpiCard from '../components/ui/KpiCard'
import Select from '../components/ui/Select'
import EmptyState from '../components/ui/EmptyState'
import { useAuditLog, logAudit, type AuditCategory, type AuditResult } from '../lib/audit'
import type { Role } from '../types'

interface Props {
  currentUser: { name: string; role: Role }
}

const CATEGORY_LABEL: Record<AuditCategory, string> = {
  auth: 'Autentikasi',
  access: 'Akses',
  data: 'Data Aplikasi',
  master: 'Master Data',
  export: 'Export / Cetak',
}

const RESULT_LABEL: Record<AuditResult, string> = {
  success: 'Berhasil',
  failure: 'Gagal',
  denied: 'Ditolak',
}

const RESULT_VARIANT: Record<AuditResult, 'done' | 'waiting' | 'overdue'> = {
  success: 'done',
  failure: 'waiting',
  denied: 'overdue',
}

const PAGE_SIZE = 100

function fmt(iso: string) {
  return new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'medium' })
}

export default function AuditLog({ currentUser }: Props) {
  const log = useAuditLog()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [result, setResult] = useState('all')
  const [role, setRole] = useState('all')
  const [limit, setLimit] = useState(PAGE_SIZE)

  const roles = useMemo(() => Array.from(new Set(log.map(e => e.role))).sort(), [log])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return log.filter(e =>
      (category === 'all' || e.category === category) &&
      (result === 'all' || e.result === result) &&
      (role === 'all' || e.role === role) &&
      (!q || e.user.toLowerCase().includes(q) || e.action.toLowerCase().includes(q)),
    )
  }, [log, search, category, result, role])

  const failedLogins = log.filter(e => e.category === 'auth' && e.result !== 'success').length
  const denied = log.filter(e => e.result === 'denied').length
  const changes = log.filter(e => e.category === 'data' || e.category === 'master').length

  function exportCsv() {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`
    const rows = [
      ['Waktu', 'Pengguna', 'Role', 'Kategori', 'Hasil', 'Aktivitas'],
      ...filtered.map(e => [e.timestamp, e.user, e.role, CATEGORY_LABEL[e.category], RESULT_LABEL[e.result], e.action]),
    ]
    const csv = '\uFEFF' + rows.map(r => r.map(esc).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    logAudit({
      user: currentUser.name,
      role: currentUser.role,
      category: 'export',
      result: 'success',
      action: `Export Audit Log ke CSV (${filtered.length} entri)`,
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Audit Log</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Catatan aktivitas pengguna: siapa melakukan apa, kapan, dan hasilnya
          </p>
        </div>
        <Button variant="outline" onClick={exportCsv} disabled={filtered.length === 0} className="w-full sm:w-auto justify-center">
          <Download size={14} /> Export CSV
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KpiCard label="Total Aktivitas" value={log.length} sub="Tercatat di perangkat ini" icon={ScrollText} color="text-indigo-600" bg="bg-indigo-50" />
        <KpiCard label="Login Bermasalah" value={failedLogins} sub="Gagal / sesi berakhir" icon={KeyRound} color="text-amber-600" bg="bg-amber-50" />
        <KpiCard label="Akses Ditolak" value={denied} sub="Percobaan di luar hak akses" icon={ShieldAlert} color="text-red-600" bg="bg-red-50" />
        <KpiCard label="Perubahan Data" value={changes} sub="Aplikasi & master data" icon={FilePen} color="text-emerald-600" bg="bg-emerald-50" />
      </div>

      <Card className="flex gap-3 flex-wrap items-center">
        <input
          value={search}
          onChange={e => { setSearch(e.target.value); setLimit(PAGE_SIZE) }}
          placeholder="Cari pengguna atau aktivitas..."
          className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-gray-200 bg-gray-50 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 focus:bg-white"
        />
        <Select value={category} onChange={e => { setCategory(e.target.value); setLimit(PAGE_SIZE) }}>
          <option value="all">Semua Kategori</option>
          {(Object.keys(CATEGORY_LABEL) as AuditCategory[]).map(c => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
        </Select>
        <Select value={result} onChange={e => { setResult(e.target.value); setLimit(PAGE_SIZE) }}>
          <option value="all">Semua Hasil</option>
          {(Object.keys(RESULT_LABEL) as AuditResult[]).map(r => <option key={r} value={r}>{RESULT_LABEL[r]}</option>)}
        </Select>
        <Select value={role} onChange={e => { setRole(e.target.value); setLimit(PAGE_SIZE) }}>
          <option value="all">Semua Role</option>
          {roles.map(r => <option key={r}>{r}</option>)}
        </Select>
      </Card>

      <Card padding={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                {['Waktu', 'Pengguna', 'Kategori', 'Aktivitas', 'Hasil'].map(h => (
                  <th key={h} className="text-xs font-medium text-gray-500 px-5 py-3 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, limit).map(e => (
                <tr key={e.id} className={`border-b border-gray-50 ${e.result === 'denied' ? 'bg-red-50/40' : ''}`}>
                  <td className="px-5 py-3 text-xs text-gray-500 whitespace-nowrap">{fmt(e.timestamp)}</td>
                  <td className="px-5 py-3">
                    <div className="text-sm text-gray-900">{e.user}</div>
                    <div className="text-xs text-gray-400">{e.role}</div>
                  </td>
                  <td className="px-5 py-3 text-xs text-gray-600 whitespace-nowrap">{CATEGORY_LABEL[e.category]}</td>
                  <td className="px-5 py-3 text-xs text-gray-700 min-w-[260px]">{e.action}</td>
                  <td className="px-5 py-3"><Badge variant={RESULT_VARIANT[e.result]}>{RESULT_LABEL[e.result]}</Badge></td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5}><EmptyState message="Belum ada aktivitas yang sesuai filter" /></td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {filtered.length > limit && (
          <div className="p-3 text-center border-t border-gray-100">
            <Button variant="ghost" size="sm" onClick={() => setLimit(l => l + PAGE_SIZE)}>
              Tampilkan {PAGE_SIZE} lagi ({filtered.length - limit} tersisa)
            </Button>
          </div>
        )}
      </Card>

      <p className="text-xs text-gray-400">
        Log bersifat hanya-tambah (tidak dapat diedit/dihapus dari aplikasi) dan menyimpan maksimal 2.000 aktivitas terbaru di browser ini.
      </p>
    </div>
  )
}
