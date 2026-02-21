import Link from 'next/link'
import { getSiteConfig } from '@/lib/config'
import { createClient } from '@/lib/supabase/server'
import { buildFAQJsonLd } from '@/lib/seo'
import { NearYouSection } from '@/components/business/NearYouSection'
import { FAQAccordion } from '@/components/business/FAQAccordion'
import type { Business, Category, City, HomepageFAQ } from '@/lib/types'

export const revalidate = 3600 // Revalidate every hour

export default async function HomePage() {
  const config = await getSiteConfig()

  let categories: Category[] = []
  let cities: City[] = []
  let featuredBusinesses: Business[] = []
  let homepageFaqs: HomepageFAQ[] = []

  try {
    const supabase = await createClient()
    const [catResult, cityResult, featResult, faqResult] = await Promise.all([
      supabase.from('categories').select('*').order('display_order'),
      supabase.from('cities').select('*').order('population', { ascending: false }).limit(12),
      supabase
        .from('businesses')
        .select('*, category:categories(*), city:cities(*)')
        .eq('is_featured', true)
        .order('rating', { ascending: false })
        .limit(6),
      supabase.from('homepage_faqs').select('*').order('display_order'),
    ])
    categories = (catResult.data as Category[]) || []
    cities = (cityResult.data as City[]) || []
    featuredBusinesses = (featResult.data as Business[]) || []
    homepageFaqs = (faqResult.data as HomepageFAQ[]) || []
  } catch {
    // DB not connected yet
  }

  return (
    <>
      {/* Hero Section */}
      <section className="relative bg-navy-dark text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 md:py-28">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
              {config.hero_headline}
            </h1>
            <p className="text-lg md:text-xl text-slate-300 mb-8">
              {config.hero_subheadline}
            </p>
            <form action="/search" method="GET" className="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto">
              <input
                type="text"
                name="q"
                placeholder="What are you looking for?"
                className="flex-1 min-w-0 rounded-[var(--radius-button)] bg-white px-4 py-3 text-navy-dark placeholder:text-slate-400 border-0 shadow-lg focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-navy-dark transition-shadow"
              />
              <button
                type="submit"
                className="rounded-[var(--radius-button)] bg-accent px-6 py-3 font-semibold text-white hover:bg-accent-hover transition-colors text-center"
              >
                Search
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Trust Bar */}
      {config.trust_bar_text && (
        <section className="bg-surface border-b border-border">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4">
            <p className="text-center text-sm text-muted font-medium">
              {config.trust_bar_text}
            </p>
          </div>
        </section>
      )}

      {/* Near You — personalized via IP geolocation */}
      <NearYouSection
        categoryName={categories.length === 1 ? categories[0].name : config.primary_category || 'Businesses'}
      />

      {/* Featured Businesses */}
      {featuredBusinesses.length > 0 && (
        <section className="py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl md:text-3xl font-bold mb-8">Featured Businesses</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredBusinesses.map((business) => (
                <Link
                  key={business.id}
                  href={`/${business.category?.slug}/${business.city?.slug}/${business.slug}`}
                  className="group rounded-[var(--radius-card)] border border-border bg-white p-5 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] transition-shadow"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-lg group-hover:text-accent transition-colors">
                        {business.name}
                      </h3>
                      {business.tagline && (
                        <p className="text-sm text-muted mt-1">{business.tagline}</p>
                      )}
                    </div>
                    {business.is_featured && (
                      <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                        Featured
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted">
                    {business.rating && (
                      <span className="flex items-center gap-1">
                        <span className="text-amber-500">★</span>
                        {business.rating.toFixed(1)}
                        <span className="text-muted">({business.review_count})</span>
                      </span>
                    )}
                    {business.price_range && (
                      <span>{'$'.repeat(business.price_range)}</span>
                    )}
                  </div>
                  <p className="text-sm text-muted mt-2">
                    {business.city?.name}, {business.city?.state_abbr}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Categories Grid */}
      {categories.length > 0 && (
        <section className="py-16 bg-surface">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl md:text-3xl font-bold mb-8">Browse by Category</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {categories.map((category) => (
                <Link
                  key={category.id}
                  href={`/${category.slug}`}
                  className="group rounded-[var(--radius-card)] border border-border bg-white p-5 text-center hover:shadow-[var(--shadow-card-hover)] transition-shadow"
                >
                  {category.icon && (
                    <span className="text-3xl mb-2 block">{category.icon}</span>
                  )}
                  <h3 className="font-semibold group-hover:text-accent transition-colors">
                    {category.name}
                  </h3>
                  {category.description && (
                    <p className="text-sm text-muted mt-1">{category.description}</p>
                  )}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Top Cities */}
      {cities.length > 0 && (
        <section className="py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl md:text-3xl font-bold mb-8">Top Cities</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {cities.map((city) => (
                <Link
                  key={city.id}
                  href={`/city/${city.slug}`}
                  className="group rounded-[var(--radius-card)] border border-border bg-white p-5 hover:shadow-[var(--shadow-card-hover)] transition-shadow"
                >
                  <h3 className="font-semibold group-hover:text-accent transition-colors">
                    {city.name}, {city.state_abbr}
                  </h3>
                  {city.population && (
                    <p className="text-sm text-muted mt-1">
                      Pop. {city.population.toLocaleString()}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Homepage FAQs */}
      {homepageFaqs.length > 0 && (
        <>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(buildFAQJsonLd(homepageFaqs)),
            }}
          />
          <section className="py-16">
            <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
              <h2 className="text-2xl md:text-3xl font-bold text-center mb-8">
                Frequently Asked Questions
              </h2>
              <FAQAccordion faqs={homepageFaqs} />
            </div>
          </section>
        </>
      )}

      {/* How It Works */}
      <section className="py-16 bg-surface">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-12">How It Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { step: '1', title: 'Search', desc: 'Enter your city or browse categories to find local businesses.' },
              { step: '2', title: 'Compare', desc: 'Read reviews, check ratings, and compare options side by side.' },
              { step: '3', title: 'Connect', desc: 'Call directly, visit websites, or request exclusive offers.' },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-white font-bold text-lg">
                  {item.step}
                </div>
                <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
                <p className="text-sm text-muted">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
