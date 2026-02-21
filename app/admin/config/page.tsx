'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const CONFIG_FIELDS = [
  { key: 'site_name', label: 'Site Name', type: 'text', group: 'identity' },
  { key: 'tagline', label: 'Tagline', type: 'text', group: 'identity' },
  { key: 'logo_url', label: 'Logo URL', type: 'text', group: 'identity' },
  { key: 'favicon_url', label: 'Favicon URL', type: 'text', group: 'identity' },
  { key: 'og_image_url', label: 'Default Social Share Image URL', type: 'text', group: 'identity', help: 'Shown when your site is shared on Facebook, Twitter, iMessage, etc. Recommended 1200x630px.' },
  { key: 'primary_color', label: 'Primary Color', type: 'color', group: 'colors' },
  { key: 'accent_color', label: 'Accent Color', type: 'color', group: 'colors' },
  { key: 'background_color', label: 'Background Color', type: 'color', group: 'colors' },
  { key: 'text_color', label: 'Text Color', type: 'color', group: 'colors' },
  { key: 'hero_headline', label: 'Hero Headline', type: 'text', group: 'hero' },
  { key: 'hero_subheadline', label: 'Hero Subheadline', type: 'text', group: 'hero' },
  { key: 'hero_image_url', label: 'Hero Background Image URL', type: 'text', group: 'hero' },
  { key: 'trust_bar_text', label: 'Trust Bar Text', type: 'text', group: 'hero' },
  { key: 'ga_measurement_id', label: 'Google Analytics ID (starts with G-)', type: 'text', group: 'analytics' },
  { key: 'contact_email', label: 'Contact Email', type: 'email', group: 'email' },
  { key: 'admin_notification_email', label: 'Admin Notification Email', type: 'email', group: 'email' },
  { key: 'resend_from_email', label: 'Resend From Email', type: 'email', group: 'email' },
  { key: 'footer_text', label: 'Footer Text', type: 'text', group: 'misc' },
  { key: 'primary_category', label: 'Primary Category', type: 'text', group: 'misc' },
  { key: 'ghl_webhook_url', label: 'GoHighLevel Webhook URL', type: 'text', group: 'webhook', help: 'Paste your GHL workflow webhook URL here. All leads will be sent to this URL automatically.' },
]

const GROUPS = [
  { id: 'identity', label: 'Site Identity' },
  { id: 'colors', label: 'Colors' },
  { id: 'hero', label: 'Homepage Hero' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'email', label: 'Email' },
  { id: 'webhook', label: 'Webhook Integration' },
  { id: 'misc', label: 'Other' },
]

export default function AdminConfigPage() {
  const [config, setConfig] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => { load() }, [])

  async function load() {
    const supabase = createClient()
    const { data } = await supabase.from('site_config').select('key, value')
    const cfg: Record<string, string> = {}
    for (const row of data || []) cfg[row.key] = row.value
    setConfig(cfg)
    setLoading(false)
  }

  async function save() {
    setSaving(true)
    setSaved(false)
    const supabase = createClient()

    const updates = Object.entries(config).map(([key, value]) =>
      supabase.from('site_config').upsert({ key, value }, { onConflict: 'key' })
    )
    await Promise.all(updates)

    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  if (loading) return <p className="text-muted">Loading...</p>

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">Site Configuration</h1>

      <div className="space-y-8">
        {GROUPS.map((group) => {
          const fields = CONFIG_FIELDS.filter((f) => f.group === group.id)
          if (fields.length === 0) return null
          return (
            <section key={group.id} className="rounded-[var(--radius-card)] border border-border bg-white p-5">
              <h2 className="text-lg font-semibold mb-4">{group.label}</h2>
              <div className="space-y-4">
                {fields.map((field) => (
                  <div key={field.key}>
                    <label className="block text-sm font-medium mb-1">{field.label}</label>
                    <div className="flex gap-2">
                      {field.type === 'color' ? (
                        <>
                          <input
                            type="color"
                            value={config[field.key] || '#000000'}
                            onChange={(e) => setConfig({ ...config, [field.key]: e.target.value })}
                            className="h-10 w-14 rounded border border-border cursor-pointer"
                          />
                          <input
                            type="text"
                            value={config[field.key] || ''}
                            onChange={(e) => setConfig({ ...config, [field.key]: e.target.value })}
                            className="flex-1 rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-accent"
                          />
                        </>
                      ) : (
                        <input
                          type={field.type}
                          value={config[field.key] || ''}
                          onChange={(e) => setConfig({ ...config, [field.key]: e.target.value })}
                          className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                        />
                      )}
                    </div>
                    {field.help && <p className="text-xs text-muted mt-1">{field.help}</p>}
                  </div>
                ))}
              </div>
            </section>
          )
        })}
      </div>

      <div className="mt-6 flex items-center gap-3">
        <button
          onClick={save}
          disabled={saving}
          className="rounded-[var(--radius-button)] bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover transition-colors disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Configuration'}
        </button>
        {saved && <span className="text-sm text-success font-medium">Saved successfully!</span>}
      </div>
    </div>
  )
}
