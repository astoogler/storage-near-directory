import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { Business } from '@/lib/types'

export async function GET(req: NextRequest) {
  // Vercel automatically provides geo headers (free on all plans)
  const lat = parseFloat(req.headers.get('x-vercel-ip-latitude') || '')
  const lng = parseFloat(req.headers.get('x-vercel-ip-longitude') || '')

  if (isNaN(lat) || isNaN(lng)) {
    return NextResponse.json({ businesses: [] })
  }

  try {
    const supabase = await createClient()
    const { data: businesses } = await supabase
      .from('businesses')
      .select('*, category:categories(*), city:cities(*)')
      .not('lat', 'is', null)
      .not('lng', 'is', null)
      .limit(50)

    if (!businesses || businesses.length === 0) {
      return NextResponse.json({ businesses: [] })
    }

    // Sort by Haversine distance and return closest 4
    const withDistance = (businesses as Business[]).map((biz) => ({
      ...biz,
      distance_mi: haversineDistance(lat, lng, biz.lat!, biz.lng!),
    }))

    withDistance.sort((a, b) => a.distance_mi - b.distance_mi)

    return NextResponse.json({
      businesses: withDistance.slice(0, 4),
      city: withDistance[0]?.city?.name || null,
    })
  } catch {
    return NextResponse.json({ businesses: [] })
  }
}

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3958.8 // Earth radius in miles
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180
}
