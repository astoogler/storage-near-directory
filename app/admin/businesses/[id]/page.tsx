'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Business, Category, City } from '@/lib/types'

const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
const DAY_LABELS: Record<string, string> = {
  mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday',
  thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday',
}

const emptyHours = Object.fromEntries(
  DAY_KEYS.map((d) => [d, { open: '09:00', close: '17:00', closed: false }])
)

export default function EditBusinessPage() {
  const params = useParams()
  const router = useRouter()
  const isNew = params.id === 'new'
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])
  const [cities, setCities] = useState<City[]>([])
  const [form, setForm] = useState({
    name: '', slug: '', tagline: '', category_id: '', city_id: '',
    address: '', lat: '', lng: '', phone: '', website: '', owner_email: '',
    price_range: '', description: '', services: '',
    photos: '', rating: '', review_count: '0',
    is_featured: false, is_verified: false, is_sponsored: false,
    lead_notifications: false, ghl_webhook_url: '',
    meta_title: '', meta_description: '',
    hours: emptyHours as Record<string, { open: string; close: string; closed: boolean }>,
  })

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    const supabase = createClient()
    const [{ data: cats }, { data: cts }] = await Promise.all([
      supabase.from('categories').select('*').order('display_order'),
      supabase.from('cities').select('*').order('name'),
    ])
    setCategories((cats as Category[]) || [])
    setCities((cts as City[]) || [])

    if (!isNew) {
      const { data: biz } = await supabase
        .from('businesses')
        .select('*')
        .eq('id', params.id)
        .single()

      if (biz) {
        const b = biz as Business
        setForm({
          name: b.name || '',
          slug: b.slug || '',
          tagline: b.tagline || '',
          category_id: b.category_id || '',
          city_id: b.city_id || '',
          address: b.address || '',
          lat: b.lat?.toString() || '',
          lng: b.lng?.toString() || '',
          phone: b.phone || '',
          website: b.website || '',
          owner_email: b.owner_email || '',
          price_range: b.price_range?.toString() || '',
          description: b.description || '',
          services: (b.services || []).join(', '),
          photos: JSON.stringify(b.photos || []),
          rating: b.rating?.toString() || '',
          review_count: b.review_count?.toString() || '0',
          is_featured: b.is_featured,
          is_verified: b.is_verified,
          is_sponsored: b.is_sponsored,
          lead_notifications: b.lead_notifications,
          ghl_webhook_url: b.ghl_webhook_url || '',
          meta_title: b.meta_title || '',
          meta_description: b.meta_description || '',
          hours: (b.hours as Record<string, { open: string; close: string; closed: boolean }>) || emptyHours,
        })
      }
    }
    setLoading(false)
  }

  function updateField(field: string, value: string | boolean) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  function updateHour(day: string, field: string, value: string | boolean) {
    setForm((prev) => ({
      ...prev,
      hours: {
        ...prev.hours,
        [day]: { ...prev.hours[day], [field]: value },
      },
    }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)

    const supabase = createClient()

    let photosArray = []
    try {
      photosArray = JSON.parse(form.photos || '[]')
    } catch {
      photosArray = []
    }

    const payload = {
      name: form.name,
      slug: form.slug || form.name.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-'),
      tagline: form.tagline || null,
      category_id: form.category_id,
      city_id: form.city_id,
      address: form.address || null,
      lat: form.lat ? parseFloat(form.lat) : null,
      lng: form.lng ? parseFloat(form.lng) : null,
      phone: form.phone || null,
      website: form.website || null,
      owner_email: form.owner_email || null,
      price_range: form.price_range ? parseInt(form.price_range) : null,
      description: form.description || null,
      services: form.services ? form.services.split(',').map((s) => s.trim()).filter(Boolean) : [],
      photos: photosArray,
      rating: form.rating ? parseFloat(form.rating) : null,
      review_count: parseInt(form.review_count) || 0,
      is_featured: form.is_featured,
      is_verified: form.is_verified,
      is_sponsored: form.is_sponsored,
      lead_notifications: form.lead_notifications,
      ghl_webhook_url: form.ghl_webhook_url || null,
      meta_title: form.meta_title || null,
      meta_description: form.meta_description || null,
      hours: form.hours,
    }

    if (isNew) {
      await supabase.from('businesses').insert(payload)
    } else {
      await supabase.from('businesses').update(payload).eq('id', params.id)
    }

    setSaving(false)
    router.push('/admin/businesses')
  }

  if (loading) return <p className="text-muted">Loading...</p>

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">
        {isNew ? 'Add Business' : `Edit: ${form.name}`}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
        {/* Basic Info */}
        <fieldset className="space-y-4">
          <legend className="text-lg font-semibold mb-2">Basic Information</legend>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Business Name *</label>
              <input type="text" value={form.name} onChange={(e) => updateField('name', e.target.value)} required
                className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">URL Slug</label>
              <input type="text" value={form.slug} onChange={(e) => updateField('slug', e.target.value)}
                placeholder="auto-generated from name"
                className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Tagline</label>
            <input type="text" value={form.tagline} onChange={(e) => updateField('tagline', e.target.value)}
              className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Category *</label>
              <select value={form.category_id} onChange={(e) => updateField('category_id', e.target.value)} required
                className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent">
                <option value="">Select category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">City *</label>
              <select value={form.city_id} onChange={(e) => updateField('city_id', e.target.value)} required
                className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent">
                <option value="">Select city</option>
                {cities.map((c) => <option key={c.id} value={c.id}>{c.name}, {c.state_abbr}</option>)}
              </select>
            </div>
          </div>
        </fieldset>

        {/* Contact & Location */}
        <fieldset className="space-y-4">
          <legend className="text-lg font-semibold mb-2">Contact &amp; Location</legend>
          <div>
            <label className="block text-sm font-medium mb-1">Address</label>
            <input type="text" value={form.address} onChange={(e) => updateField('address', e.target.value)}
              className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Phone</label>
              <input type="tel" value={form.phone} onChange={(e) => updateField('phone', e.target.value)}
                className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Website</label>
              <input type="url" value={form.website} onChange={(e) => updateField('website', e.target.value)}
                className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Latitude</label>
              <input type="text" value={form.lat} onChange={(e) => updateField('lat', e.target.value)}
                className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Longitude</label>
              <input type="text" value={form.lng} onChange={(e) => updateField('lng', e.target.value)}
                className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
            </div>
          </div>
        </fieldset>

        {/* Details */}
        <fieldset className="space-y-4">
          <legend className="text-lg font-semibold mb-2">Details</legend>
          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea value={form.description} onChange={(e) => updateField('description', e.target.value)} rows={4}
              className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent resize-none" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Services (comma separated)</label>
            <input type="text" value={form.services} onChange={(e) => updateField('services', e.target.value)}
              placeholder="Service 1, Service 2, Service 3"
              className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Price Range (1-4)</label>
              <select value={form.price_range} onChange={(e) => updateField('price_range', e.target.value)}
                className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent">
                <option value="">None</option>
                <option value="1">$ (Budget)</option>
                <option value="2">$$ (Moderate)</option>
                <option value="3">$$$ (Upscale)</option>
                <option value="4">$$$$ (Premium)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Rating (0-5)</label>
              <input type="number" step="0.1" min="0" max="5" value={form.rating} onChange={(e) => updateField('rating', e.target.value)}
                className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Review Count</label>
              <input type="number" min="0" value={form.review_count} onChange={(e) => updateField('review_count', e.target.value)}
                className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Photos (JSON array)</label>
            <textarea value={form.photos} onChange={(e) => updateField('photos', e.target.value)} rows={3}
              placeholder='[{"url": "https://...", "alt": "Photo description", "is_primary": true}]'
              className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-accent resize-none" />
          </div>
        </fieldset>

        {/* Hours */}
        <fieldset className="space-y-3">
          <legend className="text-lg font-semibold mb-2">Business Hours</legend>
          {DAY_KEYS.map((day) => (
            <div key={day} className="flex items-center gap-3">
              <span className="w-24 text-sm font-medium">{DAY_LABELS[day]}</span>
              <label className="flex items-center gap-1.5 text-sm">
                <input
                  type="checkbox"
                  checked={form.hours[day]?.closed || false}
                  onChange={(e) => updateHour(day, 'closed', e.target.checked)}
                />
                Closed
              </label>
              {!form.hours[day]?.closed && (
                <>
                  <input
                    type="time"
                    value={form.hours[day]?.open || '09:00'}
                    onChange={(e) => updateHour(day, 'open', e.target.value)}
                    className="rounded border border-border px-2 py-1 text-sm"
                  />
                  <span className="text-sm text-muted">to</span>
                  <input
                    type="time"
                    value={form.hours[day]?.close || '17:00'}
                    onChange={(e) => updateHour(day, 'close', e.target.value)}
                    className="rounded border border-border px-2 py-1 text-sm"
                  />
                </>
              )}
            </div>
          ))}
        </fieldset>

        {/* Toggles */}
        <fieldset className="space-y-3">
          <legend className="text-lg font-semibold mb-2">Status Flags</legend>
          {[
            { field: 'is_featured', label: 'Featured (appears in featured section)' },
            { field: 'is_verified', label: 'Verified (shows verified badge)' },
            { field: 'is_sponsored', label: 'Sponsored (pinned to top of listings)' },
            { field: 'lead_notifications', label: 'Send lead notifications to owner email' },
          ].map(({ field, label }) => (
            <label key={field} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form[field as keyof typeof form] as boolean}
                onChange={(e) => updateField(field, e.target.checked)}
              />
              {label}
            </label>
          ))}
        </fieldset>

        {/* Webhook & Email */}
        <fieldset className="space-y-4">
          <legend className="text-lg font-semibold mb-2">Integrations</legend>
          <div>
            <label className="block text-sm font-medium mb-1">Owner Email (for notifications, not public)</label>
            <input type="email" value={form.owner_email} onChange={(e) => updateField('owner_email', e.target.value)}
              className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Custom Webhook URL (optional)</label>
            <input type="url" value={form.ghl_webhook_url} onChange={(e) => updateField('ghl_webhook_url', e.target.value)}
              placeholder="Override the global webhook for this business"
              className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
            <p className="text-xs text-muted mt-1">Use this to route leads to a specific GHL sub-account.</p>
          </div>
        </fieldset>

        {/* SEO */}
        <fieldset className="space-y-4">
          <legend className="text-lg font-semibold mb-2">SEO</legend>
          <div>
            <label className="block text-sm font-medium mb-1">Meta Title</label>
            <input type="text" value={form.meta_title} onChange={(e) => updateField('meta_title', e.target.value)}
              placeholder="Auto-generated if empty"
              className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Meta Description</label>
            <textarea value={form.meta_description} onChange={(e) => updateField('meta_description', e.target.value)} rows={2}
              placeholder="Auto-generated if empty"
              className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent resize-none" />
          </div>
        </fieldset>

        {/* Submit */}
        <div className="flex gap-3 pt-4">
          <button
            type="submit"
            disabled={saving}
            className="rounded-[var(--radius-button)] bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving...' : isNew ? 'Create Business' : 'Save Changes'}
          </button>
          <button
            type="button"
            onClick={() => router.push('/admin/businesses')}
            className="rounded-[var(--radius-button)] border border-border px-6 py-2.5 text-sm font-medium hover:bg-surface transition-colors"
          >
            Cancel
          </button>
          {!isNew && form.slug && (
            <a
              href={`/${form.category_id}/${form.city_id}/${form.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-[var(--radius-button)] border border-border px-6 py-2.5 text-sm font-medium text-accent hover:bg-surface transition-colors"
            >
              Preview
            </a>
          )}
        </div>
      </form>
    </div>
  )
}
