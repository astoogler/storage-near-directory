import Link from 'next/link'
import type { SiteConfig } from '@/lib/types'

export function Header({ config }: { config: SiteConfig }) {
  return (
    <header className="border-b border-border bg-white sticky top-0 z-50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link href="/" className="text-xl font-bold text-navy-dark">
            {config.site_name}
          </Link>
          <nav className="hidden md:flex items-center gap-6">
            <Link href="/" className="text-sm font-medium text-muted hover:text-navy-dark transition-colors">
              Home
            </Link>
            <Link href="/page/about" className="text-sm font-medium text-muted hover:text-navy-dark transition-colors">
              About
            </Link>
            <Link href="/page/contact" className="text-sm font-medium text-muted hover:text-navy-dark transition-colors">
              Contact
            </Link>
            <Link
              href="/page/advertise"
              className="inline-flex items-center rounded-[var(--radius-button)] bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors"
            >
              Advertise
            </Link>
          </nav>
        </div>
      </div>
    </header>
  )
}
