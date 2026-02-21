'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { Business } from '@/lib/types'

interface NearbyBusiness extends Business {
  distance_mi: number
}

interface NearYouSectionProps {
  categoryName: string
}

export function NearYouSection({ categoryName }: NearYouSectionProps) {
  const [businesses, setBusinesses] = useState<NearbyBusiness[]>([])
  const [nearCity, setNearCity] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/nearby')
      .then((res) => res.json())
      .then((data) => {
        setBusinesses(data.businesses || [])
        setNearCity(data.city || null)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  // Don't render anything if no geo data or no nearby businesses
  if (!loading && businesses.length === 0) return null

  // Show skeleton while loading
  if (loading) {
    return (
      <section className="py-12 bg-surface">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="h-8 w-64 bg-border/50 rounded animate-pulse mb-6" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="rounded-[var(--radius-card)] border border-border bg-white p-5 animate-pulse">
                <div className="h-5 w-3/4 bg-border/50 rounded mb-3" />
                <div className="h-4 w-1/2 bg-border/50 rounded mb-2" />
                <div className="h-4 w-1/3 bg-border/50 rounded" />
              </div>
            ))}
          </div>
        </div>
      </section>
    )
  }

  const heading = nearCity
    ? `${categoryName} Near ${nearCity}`
    : `${categoryName} Near You`

  return (
    <section className="py-12 bg-surface">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 mb-6">
          <svg className="h-6 w-6 text-accent" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
          </svg>
          <h2 className="text-2xl md:text-3xl font-bold">{heading}</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {businesses.map((biz) => (
            <Link
              key={biz.id}
              href={`/${biz.category?.slug}/${biz.city?.slug}/${biz.slug}`}
              className="group rounded-[var(--radius-card)] border border-border bg-white p-5 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] transition-shadow"
            >
              <h3 className="font-semibold text-[15px] group-hover:text-accent transition-colors mb-1">
                {biz.name}
              </h3>
              {biz.tagline && (
                <p className="text-sm text-muted line-clamp-1 mb-2">{biz.tagline}</p>
              )}
              <div className="flex items-center gap-3 text-sm text-muted mb-2">
                {biz.rating && (
                  <span className="flex items-center gap-1">
                    <span className="text-amber-500">★</span>
                    {biz.rating.toFixed(1)}
                    {biz.review_count > 0 && (
                      <span>({biz.review_count})</span>
                    )}
                  </span>
                )}
                {biz.price_range && (
                  <span>{'$'.repeat(biz.price_range)}</span>
                )}
              </div>
              <p className="text-xs text-muted flex items-center gap-1">
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                </svg>
                {biz.distance_mi < 1
                  ? `${(biz.distance_mi * 5280).toFixed(0)} ft away`
                  : `${biz.distance_mi.toFixed(1)} mi away`}
                {biz.city && <span>· {biz.city.name}, {biz.city.state_abbr}</span>}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
