'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { City } from '@/lib/types'

export default function AdminCitiesPage() {
  const [cities, setCities] = useState<City[]>([])
  const [editing, setEditing] = useState<string | null>(null)
  const [form, setForm] = useState({ name: '', slug: '', state: '', state_abbr: '', lat: '', lng: '', population: '', intro_copy: '', neighborhoods: '', meta_title: '', meta_description: '' })
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])

  async function load() {
    const supabase = createClient()
    const { data } = await supabase.from('cities').select('*').order('name')
    setCities((data as City[]) || [])
    setLoading(false)
  }

  function startEdit(city?: City) {
    if (city) {
      setEditing(city.id)
      setForm({
        name: city.name, slug: city.slug, state: city.state, state_abbr: city.state_abbr,
        lat: city.lat?.toString() || '', lng: city.lng?.toString() || '',
        population: city.population?.toString() || '',
        intro_copy: city.intro_copy || '',
        neighborhoods: (city.neighborhoods || []).join(', '),
        meta_title: city.meta_title || '', meta_description: city.meta_description || '',
      })
    } else {
      setEditing('new')
      setForm({ name: '', slug: '', state: '', state_abbr: '', lat: '', lng: '', population: '', intro_copy: '', neighborhoods: '', meta_title: '', meta_description: '' })
    }
  }

  async function save() {
    const supabase = createClient()
    const payload = {
      name: form.name,
      slug: form.slug || form.name.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-'),
      state: form.state,
      state_abbr: form.state_abbr.toUpperCase(),
      lat: form.lat ? parseFloat(form.lat) : null,
      lng: form.lng ? parseFloat(form.lng) : null,
      population: form.population ? parseInt(form.population) : null,
      intro_copy: form.intro_copy || null,
      neighborhoods: form.neighborhoods ? form.neighborhoods.split(',').map((n) => n.trim()).filter(Boolean) : [],
      meta_title: form.meta_title || null,
      meta_description: form.meta_description || null,
    }

    if (editing === 'new') {
      await supabase.from('cities').insert(payload)
    } else {
      await supabase.from('cities').update(payload).eq('id', editing)
    }
    setEditing(null)
    load()
  }

  async function remove(id: string) {
    if (!confirm('Delete this city?')) return
    const supabase = createClient()
    await supabase.from('cities').delete().eq('id', id)
    load()
  }

  if (loading) return <p className="text-muted">Loading...</p>

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Cities</h1>
        <button onClick={() => startEdit()} className="rounded-[var(--radius-button)] bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors">
          Add City
        </button>
      </div>

      {editing && (
        <div className="rounded-[var(--radius-card)] border border-border bg-white p-5 mb-6 space-y-4 max-w-lg">
          <h2 className="font-semibold">{editing === 'new' ? 'New City' : 'Edit City'}</h2>
          <div className="grid grid-cols-2 gap-3">
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="City Name" className="rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
            <input type="text" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="Slug" className="rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
            <input type="text" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="State (full name)" className="rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
            <input type="text" value={form.state_abbr} onChange={(e) => setForm({ ...form, state_abbr: e.target.value })} placeholder="State Abbr (FL)" maxLength={2} className="rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
            <input type="text" value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} placeholder="Latitude" className="rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
            <input type="text" value={form.lng} onChange={(e) => setForm({ ...form, lng: e.target.value })} placeholder="Longitude" className="rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
          </div>
          <input type="number" value={form.population} onChange={(e) => setForm({ ...form, population: e.target.value })} placeholder="Population" className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
          <textarea value={form.intro_copy} onChange={(e) => setForm({ ...form, intro_copy: e.target.value })} placeholder="City intro paragraph (for SEO)" rows={3} className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent resize-none" />
          <input type="text" value={form.neighborhoods} onChange={(e) => setForm({ ...form, neighborhoods: e.target.value })} placeholder="Neighborhoods (comma separated)" className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
          <input type="text" value={form.meta_title} onChange={(e) => setForm({ ...form, meta_title: e.target.value })} placeholder="Meta Title" className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
          <input type="text" value={form.meta_description} onChange={(e) => setForm({ ...form, meta_description: e.target.value })} placeholder="Meta Description" className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
          <div className="flex gap-2">
            <button onClick={save} className="rounded-[var(--radius-button)] bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover">Save</button>
            <button onClick={() => setEditing(null)} className="rounded-[var(--radius-button)] border border-border px-4 py-2 text-sm font-medium hover:bg-surface">Cancel</button>
          </div>
        </div>
      )}

      <div className="rounded-[var(--radius-card)] border border-border bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-surface">
              <th className="text-left px-4 py-3 font-medium text-muted">Name</th>
              <th className="text-left px-4 py-3 font-medium text-muted">State</th>
              <th className="text-left px-4 py-3 font-medium text-muted">Population</th>
              <th className="text-right px-4 py-3 font-medium text-muted">Actions</th>
            </tr>
          </thead>
          <tbody>
            {cities.map((city) => (
              <tr key={city.id} className="border-b border-border last:border-0 hover:bg-surface">
                <td className="px-4 py-3 font-medium">{city.name}</td>
                <td className="px-4 py-3 text-muted">{city.state_abbr}</td>
                <td className="px-4 py-3 text-muted">{city.population?.toLocaleString() || '—'}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => startEdit(city)} className="text-accent hover:text-accent-hover text-sm font-medium mr-3">Edit</button>
                  <button onClick={() => remove(city.id)} className="text-error hover:text-red-700 text-sm font-medium">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
