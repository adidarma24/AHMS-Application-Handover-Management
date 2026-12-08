import { useState, useMemo } from 'react'
import { AlertTriangle, Clock, CheckCircle, ChevronRight, Siren } from 'lucide-react'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import DueDateTimer from '../components/ui/DueDateTimer'
import EscalationBadge from '../components/ui/EscalationBadge'
import KpiCard from '../components/ui/KpiCard'
import Select from '../components/ui/Select'
import EmptyState from '../components/ui/EmptyState'
import { getEscalation } from '../lib/escalation'
import {
  ACTION_ITEM_STATUS_LABEL,
  actionItemBadgeVariant,
  priorityBadgeVariant,
} from '../lib/statusColors'
import type { AppState, Role } from '../types'
import type { Page } from '../App'

interface Props {
  appState: AppState
  currentUser: { name: string; role: Role }
  onNavigate: (page: Page, appId?: string) => void
}

export default function ActionItems({ appState, currentUser, onNavigate }: Props) {
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterPriority, setFilterPriority] = useState('all')
  const [filterRequired, setFilterRequired] = useState('all')

  const allItems = useMemo(() => {
    return appState.applications.flatMap(app =>
      app.actionItems.map(ai => ({ ...ai, appName: app.name, appId: app.id, pic: app.pic }))
    )
  }, [appState.applications])

  const filtered = useMemo(() => {
    let list = allItems
    if (filterStatus !== 'all') list = list.filter(ai => ai.status === filterStatus)
    if (filterPriority !== 'all') list = list.filter(ai => ai.priority === filterPriority)
    if (filterRequired === 'required') list = list.filter(ai => ai.required)
    if (currentUser.role === 'Project Manager') list = list.filter(ai => ai.pic === currentUser.name || ai.assignee === currentUser.name)
    return list
  }, [allItems, filterStatus, filterPriority, filterRequired, currentUser])

  const overdueCount = filtered.filter(ai => ai.status === 'overdue').length
  const openCount = filtered.filter(ai => ai.status === 'open').length
  const doneCount = filtered.filter(ai => ai.status === 'completed').length
  const escalatedCount = filtered.filter(ai => getEscalation(ai).escalated).length

  // Sama seperti kpiCards di Dashboard.tsx: icon dalam kotak warna + angka besar + label + sub
  const summaryCards = [
    { label: 'Overdue', value: overdueCount, sub: 'Perlu segera ditangani', icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
    { label: 'Open', value: openCount, sub: 'Masih berjalan', icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Eskalasi', value: escalatedCount, sub: 'Auto-escalated / Manager O&M', icon: Siren, color: 'text-red-700', bg: 'bg-red-50' },
    { label: 'Completed', value: doneCount, sub: 'Sudah selesai', icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  ]

  return (
    <div className="space-y-6">
      {/* Header — sama persis dengan Dashboard.tsx */}
      <div>
        <h1 className="text-xl font-bold text-gray-900">Action Items</h1>
        <p className="text-sm text-gray-500 mt-0.5">Semua action item dari seluruh aplikasi</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {summaryCards.map(s => (
          <KpiCard key={s.label} {...s} />
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <Select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="all">Semua Status</option>
          <option value="overdue">Overdue</option>
          <option value="open">Open</option>
          <option value="completed">Completed</option>
        </Select>
        <Select value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
          <option value="all">Semua Prioritas</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </Select>
        <Select value={filterRequired} onChange={e => setFilterRequired(e.target.value)}>
          <option value="all">Semua Item</option>
          <option value="required">Wajib Saja</option>
        </Select>
      </div>

      {/* List — struktur tabel sama dengan tabel "Aplikasi Perlu Perhatian" di Dashboard */}
      <Card padding={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="text-left text-xs font-medium text-gray-500 px-5 py-2.5">Action Item</th>
                <th className="text-left text-xs font-medium text-gray-500 px-3 py-2.5">Aplikasi</th>
                <th className="text-left text-xs font-medium text-gray-500 px-3 py-2.5">Assignee</th>
                <th className="text-left text-xs font-medium text-gray-500 px-3 py-2.5">Due Date</th>
                <th className="text-left text-xs font-medium text-gray-500 px-3 py-2.5">Prioritas</th>
                <th className="text-left text-xs font-medium text-gray-500 px-3 py-2.5">Status</th>
                <th className="px-5 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((ai, i) => (
                <tr
                  key={i}
                  className={`border-b border-gray-50 hover:bg-gray-50 ${ai.status === 'overdue' ? 'bg-red-50/40' : ''}`}
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-sm text-gray-900 ${ai.status === 'completed' ? 'line-through text-gray-400' : ''}`}>
                        {ai.title}
                      </span>
                      {ai.required && <Badge variant="rejected">WAJIB</Badge>}
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <button
                      onClick={() => onNavigate('app-detail', ai.appId)}
                      className="text-xs text-indigo-600 hover:underline text-left"
                    >
                      {ai.appName.length > 30 ? ai.appName.slice(0, 30) + '...' : ai.appName}
                    </button>
                  </td>
                  <td className="px-3 py-3 text-xs text-gray-600">{ai.assignee}</td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <DueDateTimer dueDate={ai.dueDate} status={ai.status} />
                  </td>
                  <td className="px-3 py-3">
                    <Badge variant={priorityBadgeVariant(ai.priority)}>{ai.priority.toUpperCase()}</Badge>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge variant={actionItemBadgeVariant(ai.status)}>{ACTION_ITEM_STATUS_LABEL[ai.status]}</Badge>
                      <EscalationBadge item={ai} />
                    </div>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      onClick={() => onNavigate('app-detail', ai.appId)}
                      className="inline-flex items-center gap-1 text-xs text-gray-600 border border-gray-200 rounded-md px-2.5 py-1 hover:bg-gray-50"
                    >
                      Detail <ChevronRight size={12} />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7}>
                    <EmptyState message="Tidak ada action item yang sesuai filter" />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}