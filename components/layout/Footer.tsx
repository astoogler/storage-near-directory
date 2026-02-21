import Link from 'next/link'
import type { SiteConfig } from '@/lib/types'
import type { Category, City } from '@/lib/types'

interface FooterProps {
  config: SiteConfig
  categories?: Category[]
  cities?: City[]
}

export function Footer({ config, categories = [], cities = [] }: FooterProps) {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-navy-dark text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div>
            <h3 className="text-lg font-bold mb-3">{config.site_name}</h3>
            <p className="text-sm text-slate-400">
              {config.tagline}
            </p>
          </div>

          {/* Categories */}
          {categories.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-3">
                Categories
              </h4>
              <ul className="space-y-2">
                {categories.slice(0, 8).map((category) => (
                  <li key={category.id}>
                    <Link
                      href={`/${category.slug}`}
                      className="text-sm text-slate-300 hover:text-white transition-colors"
                    >
                      {category.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Top Cities */}
          {cities.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-3">
                Top Cities
              </h4>
              <ul className="space-y-2">
                {cities.slice(0, 8).map((city) => (
                  <li key={city.id}>
                    <Link
                      href={`/city/${city.slug}`}
                      className="text-sm text-slate-300 hover:text-white transition-colors"
                    >
                      {city.name}, {city.state_abbr}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Links */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Company
            </h4>
            <ul className="space-y-2">
              <li>
                <Link href="/page/about" className="text-sm text-slate-300 hover:text-white transition-colors">
                  About
                </Link>
              </li>
              <li>
                <Link href="/page/contact" className="text-sm text-slate-300 hover:text-white transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/page/advertise" className="text-sm text-slate-300 hover:text-white transition-colors">
                  Advertise
                </Link>
              </li>
              <li>
                <Link href="/claim-listing" className="text-sm text-slate-300 hover:text-white transition-colors">
                  Claim Your Listing
                </Link>
              </li>
              <li>
                <Link href="/page/privacy" className="text-sm text-slate-300 hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-700">
          <p className="text-sm text-slate-400 text-center">
            {config.footer_text || `© ${currentYear} ${config.site_name}. All rights reserved.`}
          </p>
        </div>
      </div>
    </footer>
  )
}
