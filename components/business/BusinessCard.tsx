import Link from 'next/link'
import type { Business } from '@/lib/types'
import { StarRating } from '@/components/ui/StarRating'
import { formatPhone } from '@/lib/utils'

export function BusinessCard({ business }: { business: Business }) {
  const categorySlug = business.category?.slug || ''
  const citySlug = business.city?.slug || ''
  const href = `/${categorySlug}/${citySlug}/${business.slug}`

  const primaryPhoto = business.photos?.find((p) => p.is_primary) || business.photos?.[0]

  return (
    <article className="group rounded-[var(--radius-card)] border border-border bg-white shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] transition-shadow overflow-hidden">
      {primaryPhoto && (
        <div className="aspect-[16/9] overflow-hidden bg-surface">
          <img
            src={primaryPhoto.url}
            alt={primaryPhoto.alt || `${business.name} - ${business.category?.name} in ${business.city?.name}`}
            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        </div>
      )}
      <div className="p-5">
        <div className="flex items-start justify-between gap-2 mb-2">
          <Link href={href} className="block">
            <h3 className="font-semibold text-lg group-hover:text-accent transition-colors leading-tight">
              {business.name}
            </h3>
          </Link>
          <div className="flex gap-1.5 shrink-0">
            {business.is_featured && (
              <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                Featured
              </span>
            )}
            {business.is_sponsored && (
              <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-800">
                Sponsored
              </span>
            )}
          </div>
        </div>

        {business.tagline && (
          <p className="text-sm text-muted mb-2">{business.tagline}</p>
        )}

        <div className="flex items-center gap-3 mb-3">
          <StarRating rating={business.rating} count={business.review_count} />
          {business.price_range && (
            <span className="text-sm text-muted">{'$'.repeat(business.price_range)}</span>
          )}
        </div>

        {business.address && (
          <p className="text-sm text-muted mb-1">{business.address}</p>
        )}

        {business.city && (
          <p className="text-sm text-muted">
            {business.city.name}, {business.city.state_abbr}
          </p>
        )}

        <div className="flex items-center gap-3 mt-4 pt-3 border-t border-border">
          {business.phone && (
            <a
              href={`tel:${business.phone}`}
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-button)] bg-accent px-3 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors min-h-[44px]"
            >
              Call {formatPhone(business.phone)}
            </a>
          )}
          <Link
            href={href}
            className="text-sm font-medium text-accent hover:text-accent-hover transition-colors"
          >
            View Details
          </Link>
        </div>

        {business.last_verified_at && (
          <p className="text-xs text-muted mt-3">
            Verified {new Date(business.last_verified_at).toLocaleDateString()}
          </p>
        )}
      </div>
    </article>
  )
}
