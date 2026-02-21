import { siteDefaults } from '@/config/site.defaults'
import type { SiteConfig } from '@/lib/types'
import { createClient } from '@/lib/supabase/server'

let cachedConfig: SiteConfig | null = null

export async function getSiteConfig(): Promise<SiteConfig> {
  if (cachedConfig) return cachedConfig

  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('site_config')
      .select('key, value')

    if (error || !data) {
      return siteDefaults
    }

    const dbConfig: Record<string, string> = {}
    for (const row of data) {
      dbConfig[row.key] = row.value
    }

    cachedConfig = { ...siteDefaults, ...dbConfig } as SiteConfig
    return cachedConfig
  } catch {
    return siteDefaults
  }
}

export function invalidateConfigCache() {
  cachedConfig = null
}
