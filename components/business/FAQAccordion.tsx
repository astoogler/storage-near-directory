'use client'

import { useState } from 'react'

interface FAQ {
  question: string
  answer: string
}

export function FAQAccordion({ faqs }: { faqs: FAQ[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  return (
    <div className="divide-y divide-border rounded-[var(--radius-card)] border border-border overflow-hidden">
      {faqs.map((faq, i) => (
        <div key={i}>
          <button
            onClick={() => setOpenIndex(openIndex === i ? null : i)}
            className="flex w-full items-center justify-between px-5 py-4 text-left hover:bg-surface/50 transition-colors"
            aria-expanded={openIndex === i}
          >
            <span className="font-semibold text-[15px] pr-4">{faq.question}</span>
            <svg
              className={`h-5 w-5 shrink-0 text-muted transition-transform duration-200 ${
                openIndex === i ? 'rotate-180' : ''
              }`}
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          <div
            className={`overflow-hidden transition-all duration-200 ${
              openIndex === i ? 'max-h-96' : 'max-h-0'
            }`}
          >
            <p className="px-5 pb-4 text-[15px] text-muted leading-relaxed">{faq.answer}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
