import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { getSiteConfig } from '@/lib/config'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { BusinessCard } from '@/components/business/BusinessCard'
import type { Business, Category, City } from '@/lib/types'
import { currentYear } from '@/lib/utils'

export const revalidate = 3600

interface Props {
  params: Promise<{ category: string }>
  searchParams: Promise<{ page?: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category: slug } = await params
  const config = await getSiteConfig()
  const supabase = await createClient()
  const { data: category } = await supabase
    .from('categories')
    .select('*')
    .eq('slug', slug)
    .single()

  if (!category) return {}

  const title = category.meta_title || `Best ${category.name} Near You (${currentYear()}) | ${config.site_name}`
  const description = category.meta_description || `Find the best ${category.name.toLowerCase()} near you. Browse verified listings, read reviews, and compare options.`

  return {
    title,
    description,
    alternates: { canonical: `/${slug}` },
    openGraph: { title, description },
  }
}

const PAGE_SIZE = 12

export default async function CategoryPage({ params, searchParams }: Props) {
  const { category: slug } = await params
  const { page: pageParam } = await searchParams
  const page = Math.max(1, parseInt(pageParam || '1', 10))
  const offset = (page - 1) * PAGE_SIZE

  const supabase = await createClient()

  const { data: category } = await supabase
    .from('categories')
    .select('*')
    .eq('slug', slug)
    .single()

  if (!category) notFound()
  const cat = category as Category

  // Get businesses for this category with pagination
  const { data: businesses, count } = await supabase
    .from('businesses')
    .select('*, category:categories(*), city:cities(*)', { count: 'exact' })
    .eq('category_id', cat.id)
    .order('is_sponsored', { ascending: false })
    .order('is_featured', { ascending: false })
    .order('rating', { ascending: false, nullsFirst: false })
    .range(offset, offset + PAGE_SIZE - 1)

  const totalPages = Math.ceil((count || 0) / PAGE_SIZE)

  // Get cities that have businesses in this category
  const { data: citiesWithBusinesses } = await supabase
    .from('businesses')
    .select('city:cities(id, slug, name, state_abbr)')
    .eq('category_id', cat.id)

  const uniqueCities = Array.from(
    new Map(
      (citiesWithBusinesses || [])
        .map((b) => b.city as unknown as City)
        .filter(Boolean)
        .map((c) => [c.id, c])
    ).values()
  )

  // Get related categories
  const { data: relatedCategories } = await supabase
    .from('categories')
    .select('*')
    .neq('id', cat.id)
    .order('display_order')
    .limit(5)

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs items={[{ label: cat.name }]} />

      <h1 className="text-3xl md:text-4xl font-bold mb-4">
        Best {cat.name} Near You
      </h1>

      {cat.long_description && (
        <div className="prose max-w-none mb-8 text-muted">
          <p>{cat.long_description}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-3">
          {(businesses || []).length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {(businesses as Business[]).map((business) => (
                  <BusinessCard key={business.id} business={business} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <nav className="flex items-center justify-center gap-2 mt-10" aria-label="Pagination">
                  {page > 1 && (
                    <Link
                      href={`/${cat.slug}?page=${page - 1}`}
                      className="rounded-[var(--radius-button)] border border-border px-4 py-2 text-sm font-medium hover:bg-surface transition-colors"
                    >
                      Previous
                    </Link>
                  )}
                  <span className="text-sm text-muted">
                    Page {page} of {totalPages}
                  </span>
                  {page < totalPages && (
                    <Link
                      href={`/${cat.slug}?page=${page + 1}`}
                      className="rounded-[var(--radius-button)] border border-border px-4 py-2 text-sm font-medium hover:bg-surface transition-colors"
                    >
                      Next
                    </Link>
                  )}
                </nav>
              )}
            </>
          ) : (
            <div className="text-center py-16">
              <p className="text-muted mb-4">No businesses listed in this category yet.</p>
              <Link href="/claim-listing" className="text-accent hover:text-accent-hover font-medium">
                Add your business
              </Link>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <aside className="lg:col-span-1 space-y-8">
          {uniqueCities.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold mb-3">Top Cities</h2>
              <ul className="space-y-2">
                {uniqueCities.slice(0, 10).map((city) => (
                  <li key={city.id}>
                    <Link
                      href={`/${cat.slug}/${city.slug}`}
                      className="text-sm text-accent hover:text-accent-hover transition-colors"
                    >
                      {cat.name} in {city.name}, {city.state_abbr}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(relatedCategories || []).length > 0 && (
            <div>
              <h2 className="text-lg font-semibold mb-3">Related Categories</h2>
              <ul className="space-y-2">
                {(relatedCategories as Category[]).map((rc) => (
                  <li key={rc.id}>
                    <Link
                      href={`/${rc.slug}`}
                      className="text-sm text-accent hover:text-accent-hover transition-colors"
                    >
                      {rc.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {/* Bottom SEO Copy */}
      {uniqueCities.length > 0 && (
        <section className="mt-12 pt-8 border-t border-border">
          <h2 className="text-xl font-semibold mb-4">
            Find {cat.name} by City
          </h2>
          <div className="flex flex-wrap gap-2">
            {uniqueCities.map((city) => (
              <Link
                key={city.id}
                href={`/${cat.slug}/${city.slug}`}
                className="rounded-full border border-border px-3 py-1.5 text-sm text-muted hover:text-accent hover:border-accent transition-colors"
              >
                {city.name}, {city.state_abbr}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
