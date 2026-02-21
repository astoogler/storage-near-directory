import type { Business, Category, City } from '@/lib/types'
import { currentYear } from '@/lib/utils'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || ''

// ============================================
// JSON-LD Builders
// ============================================

export function buildLocalBusinessJsonLd(business: Business, category: Category, city: City) {
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: business.name,
    description: business.description,
    address: {
      '@type': 'PostalAddress',
      streetAddress: business.address,
      addressLocality: city.name,
      addressRegion: city.state_abbr,
      addressCountry: city.country || 'US',
    },
    ...(business.lat && business.lng
      ? { geo: { '@type': 'GeoCoordinates', latitude: business.lat, longitude: business.lng } }
      : {}),
    ...(business.phone ? { telephone: business.phone } : {}),
    ...(business.website ? { url: business.website } : {}),
    ...(business.price_range ? { priceRange: '$'.repeat(business.price_range) } : {}),
    ...(business.rating
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: business.rating,
            reviewCount: business.review_count,
          },
        }
      : {}),
    ...(business.hours
      ? {
          openingHoursSpecification: Object.entries(business.hours)
            .filter(([, h]) => h && !h.closed)
            .map(([day, h]) => ({
              '@type': 'OpeningHoursSpecification',
              dayOfWeek: dayFullName(day),
              opens: h.open,
              closes: h.close,
            })),
        }
      : {}),
  }
}

export function buildBreadcrumbJsonLd(items: { name: string; url?: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      ...(item.url ? { item: item.url } : {}),
    })),
  }
}

export function buildFAQJsonLd(faqs: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  }
}

export function buildItemListJsonLd(businesses: Business[], category: Category, city: City) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Best ${category.name} in ${city.name}, ${city.state_abbr}`,
    numberOfItems: businesses.length,
    itemListElement: businesses.map((biz, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: biz.name,
      url: `${siteUrl}/${category.slug}/${city.slug}/${biz.slug}`,
    })),
  }
}

// ============================================
// Meta Title/Description Generators
// ============================================

export function categoryTitle(cat: Category, siteName: string): string {
  return cat.meta_title || `Best ${cat.name} Near You (${currentYear()}) | ${siteName}`
}

export function cityTitle(city: City, siteName: string): string {
  return city.meta_title || `Top Businesses in ${city.name}, ${city.state_abbr} (${currentYear()}) | ${siteName}`
}

export function categoryCityTitle(cat: Category, city: City, siteName: string): string {
  return `Best ${cat.name} in ${city.name}, ${city.state_abbr} (${currentYear()}) | ${siteName}`
}

export function businessTitle(biz: Business, cat: Category, city: City, siteName: string): string {
  return biz.meta_title || `${biz.name} - ${cat.name} in ${city.name}, ${city.state_abbr} | ${siteName}`
}

// ============================================
// Dynamic FAQ Generator (per-business)
// ============================================

export function generateBusinessFAQs(biz: Business, cat: Category, city: City): { question: string; answer: string }[] {
  const faqs: { question: string; answer: string }[] = []
  const yr = currentYear()

  // 1. What services does X offer?
  if (biz.services && biz.services.length > 0) {
    const serviceList = biz.services.length > 3
      ? biz.services.slice(0, -1).join(', ') + ', and ' + biz.services[biz.services.length - 1]
      : biz.services.join(' and ')
    faqs.push({
      question: `What services does ${biz.name} offer?`,
      answer: `${biz.name} offers ${serviceList}. Located at ${biz.address || city.name + ', ' + city.state_abbr}, they provide professional ${cat.name.toLowerCase()} services to the ${city.name} area.`,
    })
  }

  // 2. What are the hours?
  if (biz.hours) {
    const openDays = Object.entries(biz.hours).filter(([, h]) => h && !h.closed)
    if (openDays.length > 0) {
      const firstDay = openDays[0]
      const weekdayHours = `${firstDay[1].open} to ${firstDay[1].close}`
      const satEntry = biz.hours.sat
      const satHours = satEntry && !satEntry.closed ? `Saturday ${satEntry.open} to ${satEntry.close}` : 'closed on Saturday'
      const sunEntry = biz.hours.sun
      const sunHours = sunEntry && !sunEntry.closed ? `and Sunday ${sunEntry.open} to ${sunEntry.close}` : 'and closed on Sunday'
      faqs.push({
        question: `What are ${biz.name}'s hours of operation?`,
        answer: `${biz.name} is typically open weekdays from ${weekdayHours}. They are ${satHours} ${sunHours}. Hours may vary on holidays — we recommend calling ahead to confirm.`,
      })
    }
  }

  // 3. Rating/reviews
  if (biz.rating && biz.review_count) {
    faqs.push({
      question: `How is ${biz.name} rated?`,
      answer: `${biz.name} has a ${biz.rating} out of 5 star rating based on ${biz.review_count} customer reviews as of ${yr}. They are one of the top-rated ${cat.name.toLowerCase()} in ${city.name}, ${city.state_abbr}.`,
    })
  }

  // 4. Location/how to get there
  if (biz.address) {
    faqs.push({
      question: `Where is ${biz.name} located?`,
      answer: `${biz.name} is located at ${biz.address} in ${city.name}, ${city.state_abbr}. You can get driving directions via Google Maps or call them${biz.phone ? ' at ' + biz.phone : ''} for more information.`,
    })
  }

  // 5. Price range
  if (biz.price_range) {
    const priceLabels: Record<number, string> = {
      1: 'budget-friendly with affordable pricing',
      2: 'moderately priced, offering good value for quality service',
      3: 'a premium provider with pricing that reflects their high-quality service',
      4: 'a high-end provider offering luxury-level service and results',
    }
    faqs.push({
      question: `How much does ${biz.name} charge?`,
      answer: `${biz.name} is ${priceLabels[biz.price_range] || 'competitively priced'}. Exact pricing varies depending on the specific service. Contact them directly for a personalized quote or to ask about current promotions.`,
    })
  }

  // 6. How to book
  faqs.push({
    question: `How do I book an appointment at ${biz.name}?`,
    answer: `You can request an appointment with ${biz.name} by filling out the contact form on this page, calling them${biz.phone ? ' at ' + biz.phone : ''}, or visiting ${biz.website ? 'their website' : 'them in person'} at ${biz.address || city.name + ', ' + city.state_abbr}.`,
  })

  return faqs
}

// ============================================
// Dynamic About section copy (SEO-optimized per listing)
// ============================================

/**
 * Builds a rich, dynamic "About {business name}" paragraph for clinic/business pages.
 * Uses name, city, category, optional years_in_business, and rating for strong local SEO.
 */
export function buildBusinessAboutCopy(biz: Business, cat: Category, city: City): string {
  const name = biz.name
  const cityName = city.name
  const catName = cat.name.toLowerCase()
  const isMedicalSpa = cat.slug === 'medical-spas'

  const intro = `${name} is a premier ${catName} facility located in the heart of ${cityName}.`

  const yearsPhrase =
    biz.years_in_business != null && biz.years_in_business >= 1
      ? ` With ${biz.years_in_business} ${biz.years_in_business === 1 ? 'year' : 'years'} of experience serving the ${cityName} community,`
      : ` Serving the ${cityName} community,`

  const specialty = isMedicalSpa
    ? ' this provider specializes in non-surgical facial rejuvenation.'
    : ` this provider specializes in professional ${catName} services.`

  const differentiator = isMedicalSpa
    ? ' Known for their natural-looking results and patient-centric approach,'
    : ' Known for quality results and patient-focused care,'

  const ratingPhrase =
    biz.rating != null && biz.rating > 0
      ? biz.review_count != null && biz.review_count > 0
        ? ` ${name} maintains a ${formatRating(biz.rating)}-star rating based on ${biz.review_count} verified patient reviews.`
        : ` ${name} maintains a ${formatRating(biz.rating)}-star rating based on verified patient reviews.`
      : ''

  return intro + yearsPhrase + specialty + differentiator + ratingPhrase
}

/** Format rating for display (e.g. 4.8 stays "4.8", 5 stays "5") */
function formatRating(r: number): string {
  return r % 1 === 0 ? String(r) : String(Number(r.toFixed(1)))
}

// ============================================
// Helpers
// ============================================

function dayFullName(abbr: string): string {
  const map: Record<string, string> = {
    mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday',
    thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday',
  }
  return map[abbr] || abbr
}
