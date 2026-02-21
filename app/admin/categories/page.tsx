'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Category } from '@/lib/types'

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [editing, setEditing] = useState<string | null>(null)
  const [form, setForm] = useState({ name: '', slug: '', description: '', long_description: '', icon: '', display_order: '0', meta_title: '', meta_description: '' })
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])

  async function load() {
    const supabase = createClient()
    const { data } = await supabase.from('categories').select('*').order('display_order')
    setCategories((data as Category[]) || [])
    setLoading(false)
  }

  function startEdit(cat?: Category) {
    if (cat) {
      setEditing(cat.id)
      setForm({
        name: cat.name, slug: cat.slug, description: cat.description || '',
        long_description: cat.long_description || '', icon: cat.icon || '',
        display_order: cat.display_order.toString(),
        meta_title: cat.meta_title || '', meta_description: cat.meta_description || '',
      })
    } else {
      setEditing('new')
      setForm({ name: '', slug: '', description: '', long_description: '', icon: '', display_order: '0', meta_title: '', meta_description: '' })
    }
  }

  async function save() {
    const supabase = createClient()
    const payload = {
      name: form.name,
      slug: form.slug || form.name.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-'),
      description: form.description || null,
      long_description: form.long_description || null,
      icon: form.icon || null,
      display_order: parseInt(form.display_order) || 0,
      meta_title: form.meta_title || null,
      meta_description: form.meta_description || null,
    }

    if (editing === 'new') {
      await supabase.from('categories').insert(payload)
    } else {
      await supabase.from('categories').update(payload).eq('id', editing)
    }
    setEditing(null)
    load()
  }

  async function remove(id: string) {
    if (!confirm('Delete this category? Businesses in this category will need to be reassigned.')) return
    const supabase = createClient()
    await supabase.from('categories').delete().eq('id', id)
    load()
  }

  if (loading) return <p className="text-muted">Loading...</p>

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Categories</h1>
        <button onClick={() => startEdit()} className="rounded-[var(--radius-button)] bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors">
          Add Category
        </button>
      </div>

      {editing && (
        <div className="rounded-[var(--radius-card)] border border-border bg-white p-5 mb-6 space-y-4 max-w-lg">
          <h2 className="font-semibold">{editing === 'new' ? 'New Category' : 'Edit Category'}</h2>
          <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Category Name" className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
          <input type="text" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="Slug (auto-generated)" className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
          <input type="text" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} placeholder="Icon (emoji or name)" className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
          <input type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Short description" className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
          <textarea value={form.long_description} onChange={(e) => setForm({ ...form, long_description: e.target.value })} placeholder="Long description (for category pages)" rows={3} className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent resize-none" />
          <input type="number" value={form.display_order} onChange={(e) => setForm({ ...form, display_order: e.target.value })} placeholder="Display Order" className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
          <input type="text" value={form.meta_title} onChange={(e) => setForm({ ...form, meta_title: e.target.value })} placeholder="Meta Title (optional)" className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
          <input type="text" value={form.meta_description} onChange={(e) => setForm({ ...form, meta_description: e.target.value })} placeholder="Meta Description (optional)" className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
          <div className="flex gap-2">
            <button onClick={save} className="rounded-[var(--radius-button)] bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors">Save</button>
            <button onClick={() => setEditing(null)} className="rounded-[var(--radius-button)] border border-border px-4 py-2 text-sm font-medium hover:bg-surface transition-colors">Cancel</button>
          </div>
        </div>
      )}

      <div className="rounded-[var(--radius-card)] border border-border bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-surface">
              <th className="text-left px-4 py-3 font-medium text-muted">Order</th>
              <th className="text-left px-4 py-3 font-medium text-muted">Icon</th>
              <th className="text-left px-4 py-3 font-medium text-muted">Name</th>
              <th className="text-left px-4 py-3 font-medium text-muted">Slug</th>
              <th className="text-right px-4 py-3 font-medium text-muted">Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((cat) => (
              <tr key={cat.id} className="border-b border-border last:border-0 hover:bg-surface">
                <td className="px-4 py-3 text-muted">{cat.display_order}</td>
                <td className="px-4 py-3">{cat.icon || '—'}</td>
                <td className="px-4 py-3 font-medium">{cat.name}</td>
                <td className="px-4 py-3 text-muted">{cat.slug}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => startEdit(cat)} className="text-accent hover:text-accent-hover text-sm font-medium mr-3">Edit</button>
                  <button onClick={() => remove(cat.id)} className="text-error hover:text-red-700 text-sm font-medium">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
