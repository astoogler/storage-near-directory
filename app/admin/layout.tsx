import Link from 'next/link'
import { redirect } from 'next/navigation'
import { isAdminAuthenticated } from '@/lib/admin-auth'

const navItems = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/businesses', label: 'Businesses' },
  { href: '/admin/categories', label: 'Categories' },
  { href: '/admin/cities', label: 'Cities' },
  { href: '/admin/leads', label: 'Leads' },
  { href: '/admin/import', label: 'Import' },
  { href: '/admin/faqs', label: 'Homepage FAQs' },
  { href: '/admin/config', label: 'Site Config' },
  { href: '/admin/claimed-listings', label: 'Claims' },
  { href: '/admin/webhook-log', label: 'Webhooks' },
]

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const isAuth = await isAdminAuthenticated()

  // Allow the login page to render without auth
  // The middleware approach is avoided to keep things simple
  if (!isAuth) {
    // Check if we're on the login page by looking at the URL
    // Since this is a layout, we redirect non-auth users to login
    redirect('/admin-login')
  }

  return (
    <div className="min-h-screen bg-surface">
      {/* Admin Header */}
      <header className="bg-navy-dark text-white border-b border-slate-700">
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex h-14 items-center justify-between">
            <div className="flex items-center gap-6">
              <Link href="/admin" className="text-lg font-bold">
                Admin
              </Link>
              <Link href="/" className="text-sm text-slate-400 hover:text-white transition-colors">
                View Site
              </Link>
            </div>
            <a
              href="/api/admin/auth?logout=true"
              className="text-sm text-slate-400 hover:text-white transition-colors"
            >
              Logout
            </a>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <nav className="hidden md:block w-56 shrink-0 border-r border-border bg-white min-h-[calc(100vh-56px)]">
          <ul className="p-4 space-y-1">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="block rounded-[var(--radius-button)] px-3 py-2 text-sm font-medium text-muted hover:bg-surface hover:text-navy-dark transition-colors"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Main Content */}
        <main className="flex-1 p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
