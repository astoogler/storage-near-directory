'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface WebhookRow {
  id: string
  webhook_url: string
  status: string
  error_message: string | null
  payload: Record<string, unknown>
  attempted_at: string
  lead: { name: string; email: string } | null
}

export default function AdminWebhookLogPage() {
  const [logs, setLogs] = useState<WebhookRow[]>([])
  const [loading, setLoading] = useState(true)
  const [retrying, setRetrying] = useState<string | null>(null)

  useEffect(() => { load() }, [])

  async function load() {
    const supabase = createClient()
    const { data } = await supabase
      .from('webhook_log')
      .select('*, lead:leads(name, email)')
      .order('attempted_at', { ascending: false })
      .limit(100)
    setLogs((data as WebhookRow[]) || [])
    setLoading(false)
  }

  async function retry(log: WebhookRow) {
    setRetrying(log.id)
    try {
      const res = await fetch(log.webhook_url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(log.payload),
        signal: AbortSignal.timeout(5000),
      })

      const supabase = createClient()
      await supabase.from('webhook_log').insert({
        lead_id: (log as unknown as { lead_id: string }).lead_id,
        webhook_url: log.webhook_url,
        status: res.ok ? 'success' : 'failed',
        error_message: res.ok ? null : `HTTP ${res.status}`,
        payload: log.payload,
      })

      load()
    } catch (err) {
      alert(`Retry failed: ${err instanceof Error ? err.message : 'Unknown error'}`)
    }
    setRetrying(null)
  }

  if (loading) return <p className="text-muted">Loading...</p>

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Webhook Log</h1>

      <div className="rounded-[var(--radius-card)] border border-border bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-surface">
                <th className="text-left px-4 py-3 font-medium text-muted">Status</th>
                <th className="text-left px-4 py-3 font-medium text-muted">Lead</th>
                <th className="text-left px-4 py-3 font-medium text-muted">URL</th>
                <th className="text-left px-4 py-3 font-medium text-muted">Error</th>
                <th className="text-left px-4 py-3 font-medium text-muted">Date</th>
                <th className="text-right px-4 py-3 font-medium text-muted">Actions</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-muted">No webhook attempts yet.</td></tr>
              ) : logs.map((log) => (
                <tr key={log.id} className="border-b border-border last:border-0 hover:bg-surface">
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                      log.status === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {log.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">{log.lead?.name || '—'} ({log.lead?.email || '—'})</td>
                  <td className="px-4 py-3 text-muted max-w-48 truncate">{log.webhook_url}</td>
                  <td className="px-4 py-3 text-muted max-w-48 truncate">{log.error_message || '—'}</td>
                  <td className="px-4 py-3 text-muted whitespace-nowrap">{new Date(log.attempted_at).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right">
                    {log.status === 'failed' && (
                      <button
                        onClick={() => retry(log)}
                        disabled={retrying === log.id}
                        className="text-accent hover:text-accent-hover text-sm font-medium disabled:opacity-50"
                      >
                        {retrying === log.id ? 'Retrying...' : 'Retry'}
                      </button>
                    )}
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
