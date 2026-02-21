import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q')
  if (!q || q.length < 2) {
    return NextResponse.json({ suggestions: [] })
  }

  const supabase = await createClient()

  const [{ data: businesses }, { data: categories }, { data: cities }] = await Promise.all([
    supabase
      .from('businesses')
      .select('name, slug, category:categories(slug), city:cities(slug)')
      .ilike('name', `%${q}%`)
      .limit(5),
    supabase
      .from('categories')
      .select('name, slug')
      .ilike('name', `%${q}%`)
      .limit(3),
    supabase
      .from('cities')
      .select('name, slug, state_abbr')
      .ilike('name', `%${q}%`)
      .limit(3),
  ])

  const suggestions = [
    ...(categories || []).map((c) => ({
      type: 'category' as const,
      label: c.name,
      href: `/${c.slug}`,
    })),
    ...(cities || []).map((c) => ({
      type: 'city' as const,
      label: `${c.name}, ${c.state_abbr}`,
      href: `/city/${c.slug}`,
    })),
    ...(businesses || []).map((b) => {
      const catSlug = (b.category as unknown as { slug: string })?.slug
      const citySlug = (b.city as unknown as { slug: string })?.slug
      return {
        type: 'business' as const,
        label: b.name,
        href: `/${catSlug}/${citySlug}/${b.slug}`,
      }
    }),
  ]

  return NextResponse.json({ suggestions })
}
