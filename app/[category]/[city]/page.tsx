import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { getSiteConfig } from '@/lib/config'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { BusinessCard } from '@/components/business/BusinessCard'
import type { Business, Category, City } from '@/lib/types'
import { currentYear } from '@/lib/utils'
import { JsonLd } from '@/components/seo/JsonLd'
import { buildBreadcrumbJsonLd, buildFAQJsonLd, buildItemListJsonLd } from '@/lib/seo'

export const revalidate = 3600

interface Props {
  params: Promise<{ category: string; city: string }>
  searchParams: Promise<{ page?: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category: catSlug, city: citySlug } = await params
  const config = await getSiteConfig()
  const supabase = await createClient()

  const [{ data: category }, { data: city }] = await Promise.all([
    supabase.from('categories').select('*').eq('slug', catSlug).single(),
    supabase.from('cities').select('*').eq('slug', citySlug).single(),
  ])

  if (!category || !city) return {}

  const title = `Best ${category.name} in ${city.name}, ${city.state_abbr} (${currentYear()}) | ${config.site_name}`
  const description = `Find the best ${category.name.toLowerCase()} in ${city.name}, ${city.state_abbr}. Compare ${category.name.toLowerCase()} near you with verified reviews, ratings, and contact info.`

  return {
    title,
    description,
    alternates: { canonical: `/${catSlug}/${citySlug}` },
    openGraph: { title, description },
  }
}

const PAGE_SIZE = 12

export default async function CategoryCityPage({ params, searchParams }: Props) {
  const { category: catSlug, city: citySlug } = await params
  const { page: pageParam } = await searchParams
  const page = Math.max(1, parseInt(pageParam || '1', 10))
  const offset = (page - 1) * PAGE_SIZE

  const supabase = await createClient()

  const [{ data: category }, { data: city }] = await Promise.all([
    supabase.from('categories').select('*').eq('slug', catSlug).single(),
    supabase.from('cities').select('*').eq('slug', citySlug).single(),
  ])

  if (!category || !city) notFound()
  const cat = category as Category
  const c = city as City

  // Get businesses count first (for thin content check)
  const { count: totalCount } = await supabase
    .from('businesses')
    .select('id', { count: 'exact', head: true })
    .eq('category_id', cat.id)
    .eq('city_id', c.id)

  const listingCount = totalCount || 0

  // Get paginated businesses
  const { data: businesses } = await supabase
    .from('businesses')
    .select('*, category:categories(*), city:cities(*)')
    .eq('category_id', cat.id)
    .eq('city_id', c.id)
    .order('is_sponsored', { ascending: false })
    .order('is_featured', { ascending: false })
    .order('rating', { ascending: false, nullsFirst: false })
    .range(offset, offset + PAGE_SIZE - 1)

  const totalPages = Math.ceil(listingCount / PAGE_SIZE)

  // Thin content: noindex if fewer than 3 listings
  const shouldNoindex = listingCount < 3

  // Get aggregate stats for data-driven copy
  const { data: stats } = await supabase
    .from('businesses')
    .select('rating, price_range')
    .eq('category_id', cat.id)
    .eq('city_id', c.id)

  const avgRating =
    stats && stats.length > 0
      ? (stats.reduce((sum, b) => sum + (b.rating || 0), 0) / stats.length).toFixed(1)
      : null
  const priceRanges = stats?.map((b) => b.price_range).filter(Boolean) || []
  const avgPrice = priceRanges.length > 0
    ? Math.round(priceRanges.reduce((a, b) => a + b, 0) / priceRanges.length)
    : null

  // Related cities (same category)
  const { data: relatedCityBusinesses } = await supabase
    .from('businesses')
    .select('city:cities(id, slug, name, state_abbr)')
    .eq('category_id', cat.id)
    .neq('city_id', c.id)
    .limit(50)

  const relatedCities = Array.from(
    new Map(
      (relatedCityBusinesses || [])
        .map((b) => b.city as unknown as City)
        .filter(Boolean)
        .map((city) => [city.id, city])
    ).values()
  ).slice(0, 5)

  // Related categories (same city)
  const { data: relatedCatBusinesses } = await supabase
    .from('businesses')
    .select('category:categories(id, slug, name)')
    .eq('city_id', c.id)
    .neq('category_id', cat.id)
    .limit(50)

  const relatedCategories = Array.from(
    new Map(
      (relatedCatBusinesses || [])
        .map((b) => b.category as unknown as Category)
        .filter(Boolean)
        .map((cat) => [cat.id, cat])
    ).values()
  ).slice(0, 3)

  // Generate FAQ data
  const faqs = generateFAQs(cat, c, listingCount, avgRating, avgPrice)

  // Build JSON-LD
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || ''
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', url: siteUrl },
    { name: cat.name, url: `${siteUrl}/${cat.slug}` },
    { name: `${c.name}, ${c.state_abbr}` },
  ])
  const faqJsonLd = faqs.length > 0 ? buildFAQJsonLd(faqs) : null
  const itemListJsonLd = (businesses || []).length > 0
    ? buildItemListJsonLd(businesses as Business[], cat, c)
    : null

  const jsonLdItems = [breadcrumbJsonLd, faqJsonLd, itemListJsonLd].filter(Boolean) as Record<string, unknown>[]

  return (
    <>
      <JsonLd data={jsonLdItems} />
      {shouldNoindex && (
        <meta name="robots" content="noindex, follow" />
      )}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <Breadcrumbs
          items={[
            { label: cat.name, href: `/${cat.slug}` },
            { label: `${c.name}, ${c.state_abbr}` },
          ]}
        />

        <h1 className="text-3xl md:text-4xl font-bold mb-6">
          Best {cat.name} in {c.name}, {c.state_abbr} ({currentYear()})
        </h1>

        {/* Data-driven intro copy */}
        <div className="prose max-w-none mb-8 text-muted">
          {listingCount > 0 ? (
            <p>
              {c.intro_copy ? `${c.intro_copy} ` : ''}
              {cat.long_description ? `${cat.long_description} ` : ''}
              There {listingCount === 1 ? 'is' : 'are'} {listingCount} {cat.name.toLowerCase()}{' '}
              in {c.name}, {c.state_abbr}
              {avgRating ? ` with an average rating of ${avgRating} stars` : ''}.
              {avgPrice
                ? ` Most ${cat.name.toLowerCase()} in ${c.name} are in the ${'$'.repeat(avgPrice)} price range.`
                : ''}{' '}
              Browse the top-rated {cat.name.toLowerCase()} near {c.name} below to find the best option for you.
            </p>
          ) : (
            <p>
              Looking for {cat.name.toLowerCase()} in {c.name}, {c.state_abbr}?
              We&apos;re building our directory of the best local {cat.name.toLowerCase()} near {c.name}.
              {cat.long_description ? ` ${cat.long_description}` : ''}
            </p>
          )}
        </div>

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

                {totalPages > 1 && (
                  <nav className="flex items-center justify-center gap-2 mt-10" aria-label="Pagination">
                    {page > 1 && (
                      <Link
                        href={`/${cat.slug}/${c.slug}?page=${page - 1}`}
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
                        href={`/${cat.slug}/${c.slug}?page=${page + 1}`}
                        className="rounded-[var(--radius-button)] border border-border px-4 py-2 text-sm font-medium hover:bg-surface transition-colors"
                      >
                        Next
                      </Link>
                    )}
                  </nav>
                )}
              </>
            ) : (
              <div className="text-center py-16 rounded-[var(--radius-card)] border border-border bg-surface">
                <p className="text-lg font-medium mb-2">
                  Be the first {cat.name.toLowerCase()} listed in {c.name}!
                </p>
                <p className="text-muted mb-4">No businesses listed here yet.</p>
                <Link
                  href="/claim-listing"
                  className="inline-flex items-center rounded-[var(--radius-button)] bg-accent px-6 py-3 font-semibold text-white hover:bg-accent-hover transition-colors"
                >
                  Add Your Business
                </Link>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <aside className="lg:col-span-1 space-y-8">
            {relatedCities.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold mb-3">{cat.name} Nearby</h2>
                <ul className="space-y-2">
                  {relatedCities.map((rc) => (
                    <li key={rc.id}>
                      <Link
                        href={`/${cat.slug}/${rc.slug}`}
                        className="text-sm text-accent hover:text-accent-hover transition-colors"
                      >
                        {cat.name} in {rc.name}, {rc.state_abbr}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {relatedCategories.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold mb-3">Also in {c.name}</h2>
                <ul className="space-y-2">
                  {relatedCategories.map((rc) => (
                    <li key={rc.id}>
                      <Link
                        href={`/${rc.slug}/${c.slug}`}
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

        {/* FAQ Section */}
        {faqs.length > 0 && (
          <section className="mt-12 pt-8 border-t border-border">
            <h2 className="text-2xl font-bold mb-6">
              Frequently Asked Questions About {cat.name} in {c.name}
            </h2>
            <div className="space-y-6">
              {faqs.map((faq, i) => (
                <div key={i}>
                  <h3 className="text-lg font-semibold mb-2">{faq.question}</h3>
                  <p className="text-muted">{faq.answer}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Related Cities */}
        {relatedCities.length > 0 && (
          <section className="mt-8 pt-8 border-t border-border">
            <h2 className="text-xl font-semibold mb-4">
              Find {cat.name} in Nearby Cities
            </h2>
            <div className="flex flex-wrap gap-2">
              {relatedCities.map((rc) => (
                <Link
                  key={rc.id}
                  href={`/${cat.slug}/${rc.slug}`}
                  className="rounded-full border border-border px-3 py-1.5 text-sm text-muted hover:text-accent hover:border-accent transition-colors"
                >
                  {rc.name}, {rc.state_abbr}
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  )
}

function generateFAQs(
  cat: Category,
  city: City,
  count: number,
  avgRating: string | null,
  avgPrice: number | null
) {
  const year = currentYear()
  const faqs = []

  faqs.push({
    question: `How many ${cat.name.toLowerCase()} are in ${city.name}, ${city.state_abbr}?`,
    answer: count > 0
      ? `There are currently ${count} ${cat.name.toLowerCase()} listed in ${city.name}, ${city.state_abbr} as of ${year}.`
      : `We are currently building our directory of ${cat.name.toLowerCase()} in ${city.name}. Check back soon for listings.`,
  })

  if (avgRating) {
    faqs.push({
      question: `What is the average rating for ${cat.name.toLowerCase()} in ${city.name}?`,
      answer: `The average rating for ${cat.name.toLowerCase()} in ${city.name}, ${city.state_abbr} is ${avgRating} out of 5 stars based on customer reviews.`,
    })
  }

  if (avgPrice) {
    faqs.push({
      question: `How much do ${cat.name.toLowerCase()} cost in ${city.name}?`,
      answer: `Most ${cat.name.toLowerCase()} in ${city.name}, ${city.state_abbr} fall in the ${'$'.repeat(avgPrice)} price range.`,
    })
  }

  faqs.push({
    question: `How do I choose the best ${cat.name.toLowerCase()} in ${city.name}?`,
    answer: `Compare ratings, read customer reviews, check hours of operation, and look for verified businesses. Our directory makes it easy to compare ${cat.name.toLowerCase()} near ${city.name} side by side.`,
  })

  faqs.push({
    question: `Are these ${cat.name.toLowerCase()} listings verified?`,
    answer: `Yes, listings marked with a verified badge have been confirmed by our team. We regularly update business information including hours, contact details, and ratings.`,
  })

  return faqs
}
