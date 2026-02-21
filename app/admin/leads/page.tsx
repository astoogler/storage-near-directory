'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface LeadRow {
  id: string
  name: string
  email: string
  phone: string | null
  message: string | null
  created_at: string
  is_read: boolean
  business: { name: string } | null
}

export default function AdminLeadsPage() {
  const [leads, setLeads] = useState<LeadRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])

  async function load() {
    const supabase = createClient()
    const { data } = await supabase
      .from('leads')
      .select('*, business:businesses(name)')
      .order('created_at', { ascending: false })
      .limit(100)
    setLeads((data as LeadRow[]) || [])
    setLoading(false)
  }

  async function markRead(id: string) {
    const supabase = createClient()
    await supabase.from('leads').update({ is_read: true }).eq('id', id)
    load()
  }

  async function deleteLead(id: string) {
    if (!confirm('Delete this lead?')) return
    const supabase = createClient()
    await supabase.from('leads').delete().eq('id', id)
    load()
  }

  async function exportCSV() {
    const headers = ['Business', 'Name', 'Email', 'Phone', 'Message', 'Date', 'Read']
    const rows = leads.map((l) => [
      l.business?.name || '', l.name, l.email, l.phone || '', l.message || '',
      new Date(l.created_at).toLocaleString(), l.is_read ? 'Yes' : 'No',
    ])
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${c}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `leads-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  if (loading) return <p className="text-muted">Loading...</p>

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Leads</h1>
        <button onClick={exportCSV} className="rounded-[var(--radius-button)] border border-border px-4 py-2 text-sm font-medium hover:bg-surface transition-colors">
          Export CSV
        </button>
      </div>

      <div className="rounded-[var(--radius-card)] border border-border bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-surface">
                <th className="text-left px-4 py-3 font-medium text-muted">Status</th>
                <th className="text-left px-4 py-3 font-medium text-muted">Business</th>
                <th className="text-left px-4 py-3 font-medium text-muted">Name</th>
                <th className="text-left px-4 py-3 font-medium text-muted">Email</th>
                <th className="text-left px-4 py-3 font-medium text-muted">Phone</th>
                <th className="text-left px-4 py-3 font-medium text-muted">Message</th>
                <th className="text-left px-4 py-3 font-medium text-muted">Date</th>
                <th className="text-right px-4 py-3 font-medium text-muted">Actions</th>
              </tr>
            </thead>
            <tbody>
              {leads.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-muted">No leads yet.</td></tr>
              ) : leads.map((lead) => (
                <tr key={lead.id} className={`border-b border-border last:border-0 hover:bg-surface ${!lead.is_read ? 'bg-blue-50' : ''}`}>
                  <td className="px-4 py-3">
                    {!lead.is_read && <span className="inline-block w-2 h-2 rounded-full bg-accent" />}
                  </td>
                  <td className="px-4 py-3">{lead.business?.name || '—'}</td>
                  <td className="px-4 py-3 font-medium">{lead.name}</td>
                  <td className="px-4 py-3 text-muted">{lead.email}</td>
                  <td className="px-4 py-3 text-muted">{lead.phone || '—'}</td>
                  <td className="px-4 py-3 text-muted max-w-48 truncate">{lead.message || '—'}</td>
                  <td className="px-4 py-3 text-muted whitespace-nowrap">{new Date(lead.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {!lead.is_read && (
                      <button onClick={() => markRead(lead.id)} className="text-accent hover:text-accent-hover text-sm font-medium mr-3">Mark Read</button>
                    )}
                    <button onClick={() => deleteLead(lead.id)} className="text-error hover:text-red-700 text-sm font-medium">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
