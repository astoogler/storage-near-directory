'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface ClaimRow {
  id: string
  owner_name: string
  owner_email: string
  owner_phone: string | null
  message: string | null
  status: string
  created_at: string
  business: { name: string } | null
}

export default function AdminClaimedListingsPage() {
  const [claims, setClaims] = useState<ClaimRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])

  async function load() {
    const supabase = createClient()
    const { data } = await supabase
      .from('claimed_listings')
      .select('*, business:businesses(name)')
      .order('created_at', { ascending: false })
    setClaims((data as ClaimRow[]) || [])
    setLoading(false)
  }

  async function updateStatus(id: string, status: 'approved' | 'rejected') {
    const supabase = createClient()
    await supabase.from('claimed_listings').update({ status }).eq('id', id)
    load()
  }

  if (loading) return <p className="text-muted">Loading...</p>

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Claimed Listings</h1>

      <div className="rounded-[var(--radius-card)] border border-border bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-surface">
              <th className="text-left px-4 py-3 font-medium text-muted">Business</th>
              <th className="text-left px-4 py-3 font-medium text-muted">Owner</th>
              <th className="text-left px-4 py-3 font-medium text-muted">Email</th>
              <th className="text-left px-4 py-3 font-medium text-muted">Status</th>
              <th className="text-left px-4 py-3 font-medium text-muted">Date</th>
              <th className="text-right px-4 py-3 font-medium text-muted">Actions</th>
            </tr>
          </thead>
          <tbody>
            {claims.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-muted">No claim requests.</td></tr>
            ) : claims.map((claim) => (
              <tr key={claim.id} className="border-b border-border last:border-0 hover:bg-surface">
                <td className="px-4 py-3 font-medium">{claim.business?.name || '—'}</td>
                <td className="px-4 py-3">{claim.owner_name}</td>
                <td className="px-4 py-3 text-muted">{claim.owner_email}</td>
                <td className="px-4 py-3">
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                    claim.status === 'approved' ? 'bg-green-100 text-green-800' :
                    claim.status === 'rejected' ? 'bg-red-100 text-red-800' :
                    'bg-amber-100 text-amber-800'
                  }`}>
                    {claim.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted">{new Date(claim.created_at).toLocaleDateString()}</td>
                <td className="px-4 py-3 text-right">
                  {claim.status === 'pending' && (
                    <>
                      <button onClick={() => updateStatus(claim.id, 'approved')} className="text-success hover:text-green-700 text-sm font-medium mr-3">Approve</button>
                      <button onClick={() => updateStatus(claim.id, 'rejected')} className="text-error hover:text-red-700 text-sm font-medium">Reject</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
