import Link from 'next/link'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

export default async function AdminDashboard() {
  const supabase = createAdminClient()

  const [
    { count: businessCount },
    { count: cityCount },
    { count: categoryCount },
    { count: leadCount },
    { count: featuredCount },
    { count: verifiedCount },
    { count: pendingClaimCount },
  ] = await Promise.all([
    supabase.from('businesses').select('id', { count: 'exact', head: true }),
    supabase.from('cities').select('id', { count: 'exact', head: true }),
    supabase.from('categories').select('id', { count: 'exact', head: true }),
    supabase.from('leads').select('id', { count: 'exact', head: true }),
    supabase.from('businesses').select('id', { count: 'exact', head: true }).eq('is_featured', true),
    supabase.from('businesses').select('id', { count: 'exact', head: true }).eq('is_verified', true),
    supabase.from('claimed_listings').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
  ])

  // Recent leads
  const { data: recentLeads } = await supabase
    .from('leads')
    .select('*, business:businesses(name)')
    .order('created_at', { ascending: false })
    .limit(10)

  const stats = [
    { label: 'Total Businesses', value: businessCount || 0, href: '/admin/businesses' },
    { label: 'Categories', value: categoryCount || 0, href: '/admin/categories' },
    { label: 'Cities', value: cityCount || 0, href: '/admin/cities' },
    { label: 'Total Leads', value: leadCount || 0, href: '/admin/leads' },
    { label: 'Featured', value: featuredCount || 0, href: '/admin/businesses' },
    { label: 'Verified', value: verifiedCount || 0, href: '/admin/businesses' },
    { label: 'Pending Claims', value: pendingClaimCount || 0, href: '/admin/claimed-listings' },
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="flex gap-3">
          <Link
            href="/admin/businesses?action=new"
            className="rounded-[var(--radius-button)] bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors"
          >
            Add Business
          </Link>
          <Link
            href="/admin/import"
            className="rounded-[var(--radius-button)] border border-border px-4 py-2 text-sm font-medium hover:bg-surface transition-colors"
          >
            Import CSV
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="rounded-[var(--radius-card)] border border-border bg-white p-4 hover:shadow-[var(--shadow-card-hover)] transition-shadow"
          >
            <p className="text-sm text-muted">{stat.label}</p>
            <p className="text-2xl font-bold mt-1">{stat.value}</p>
          </Link>
        ))}
      </div>

      {/* Recent Leads */}
      <div className="rounded-[var(--radius-card)] border border-border bg-white">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="text-lg font-semibold">Recent Leads</h2>
        </div>
        {recentLeads && recentLeads.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-surface">
                  <th className="text-left px-5 py-3 font-medium text-muted">Business</th>
                  <th className="text-left px-5 py-3 font-medium text-muted">Name</th>
                  <th className="text-left px-5 py-3 font-medium text-muted">Email</th>
                  <th className="text-left px-5 py-3 font-medium text-muted">Phone</th>
                  <th className="text-left px-5 py-3 font-medium text-muted">Date</th>
                </tr>
              </thead>
              <tbody>
                {recentLeads.map((lead) => (
                  <tr key={lead.id} className="border-b border-border last:border-0 hover:bg-surface">
                    <td className="px-5 py-3">
                      {(lead.business as unknown as { name: string })?.name || '—'}
                    </td>
                    <td className="px-5 py-3 font-medium">{lead.name}</td>
                    <td className="px-5 py-3 text-muted">{lead.email}</td>
                    <td className="px-5 py-3 text-muted">{lead.phone || '—'}</td>
                    <td className="px-5 py-3 text-muted">
                      {new Date(lead.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="px-5 py-8 text-center text-muted">No leads yet.</p>
        )}
      </div>
    </div>
  )
}
