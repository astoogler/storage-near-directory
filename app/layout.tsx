import type { Metadata } from 'next'
import './globals.css'
import { getSiteConfig } from '@/lib/config'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { createClient } from '@/lib/supabase/server'
import type { Category, City } from '@/lib/types'

export async function generateMetadata(): Promise<Metadata> {
  const config = await getSiteConfig()
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || ''

  return {
    title: {
      default: `${config.site_name} — ${config.tagline}`,
      template: `%s | ${config.site_name}`,
    },
    description: config.tagline,
    metadataBase: siteUrl ? new URL(siteUrl) : undefined,
    alternates: {
      canonical: '/',
    },
    openGraph: {
      siteName: config.site_name,
      ...(config.og_image_url ? { images: [{ url: config.og_image_url, width: 1200, height: 630 }] } : {}),
    },
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const config = await getSiteConfig()

  let categories: Category[] = []
  let cities: City[] = []

  try {
    const supabase = await createClient()
    const [catResult, cityResult] = await Promise.all([
      supabase.from('categories').select('*').order('display_order'),
      supabase.from('cities').select('*').order('population', { ascending: false }).limit(20),
    ])
    categories = (catResult.data as Category[]) || []
    cities = (cityResult.data as City[]) || []
  } catch {
    // DB not connected yet — use empty arrays
  }

  return (
    <html lang="en">
      <body className="bg-white text-navy-dark antialiased font-sans">
        <Header config={config} />
        <main className="min-h-screen">{children}</main>
        <Footer config={config} categories={categories} cities={cities} />
      </body>
    </html>
  )
}
