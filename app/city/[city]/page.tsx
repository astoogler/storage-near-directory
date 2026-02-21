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
  params: Promise<{ city: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city: slug } = await params
  const config = await getSiteConfig()
  const supabase = await createClient()
  const { data: city } = await supabase
    .from('cities')
    .select('*')
    .eq('slug', slug)
    .single()

  if (!city) return {}

  const title = city.meta_title || `Top Businesses in ${city.name}, ${city.state_abbr} (${currentYear()}) | ${config.site_name}`
  const description = city.meta_description || `Find the best businesses in ${city.name}, ${city.state}. Browse verified local listings, read reviews, and connect with top-rated businesses.`

  return { title, description, alternates: { canonical: `/city/${slug}` }, openGraph: { title, description } }
}

export default async function CityPage({ params }: Props) {
  const { city: slug } = await params
  const supabase = await createClient()

  const { data: city } = await supabase
    .from('cities')
    .select('*')
    .eq('slug', slug)
    .single()

  if (!city) notFound()
  const c = city as City

  // Get categories that have businesses in this city
  const { data: businessesInCity } = await supabase
    .from('businesses')
    .select('category:categories(id, slug, name, icon)')
    .eq('city_id', c.id)

  const categoryMap = new Map<string, Category>()
  for (const b of businessesInCity || []) {
    const cat = b.category as unknown as Category
    if (cat && !categoryMap.has(cat.id)) {
      categoryMap.set(cat.id, cat)
    }
  }
  const categoriesInCity = Array.from(categoryMap.values())

  // Get featured businesses in this city
  const { data: featuredBusinesses } = await supabase
    .from('businesses')
    .select('*, category:categories(*), city:cities(*)')
    .eq('city_id', c.id)
    .eq('is_featured', true)
    .order('rating', { ascending: false, nullsFirst: false })
    .limit(6)

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs items={[{ label: `${c.name}, ${c.state_abbr}` }]} />

      <h1 className="text-3xl md:text-4xl font-bold mb-4">
        Top Businesses in {c.name}, {c.state_abbr}
      </h1>

      {c.intro_copy && (
        <div className="prose max-w-none mb-8 text-muted">
          <p>{c.intro_copy}</p>
        </div>
      )}

      {/* Categories in this city */}
      {categoriesInCity.length > 0 && (
        <section className="mb-12">
          <h2 className="text-2xl font-bold mb-6">Browse Categories</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {categoriesInCity.map((cat) => (
              <Link
                key={cat.id}
                href={`/${cat.slug}/${c.slug}`}
                className="group rounded-[var(--radius-card)] border border-border bg-white p-5 text-center hover:shadow-[var(--shadow-card-hover)] transition-shadow"
              >
                {cat.icon && <span className="text-3xl mb-2 block">{cat.icon}</span>}
                <h3 className="font-semibold group-hover:text-accent transition-colors">
                  {cat.name}
                </h3>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured businesses */}
      {(featuredBusinesses || []).length > 0 && (
        <section className="mb-12">
          <h2 className="text-2xl font-bold mb-6">Featured in {c.name}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(featuredBusinesses as Business[]).map((business) => (
              <BusinessCard key={business.id} business={business} />
            ))}
          </div>
        </section>
      )}

      {/* Neighborhoods */}
      {c.neighborhoods && c.neighborhoods.length > 0 && (
        <section className="mt-8 pt-8 border-t border-border">
          <h2 className="text-xl font-semibold mb-4">Neighborhoods in {c.name}</h2>
          <div className="flex flex-wrap gap-2">
            {c.neighborhoods.map((n) => (
              <span
                key={n}
                className="rounded-full border border-border px-3 py-1.5 text-sm text-muted"
              >
                {n}
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
