import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { getSiteConfig } from '@/lib/config'
import { generateBusinessFAQs, buildFAQJsonLd, buildBusinessAboutCopy } from '@/lib/seo'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { StarRating } from '@/components/ui/StarRating'
import { OpenNowBadge } from '@/components/business/OpenNowBadge'
import { BusinessCard } from '@/components/business/BusinessCard'
import { FAQAccordion } from '@/components/business/FAQAccordion'
import { ContactForm } from '@/components/lead/ContactForm'
import { StickyMobileCTA } from '@/components/business/StickyMobileCTA'
import type { Business, Category, City, Review, BusinessHours } from '@/lib/types'
import { formatPhone, formatPhoneHref, priceRangeDisplay, currentYear } from '@/lib/utils'

export const revalidate = 3600

interface Props {
  params: Promise<{ category: string; city: string; slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category: catSlug, city: citySlug, slug } = await params
  const config = await getSiteConfig()
  const supabase = await createClient()
  const { data: business } = await supabase
    .from('businesses')
    .select('*, category:categories(*), city:cities(*)')
    .eq('slug', slug)
    .single()

  if (!business) return {}
  const biz = business as Business

  const title = biz.meta_title || `${biz.name} - ${biz.category?.name} in ${biz.city?.name}, ${biz.city?.state_abbr} | ${config.site_name}`
  const description = biz.meta_description || `${biz.name} is a ${biz.category?.name?.toLowerCase()} in ${biz.city?.name}, ${biz.city?.state_abbr}. ${biz.rating ? `Rated ${biz.rating}/5` : ''} ${biz.review_count ? `with ${biz.review_count} reviews` : ''}. Call today!`

  return {
    title,
    description,
    alternates: { canonical: `/${catSlug}/${citySlug}/${slug}` },
    openGraph: { title, description },
  }
}

const DAY_LABELS: Record<string, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
}
const DAY_ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

export default async function BusinessListingPage({ params }: Props) {
  const { category: catSlug, city: citySlug, slug } = await params
  const config = await getSiteConfig()
  const supabase = await createClient()

  const { data: business } = await supabase
    .from('businesses')
    .select('*, category:categories(*), city:cities(*)')
    .eq('slug', slug)
    .single()

  if (!business) {
    // 301 redirect to parent category+city page
    const { redirect } = await import('next/navigation')
    redirect(`/${catSlug}/${citySlug}`)
  }

  const biz = business as Business
  const cat = biz.category as Category
  const c = biz.city as City

  // Fetch reviews
  const { data: reviews } = await supabase
    .from('reviews')
    .select('*')
    .eq('business_id', biz.id)
    .order('created_at', { ascending: false })
    .limit(20)

  // Related businesses (same category + city)
  const { data: relatedBusinesses } = await supabase
    .from('businesses')
    .select('*, category:categories(*), city:cities(*)')
    .eq('category_id', cat.id)
    .eq('city_id', c.id)
    .neq('id', biz.id)
    .order('rating', { ascending: false, nullsFirst: false })
    .limit(3)

  const primaryPhoto = biz.photos?.find((p) => p.is_primary) || biz.photos?.[0]
  const otherPhotos = biz.photos?.filter((p) => p !== primaryPhoto) || []

  // JSON-LD structured data
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: biz.name,
    description: biz.description,
    address: {
      '@type': 'PostalAddress',
      streetAddress: biz.address,
      addressLocality: c.name,
      addressRegion: c.state_abbr,
      addressCountry: c.country || 'US',
    },
    ...(biz.lat && biz.lng ? { geo: { '@type': 'GeoCoordinates', latitude: biz.lat, longitude: biz.lng } } : {}),
    ...(biz.phone ? { telephone: biz.phone } : {}),
    ...(biz.website ? { url: biz.website } : {}),
    ...(biz.price_range ? { priceRange: '$'.repeat(biz.price_range) } : {}),
    ...(biz.rating
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: biz.rating,
            reviewCount: biz.review_count,
          },
        }
      : {}),
    ...(biz.hours ? { openingHoursSpecification: buildOpeningHours(biz.hours) } : {}),
  }

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${process.env.NEXT_PUBLIC_SITE_URL || ''}` },
      { '@type': 'ListItem', position: 2, name: cat.name, item: `${process.env.NEXT_PUBLIC_SITE_URL || ''}/${cat.slug}` },
      { '@type': 'ListItem', position: 3, name: `${c.name}, ${c.state_abbr}`, item: `${process.env.NEXT_PUBLIC_SITE_URL || ''}/${cat.slug}/${c.slug}` },
      { '@type': 'ListItem', position: 4, name: biz.name },
    ],
  }

  const faqs = generateBusinessFAQs(biz, cat, c)
  const faqJsonLd = buildFAQJsonLd(faqs)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 pb-24 lg:pb-8">
        <Breadcrumbs
          items={[
            { label: cat.name, href: `/${cat.slug}` },
            { label: `${c.name}, ${c.state_abbr}`, href: `/${cat.slug}/${c.slug}` },
            { label: biz.name },
          ]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_350px] gap-8">
          {/* Main Column */}
          <div>
            {/* Header */}
            <div className="mb-6">
              <div className="flex items-start gap-3 mb-2">
                <h1 className="text-3xl md:text-4xl font-bold">{biz.name}</h1>
                {biz.is_verified && (
                  <span className="mt-1 inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                    Verified
                  </span>
                )}
              </div>
              {biz.tagline && (
                <p className="text-lg text-muted mb-3">{biz.tagline}</p>
              )}
              <div className="flex flex-wrap items-center gap-4">
                <StarRating rating={biz.rating} count={biz.review_count} />
                {biz.price_range && (
                  <span className="text-muted">{priceRangeDisplay(biz.price_range)}</span>
                )}
                <OpenNowBadge hours={biz.hours} />
              </div>
              {biz.last_verified_at && (
                <p className="text-sm text-muted mt-2">
                  Data last verified {new Date(biz.last_verified_at).toLocaleDateString()}
                </p>
              )}
            </div>

            {/* Photo Gallery */}
            {primaryPhoto && (
              <div className="mb-8">
                <div className="rounded-[var(--radius-card)] overflow-hidden mb-3">
                  <img
                    src={primaryPhoto.url}
                    alt={primaryPhoto.alt || `${biz.name} - ${cat.name} in ${c.name}, ${c.state_abbr}`}
                    className="w-full h-auto max-h-[400px] object-cover"
                    width={800}
                    height={400}
                  />
                </div>
                {otherPhotos.length > 0 && (
                  <div className="grid grid-cols-4 gap-2">
                    {otherPhotos.slice(0, 4).map((photo, i) => (
                      <div key={i} className="rounded-lg overflow-hidden aspect-square">
                        <img
                          src={photo.url}
                          alt={photo.alt || `${biz.name} photo ${i + 2}`}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* About — SEO-optimized dynamic copy + optional custom description */}
            <section className="mb-8">
              <h2 className="text-2xl font-bold mb-3">About {biz.name}</h2>
              <div className="prose max-w-none text-muted">
                <p>{buildBusinessAboutCopy(biz, cat, c)}</p>
                {biz.description && <p>{biz.description}</p>}
              </div>
            </section>

            {/* Services */}
            {biz.services && biz.services.length > 0 && (
              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-3">Services &amp; Specialties</h2>
                <div className="flex flex-wrap gap-2">
                  {biz.services.map((service, i) => (
                    <span
                      key={i}
                      className="rounded-full bg-surface border border-border px-3 py-1.5 text-sm"
                    >
                      {service}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Hours */}
            {biz.hours && (
              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-3">Business Hours</h2>
                <div className="rounded-[var(--radius-card)] border border-border overflow-hidden">
                  <table className="w-full text-sm">
                    <tbody>
                      {DAY_ORDER.map((day) => {
                        const h = (biz.hours as BusinessHours)[day]
                        const today = DAY_ORDER[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1]
                        return (
                          <tr
                            key={day}
                            className={`border-b border-border last:border-0 ${
                              day === today ? 'bg-accent-light' : ''
                            }`}
                          >
                            <td className="px-4 py-3 font-medium">{DAY_LABELS[day]}</td>
                            <td className="px-4 py-3 text-right text-muted">
                              {!h || h.closed ? 'Closed' : `${h.open} – ${h.close}`}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Map */}
            {biz.lat && biz.lng && process.env.GOOGLE_MAPS_EMBED_KEY && (
              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-3">Location</h2>
                <div className="rounded-[var(--radius-card)] overflow-hidden border border-border">
                  <iframe
                    width="100%"
                    height="300"
                    style={{ border: 0 }}
                    loading="lazy"
                    allowFullScreen
                    referrerPolicy="no-referrer-when-downgrade"
                    src={`https://www.google.com/maps/embed/v1/place?key=${process.env.GOOGLE_MAPS_EMBED_KEY}&q=${biz.lat},${biz.lng}&zoom=15`}
                    title={`Map of ${biz.name}`}
                  />
                </div>
              </section>
            )}

            {/* Reviews */}
            {reviews && reviews.length > 0 && (
              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-6">Customer Reviews</h2>
                <div className="space-y-6">
                  {(reviews as Review[]).map((review) => (
                    <div key={review.id} className="border-b border-border pb-6 last:border-0">
                      <div className="flex items-center gap-3 mb-2">
                        <StarRating rating={review.rating} />
                        <span className="text-sm font-medium">{review.author_name}</span>
                        <span className="text-sm text-muted">
                          {new Date(review.created_at).toLocaleDateString()}
                        </span>
                        {review.source !== 'manual' && (
                          <span className="inline-flex items-center rounded-full bg-surface px-2 py-0.5 text-xs text-muted">
                            {review.source}
                          </span>
                        )}
                      </div>
                      {review.body && <p className="text-muted">{review.body}</p>}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* FAQ Section */}
            {faqs.length > 0 && (
              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-4">Frequently Asked Questions About {biz.name}</h2>
                <FAQAccordion faqs={faqs} />
              </section>
            )}

            {/* Related Businesses */}
            {relatedBusinesses && relatedBusinesses.length > 0 && (
              <section className="mt-8 pt-8 border-t border-border">
                <h2 className="text-2xl font-bold mb-6">Also in {c.name}</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {(relatedBusinesses as Business[]).map((rb) => (
                    <BusinessCard key={rb.id} business={rb} />
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Sticky Sidebar */}
          <aside className="lg:sticky lg:top-24 lg:self-start space-y-6">
            {/* Phone CTA */}
            {biz.phone && (
              <a
                href={formatPhoneHref(biz.phone)}
                className="flex items-center justify-center gap-2 rounded-[var(--radius-button)] bg-accent px-6 py-4 text-lg font-semibold text-white hover:bg-accent-hover transition-colors min-h-[48px] w-full"
              >
                Call {formatPhone(biz.phone)}
              </a>
            )}

            {/* Address & Directions */}
            {biz.address && (
              <div className="rounded-[var(--radius-card)] border border-border p-4">
                <p className="text-sm font-medium mb-1">Address</p>
                <p className="text-sm text-muted mb-2">{biz.address}</p>
                <p className="text-sm text-muted">{c.name}, {c.state_abbr}</p>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(biz.address + ', ' + c.name + ', ' + c.state_abbr)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-2 text-sm font-medium text-accent hover:text-accent-hover transition-colors"
                >
                  Get Directions
                </a>
              </div>
            )}

            {/* Website */}
            {biz.website && (
              <a
                href={biz.website}
                target="_blank"
                rel="nofollow noopener noreferrer"
                className="flex items-center justify-center rounded-[var(--radius-button)] border border-border px-6 py-3 text-sm font-medium hover:bg-surface transition-colors w-full"
              >
                Visit Website
              </a>
            )}

            {/* Lead Capture Form */}
            <div id="contact-form" className="rounded-[var(--radius-card)] border border-border p-5 scroll-mt-24">
              <h3 className="text-lg font-semibold mb-1">Check Availability</h3>
              <p className="text-sm text-muted mb-4">
                Request a consultation with {biz.name}.
              </p>
              <ContactForm businessId={biz.id} businessName={biz.name} />
            </div>

            {/* Claim Listing */}
            <div className="text-center">
              <Link
                href="/claim-listing"
                className="text-sm text-muted hover:text-accent transition-colors"
              >
                Is this your business? Claim it
              </Link>
            </div>
          </aside>
        </div>
      </div>

      {/* Sticky Mobile CTA */}
      <StickyMobileCTA />
    </>
  )
}

function buildOpeningHours(hours: BusinessHours) {
  const dayMap: Record<string, string> = {
    mon: 'Monday',
    tue: 'Tuesday',
    wed: 'Wednesday',
    thu: 'Thursday',
    fri: 'Friday',
    sat: 'Saturday',
    sun: 'Sunday',
  }
  return Object.entries(hours)
    .filter(([, h]) => h && !h.closed)
    .map(([day, h]) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: dayMap[day],
      opens: h.open,
      closes: h.close,
    }))
}
