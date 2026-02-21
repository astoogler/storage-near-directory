'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import type { Business } from '@/lib/types'

const PAGE_SIZE = 25

export default function AdminBusinessesPage() {
  const [businesses, setBusinesses] = useState<Business[]>([])
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadBusinesses()
  }, [page, search])

  async function loadBusinesses() {
    setLoading(true)
    const supabase = createClient()
    let query = supabase
      .from('businesses')
      .select('*, category:categories(name), city:cities(name, state_abbr)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)

    if (search) {
      query = query.ilike('name', `%${search}%`)
    }

    const { data, count } = await query
    setBusinesses((data as Business[]) || [])
    setTotalCount(count || 0)
    setLoading(false)
  }

  async function toggleField(id: string, field: 'is_featured' | 'is_verified', current: boolean) {
    const supabase = createClient()
    await supabase.from('businesses').update({ [field]: !current }).eq('id', id)
    loadBusinesses()
  }

  async function deleteBusiness(id: string) {
    if (!confirm('Are you sure you want to delete this business?')) return
    const supabase = createClient()
    await supabase.from('businesses').delete().eq('id', id)
    loadBusinesses()
  }

  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Businesses</h1>
        <Link
          href="/admin/businesses/new"
          className="rounded-[var(--radius-button)] bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors"
        >
          Add Business
        </Link>
      </div>

      {/* Search */}
      <div className="mb-6">
        <input
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0) }}
          placeholder="Search businesses..."
          className="w-full max-w-md rounded-[var(--radius-button)] border border-border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
        />
      </div>

      {/* Table */}
      <div className="rounded-[var(--radius-card)] border border-border bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-surface">
                <th className="text-left px-4 py-3 font-medium text-muted">Name</th>
                <th className="text-left px-4 py-3 font-medium text-muted">City</th>
                <th className="text-left px-4 py-3 font-medium text-muted">Category</th>
                <th className="text-left px-4 py-3 font-medium text-muted">Rating</th>
                <th className="text-center px-4 py-3 font-medium text-muted">Featured</th>
                <th className="text-center px-4 py-3 font-medium text-muted">Verified</th>
                <th className="text-right px-4 py-3 font-medium text-muted">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-muted">Loading...</td></tr>
              ) : businesses.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-muted">No businesses found.</td></tr>
              ) : businesses.map((biz) => (
                <tr key={biz.id} className="border-b border-border last:border-0 hover:bg-surface">
                  <td className="px-4 py-3 font-medium">{biz.name}</td>
                  <td className="px-4 py-3 text-muted">
                    {(biz.city as unknown as { name: string; state_abbr: string })?.name},{' '}
                    {(biz.city as unknown as { name: string; state_abbr: string })?.state_abbr}
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {(biz.category as unknown as { name: string })?.name}
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {biz.rating ? `${biz.rating} (${biz.review_count})` : '—'}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => toggleField(biz.id, 'is_featured', biz.is_featured)}
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        biz.is_featured ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {biz.is_featured ? 'Yes' : 'No'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => toggleField(biz.id, 'is_verified', biz.is_verified)}
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        biz.is_verified ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {biz.is_verified ? 'Yes' : 'No'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/admin/businesses/${biz.id}`}
                        className="text-accent hover:text-accent-hover text-sm font-medium"
                      >
                        Edit
                      </Link>
                      <button
                        onClick={() => deleteBusiness(biz.id)}
                        className="text-error hover:text-red-700 text-sm font-medium"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <p className="text-sm text-muted">{totalCount} businesses total</p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(Math.max(0, page - 1))}
                disabled={page === 0}
                className="rounded-[var(--radius-button)] border border-border px-3 py-1.5 text-sm disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-sm text-muted py-1.5">
                {page + 1} / {totalPages}
              </span>
              <button
                onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                disabled={page >= totalPages - 1}
                className="rounded-[var(--radius-button)] border border-border px-3 py-1.5 text-sm disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
