import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import type { Category, City } from '@/lib/types'

export default async function NotFound() {
  let categories: Category[] = []
  let cities: City[] = []

  try {
    const supabase = await createClient()
    const [catResult, cityResult] = await Promise.all([
      supabase.from('categories').select('*').order('display_order').limit(8),
      supabase.from('cities').select('*').order('population', { ascending: false }).limit(8),
    ])
    categories = (catResult.data as Category[]) || []
    cities = (cityResult.data as City[]) || []
  } catch {
    // DB not connected
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-24">
      <div className="text-center mb-16">
        <p className="text-6xl font-bold text-accent mb-4">404</p>
        <h1 className="text-3xl font-bold mb-4">Page Not Found</h1>
        <p className="text-muted mb-8 max-w-md mx-auto">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
          Try browsing our categories or cities below.
        </p>
        <Link
          href="/"
          className="inline-flex items-center rounded-[var(--radius-button)] bg-accent px-6 py-3 font-semibold text-white hover:bg-accent-hover transition-colors"
        >
          Go Home
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 max-w-4xl mx-auto">
        {categories.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold mb-4">Browse by Category</h2>
            <ul className="space-y-2">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/${cat.slug}`}
                    className="text-accent hover:text-accent-hover transition-colors text-sm"
                  >
                    {cat.icon && <span className="mr-2">{cat.icon}</span>}
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {cities.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold mb-4">Top Cities</h2>
            <ul className="space-y-2">
              {cities.map((city) => (
                <li key={city.id}>
                  <Link
                    href={`/city/${city.slug}`}
                    className="text-accent hover:text-accent-hover transition-colors text-sm"
                  >
                    {city.name}, {city.state_abbr}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
