import { MetadataRoute } from 'next'
import { createAdminClient } from '@/lib/supabase/admin'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://example.com'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = []

  // Static pages
  entries.push(
    { url: siteUrl, lastModified: new Date(), changeFrequency: 'daily', priority: 1.0 },
    { url: `${siteUrl}/search`, changeFrequency: 'weekly', priority: 0.3 },
    { url: `${siteUrl}/claim-listing`, changeFrequency: 'monthly', priority: 0.3 },
  )

  try {
    const supabase = createAdminClient()

    // Categories
    const { data: categories } = await supabase.from('categories').select('slug, updated_at')
    for (const cat of categories || []) {
      entries.push({
        url: `${siteUrl}/${cat.slug}`,
        lastModified: cat.updated_at ? new Date(cat.updated_at) : new Date(),
        changeFrequency: 'weekly',
        priority: 0.8,
      })
    }

    // Cities
    const { data: cities } = await supabase.from('cities').select('slug, updated_at')
    for (const city of cities || []) {
      entries.push({
        url: `${siteUrl}/city/${city.slug}`,
        lastModified: city.updated_at ? new Date(city.updated_at) : new Date(),
        changeFrequency: 'weekly',
        priority: 0.7,
      })
    }

    // Category+City pages — only those with 3+ listings (thin content threshold)
    const { data: catCityPairs } = await supabase.rpc('get_category_city_pairs_with_count')

    // If the RPC doesn't exist, fall back to a manual query
    if (catCityPairs) {
      for (const pair of catCityPairs) {
        if (pair.count >= 3) {
          entries.push({
            url: `${siteUrl}/${pair.category_slug}/${pair.city_slug}`,
            changeFrequency: 'weekly',
            priority: 0.9,
          })
        }
      }
    } else {
      // Fallback: get all businesses with their category and city slugs
      const { data: businesses } = await supabase
        .from('businesses')
        .select('category:categories(slug), city:cities(slug)')

      const pairCounts = new Map<string, number>()
      for (const biz of businesses || []) {
        const catSlug = (biz.category as unknown as { slug: string })?.slug
        const citySlug = (biz.city as unknown as { slug: string })?.slug
        if (catSlug && citySlug) {
          const key = `${catSlug}/${citySlug}`
          pairCounts.set(key, (pairCounts.get(key) || 0) + 1)
        }
      }

      for (const [path, count] of pairCounts) {
        if (count >= 3) {
          entries.push({
            url: `${siteUrl}/${path}`,
            changeFrequency: 'weekly',
            priority: 0.9,
          })
        }
      }
    }

    // Business listings
    const { data: allBusinesses } = await supabase
      .from('businesses')
      .select('slug, updated_at, category:categories(slug), city:cities(slug)')

    for (const biz of allBusinesses || []) {
      const catSlug = (biz.category as unknown as { slug: string })?.slug
      const citySlug = (biz.city as unknown as { slug: string })?.slug
      if (catSlug && citySlug) {
        entries.push({
          url: `${siteUrl}/${catSlug}/${citySlug}/${biz.slug}`,
          lastModified: biz.updated_at ? new Date(biz.updated_at) : new Date(),
          changeFrequency: 'monthly',
          priority: 0.6,
        })
      }
    }

    // Static pages
    const { data: staticPages } = await supabase.from('static_pages').select('slug, updated_at')
    for (const page of staticPages || []) {
      entries.push({
        url: `${siteUrl}/page/${page.slug}`,
        lastModified: page.updated_at ? new Date(page.updated_at) : new Date(),
        changeFrequency: 'monthly',
        priority: 0.4,
      })
    }
  } catch {
    // DB not available — return static entries only
  }

  return entries
}
