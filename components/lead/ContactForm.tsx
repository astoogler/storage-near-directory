'use client'

import { useState, type FormEvent } from 'react'

interface ContactFormProps {
  businessId: string
  businessName: string
}

export function ContactForm({ businessId, businessName }: ContactFormProps) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setStatus('loading')
    setErrorMsg('')

    const form = e.currentTarget
    const data = {
      business_id: businessId,
      name: (form.elements.namedItem('name') as HTMLInputElement).value,
      email: (form.elements.namedItem('email') as HTMLInputElement).value,
      phone: (form.elements.namedItem('phone') as HTMLInputElement).value || undefined,
      message: (form.elements.namedItem('message') as HTMLTextAreaElement).value || undefined,
    }

    try {
      const res = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        throw new Error(json.error || 'Something went wrong')
      }
      setStatus('success')
      form.reset()
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong')
      setStatus('error')
    }
  }

  if (status === 'success') {
    return (
      <div className="rounded-[var(--radius-card)] border border-green-200 bg-green-50 p-5 text-center">
        <svg className="mx-auto mb-2 h-8 w-8 text-green-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="font-semibold text-green-800">Request Sent!</p>
        <p className="text-sm text-green-700 mt-1">{businessName} will be in touch soon.</p>
      </div>
    )
  }

  return (
    <form id="contact-form" onSubmit={handleSubmit} className="space-y-3">
      <input type="hidden" name="business_id" value={businessId} />
      <input
        type="text"
        name="name"
        placeholder="Full Name"
        required
        className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2.5 text-sm placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent min-h-[44px]"
      />
      <input
        type="email"
        name="email"
        placeholder="Email Address"
        required
        className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2.5 text-sm placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent min-h-[44px]"
      />
      <input
        type="tel"
        name="phone"
        placeholder="Phone Number"
        className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2.5 text-sm placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent min-h-[44px]"
      />
      <textarea
        name="message"
        placeholder="Message (optional)"
        rows={3}
        className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2.5 text-sm placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent resize-none"
      />
      <button
        type="submit"
        disabled={status === 'loading'}
        className="w-full rounded-[var(--radius-button)] bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent/90 transition-colors min-h-[44px] disabled:opacity-60"
      >
        {status === 'loading' ? 'Sending...' : 'Check Availability'}
      </button>
      {status === 'error' && (
        <p className="text-sm text-red-600">{errorMsg}</p>
      )}
    </form>
  )
}
