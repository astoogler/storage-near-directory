'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface FAQ {
  id?: string
  question: string
  answer: string
  display_order: number
}

export default function AdminFAQsPage() {
  const [faqs, setFaqs] = useState<FAQ[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => { load() }, [])

  async function load() {
    const supabase = createClient()
    const { data } = await supabase
      .from('homepage_faqs')
      .select('*')
      .order('display_order')
    setFaqs((data as FAQ[]) || [])
    setLoading(false)
  }

  function addFAQ() {
    setFaqs([...faqs, { question: '', answer: '', display_order: faqs.length }])
  }

  function updateFAQ(index: number, field: keyof FAQ, value: string | number) {
    const updated = [...faqs]
    updated[index] = { ...updated[index], [field]: value }
    setFaqs(updated)
  }

  function removeFAQ(index: number) {
    setFaqs(faqs.filter((_, i) => i !== index))
  }

  function moveFAQ(index: number, direction: -1 | 1) {
    const newIndex = index + direction
    if (newIndex < 0 || newIndex >= faqs.length) return
    const updated = [...faqs]
    ;[updated[index], updated[newIndex]] = [updated[newIndex], updated[index]]
    setFaqs(updated.map((f, i) => ({ ...f, display_order: i })))
  }

  async function save() {
    setSaving(true)
    setSaved(false)
    const supabase = createClient()

    // Delete all existing, then insert fresh (simple approach for small dataset)
    await supabase.from('homepage_faqs').delete().neq('id', '00000000-0000-0000-0000-000000000000')

    if (faqs.length > 0) {
      const toInsert = faqs
        .filter((f) => f.question.trim() && f.answer.trim())
        .map((f, i) => ({
          question: f.question.trim(),
          answer: f.answer.trim(),
          display_order: i,
        }))
      if (toInsert.length > 0) {
        await supabase.from('homepage_faqs').insert(toInsert)
      }
    }

    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
    load()
  }

  if (loading) return <p className="text-muted">Loading...</p>

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Homepage FAQs</h1>
        <button
          onClick={addFAQ}
          className="rounded-[var(--radius-button)] bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover transition-colors"
        >
          + Add FAQ
        </button>
      </div>

      <p className="text-sm text-muted mb-6">
        These FAQs appear on the homepage. They help rank for informational queries related to your vertical (e.g. &quot;how much does botox cost&quot;). Google also displays them as rich results.
      </p>

      {faqs.length === 0 ? (
        <div className="text-center py-12 rounded-[var(--radius-card)] border border-border bg-white">
          <p className="text-muted mb-4">No FAQs yet. Add your first one to boost homepage SEO.</p>
          <button
            onClick={addFAQ}
            className="text-accent hover:text-accent-hover font-medium text-sm"
          >
            + Add FAQ
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {faqs.map((faq, i) => (
            <div key={faq.id || `new-${i}`} className="rounded-[var(--radius-card)] border border-border bg-white p-5">
              <div className="flex items-start justify-between gap-3 mb-3">
                <span className="text-xs font-medium text-muted bg-surface rounded-full px-2 py-0.5">
                  #{i + 1}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => moveFAQ(i, -1)}
                    disabled={i === 0}
                    className="p-1 text-muted hover:text-navy-dark disabled:opacity-30 transition-colors"
                    title="Move up"
                  >
                    ↑
                  </button>
                  <button
                    onClick={() => moveFAQ(i, 1)}
                    disabled={i === faqs.length - 1}
                    className="p-1 text-muted hover:text-navy-dark disabled:opacity-30 transition-colors"
                    title="Move down"
                  >
                    ↓
                  </button>
                  <button
                    onClick={() => removeFAQ(i)}
                    className="p-1 text-red-500 hover:text-red-700 transition-colors ml-2"
                    title="Remove"
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Question</label>
                  <input
                    type="text"
                    value={faq.question}
                    onChange={(e) => updateFAQ(i, 'question', e.target.value)}
                    placeholder="e.g. How much does botox cost?"
                    className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Answer</label>
                  <textarea
                    value={faq.answer}
                    onChange={(e) => updateFAQ(i, 'answer', e.target.value)}
                    placeholder="Write a helpful, keyword-rich answer..."
                    rows={3}
                    className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent resize-none"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {faqs.length > 0 && (
        <div className="mt-6 flex items-center gap-3">
          <button
            onClick={save}
            disabled={saving}
            className="rounded-[var(--radius-button)] bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save FAQs'}
          </button>
          {saved && <span className="text-sm text-green-600 font-medium">Saved!</span>}
        </div>
      )}
    </div>
  )
}
