import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { getSiteConfig } from '@/lib/config'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import type { StaticPage } from '@/lib/types'

export const revalidate = 3600

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const config = await getSiteConfig()
  const supabase = await createClient()
  const { data: page } = await supabase
    .from('static_pages')
    .select('*')
    .eq('slug', slug)
    .single()

  if (!page) return {}

  const title = page.meta_title || `${page.title} | ${config.site_name}`
  const description = page.meta_description || ''

  return { title, description, alternates: { canonical: `/page/${slug}` } }
}

export default async function StaticPageRoute({ params }: Props) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: page } = await supabase
    .from('static_pages')
    .select('*')
    .eq('slug', slug)
    .single()

  if (!page) notFound()
  const p = page as StaticPage

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs items={[{ label: p.title }]} />
      <h1 className="text-3xl md:text-4xl font-bold mb-6">{p.title}</h1>
      <div className="prose max-w-none">
        {p.content.split('\n').map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </div>
    </div>
  )
}
