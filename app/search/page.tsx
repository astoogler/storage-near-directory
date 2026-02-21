import Link from 'next/link'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { getSiteConfig } from '@/lib/config'
import { BusinessCard } from '@/components/business/BusinessCard'
import type { Business } from '@/lib/types'

export const revalidate = 0 // Always dynamic for search

interface Props {
  searchParams: Promise<{ q?: string; city?: string; page?: string }>
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams
  const config = await getSiteConfig()
  const title = q
    ? `Search results for "${q}" | ${config.site_name}`
    : `Search | ${config.site_name}`

  return { title, robots: { index: false } }
}

const PAGE_SIZE = 12

export default async function SearchPage({ searchParams }: Props) {
  const { q, city, page: pageParam } = await searchParams
  const page = Math.max(1, parseInt(pageParam || '1', 10))
  const offset = (page - 1) * PAGE_SIZE

  let businesses: Business[] = []
  let totalCount = 0

  if (q || city) {
    const supabase = await createClient()
    let query = supabase
      .from('businesses')
      .select('*, category:categories(*), city:cities(*)', { count: 'exact' })

    if (q) {
      query = query.or(`name.ilike.%${q}%,description.ilike.%${q}%,tagline.ilike.%${q}%`)
    }

    if (city) {
      const { data: cityData } = await supabase
        .from('cities')
        .select('id')
        .eq('slug', city)
        .single()

      if (cityData) {
        query = query.eq('city_id', cityData.id)
      }
    }

    const { data, count } = await query
      .order('is_sponsored', { ascending: false })
      .order('is_featured', { ascending: false })
      .order('rating', { ascending: false, nullsFirst: false })
      .range(offset, offset + PAGE_SIZE - 1)

    businesses = (data as Business[]) || []
    totalCount = count || 0
  }

  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold mb-6">
        {q ? `Search results for "${q}"` : 'Search'}
        {city ? ` in ${city}` : ''}
      </h1>

      {/* Search Form */}
      <form action="/search" method="GET" className="flex flex-col sm:flex-row gap-3 mb-8">
        <input
          type="text"
          name="q"
          defaultValue={q || ''}
          placeholder="Business name or keyword"
          className="flex-1 rounded-[var(--radius-button)] border border-border px-4 py-3 text-sm placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent"
        />
        <input
          type="text"
          name="city"
          defaultValue={city || ''}
          placeholder="City"
          className="sm:w-48 rounded-[var(--radius-button)] border border-border px-4 py-3 text-sm placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent"
        />
        <button
          type="submit"
          className="rounded-[var(--radius-button)] bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover transition-colors"
        >
          Search
        </button>
      </form>

      {/* Results */}
      {businesses.length > 0 ? (
        <>
          <p className="text-sm text-muted mb-6">
            {totalCount} result{totalCount !== 1 ? 's' : ''} found
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {businesses.map((business) => (
              <BusinessCard key={business.id} business={business} />
            ))}
          </div>

          {totalPages > 1 && (
            <nav className="flex items-center justify-center gap-2 mt-10" aria-label="Pagination">
              {page > 1 && (
                <Link
                  href={`/search?q=${encodeURIComponent(q || '')}&city=${encodeURIComponent(city || '')}&page=${page - 1}`}
                  className="rounded-[var(--radius-button)] border border-border px-4 py-2 text-sm font-medium hover:bg-surface transition-colors"
                >
                  Previous
                </Link>
              )}
              <span className="text-sm text-muted">Page {page} of {totalPages}</span>
              {page < totalPages && (
                <Link
                  href={`/search?q=${encodeURIComponent(q || '')}&city=${encodeURIComponent(city || '')}&page=${page + 1}`}
                  className="rounded-[var(--radius-button)] border border-border px-4 py-2 text-sm font-medium hover:bg-surface transition-colors"
                >
                  Next
                </Link>
              )}
            </nav>
          )}
        </>
      ) : (q || city) ? (
        <div className="text-center py-16">
          <p className="text-lg text-muted mb-4">No results found.</p>
          <p className="text-sm text-muted">
            Try a different search term or{' '}
            <Link href="/" className="text-accent hover:text-accent-hover">browse all categories</Link>.
          </p>
        </div>
      ) : (
        <div className="text-center py-16">
          <p className="text-lg text-muted">Enter a search term to find businesses.</p>
        </div>
      )}
    </div>
  )
}
