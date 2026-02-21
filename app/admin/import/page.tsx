'use client'

import { useState, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'

interface CSVRow {
  [key: string]: string
}

const REQUIRED_COLUMNS = ['name', 'category_id', 'city_id']

export default function AdminImportPage() {
  const [rows, setRows] = useState<CSVRow[]>([])
  const [headers, setHeaders] = useState<string[]>([])
  const [importing, setImporting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [errors, setErrors] = useState<string[]>([])
  const [success, setSuccess] = useState(0)
  const fileRef = useRef<HTMLInputElement>(null)

  function parseCSV(text: string) {
    const lines = text.split('\n').filter((l) => l.trim())
    if (lines.length < 2) return

    const hdrs = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''))
    setHeaders(hdrs)

    const parsed = lines.slice(1).map((line) => {
      const values = line.match(/(".*?"|[^,]+)/g) || []
      const row: CSVRow = {}
      hdrs.forEach((h, i) => {
        row[h] = (values[i] || '').trim().replace(/^"|"$/g, '')
      })
      return row
    })
    setRows(parsed)
  }

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setErrors([])
    setSuccess(0)

    const reader = new FileReader()
    reader.onload = (ev) => {
      parseCSV(ev.target?.result as string)
    }
    reader.readAsText(file)
  }

  async function runImport() {
    setImporting(true)
    setErrors([])
    setSuccess(0)
    setProgress(0)

    const supabase = createClient()
    const errs: string[] = []
    let ok = 0

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      setProgress(Math.round(((i + 1) / rows.length) * 100))

      const missing = REQUIRED_COLUMNS.filter((c) => !row[c])
      if (missing.length > 0) {
        errs.push(`Row ${i + 2}: Missing required columns: ${missing.join(', ')}`)
        continue
      }

      const payload: Record<string, unknown> = {
        name: row.name,
        slug: row.slug || row.name.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-'),
        category_id: row.category_id,
        city_id: row.city_id,
      }

      // Map optional fields
      const optionalText = ['tagline', 'address', 'phone', 'website', 'owner_email', 'description', 'meta_title', 'meta_description', 'ghl_webhook_url']
      for (const f of optionalText) {
        if (row[f]) payload[f] = row[f]
      }
      if (row.lat) payload.lat = parseFloat(row.lat)
      if (row.lng) payload.lng = parseFloat(row.lng)
      if (row.price_range) payload.price_range = parseInt(row.price_range)
      if (row.rating) payload.rating = parseFloat(row.rating)
      if (row.review_count) payload.review_count = parseInt(row.review_count)
      if (row.is_featured) payload.is_featured = row.is_featured.toLowerCase() === 'true'
      if (row.is_verified) payload.is_verified = row.is_verified.toLowerCase() === 'true'
      if (row.services) payload.services = row.services.split('|').map((s) => s.trim())

      const { error } = await supabase.from('businesses').insert(payload)
      if (error) {
        errs.push(`Row ${i + 2} (${row.name}): ${error.message}`)
      } else {
        ok++
      }
    }

    setSuccess(ok)
    setErrors(errs)
    setImporting(false)
  }

  function downloadTemplate() {
    const template = 'name,slug,category_id,city_id,tagline,address,phone,website,lat,lng,price_range,rating,review_count,description,services,is_featured,is_verified\n"Example Business","example-business","category-uuid","city-uuid","A great place","123 Main St","555-1234","https://example.com","25.7617","-80.1918","2","4.5","42","Description here","Service 1|Service 2","false","false"'
    const blob = new Blob([template], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'businesses-import-template.csv'
    a.click()
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold mb-6">Import Businesses</h1>

      <div className="rounded-[var(--radius-card)] border border-border bg-white p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Upload CSV</h2>
          <button onClick={downloadTemplate} className="text-sm text-accent hover:text-accent-hover font-medium">
            Download Template
          </button>
        </div>
        <p className="text-sm text-muted mb-4">
          Required columns: <code>name</code>, <code>category_id</code>, <code>city_id</code>.
          Separate multiple services with <code>|</code>.
        </p>
        <input
          ref={fileRef}
          type="file"
          accept=".csv"
          onChange={handleFile}
          className="block w-full text-sm text-muted file:mr-4 file:rounded-[var(--radius-button)] file:border file:border-border file:bg-surface file:px-4 file:py-2 file:text-sm file:font-medium hover:file:bg-white"
        />
      </div>

      {/* Preview */}
      {rows.length > 0 && (
        <div className="rounded-[var(--radius-card)] border border-border bg-white p-5 mb-6">
          <h2 className="text-lg font-semibold mb-4">
            Preview ({rows.length} rows)
          </h2>
          <div className="overflow-x-auto mb-4">
            <table className="text-xs">
              <thead>
                <tr>
                  {headers.map((h) => (
                    <th key={h} className="px-2 py-1 text-left font-medium text-muted border-b border-border">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 5).map((row, i) => (
                  <tr key={i}>
                    {headers.map((h) => (
                      <td key={h} className="px-2 py-1 text-muted border-b border-border max-w-32 truncate">{row[h]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length > 5 && (
            <p className="text-xs text-muted mb-4">...and {rows.length - 5} more rows</p>
          )}

          <button
            onClick={runImport}
            disabled={importing}
            className="rounded-[var(--radius-button)] bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover transition-colors disabled:opacity-50"
          >
            {importing ? `Importing... ${progress}%` : `Import ${rows.length} Businesses`}
          </button>
        </div>
      )}

      {/* Progress */}
      {importing && (
        <div className="rounded-[var(--radius-card)] border border-border bg-white p-5 mb-6">
          <div className="h-2 bg-surface rounded-full overflow-hidden">
            <div className="h-full bg-accent transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="text-sm text-muted mt-2">Importing... {progress}%</p>
        </div>
      )}

      {/* Results */}
      {success > 0 && (
        <div className="rounded-[var(--radius-card)] border border-success bg-green-50 p-4 mb-4">
          <p className="text-sm font-medium text-green-800">
            Successfully imported {success} businesses.
          </p>
        </div>
      )}

      {errors.length > 0 && (
        <div className="rounded-[var(--radius-card)] border border-error bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800 mb-2">
            {errors.length} error{errors.length !== 1 ? 's' : ''}:
          </p>
          <ul className="text-xs text-red-700 space-y-1 max-h-48 overflow-y-auto">
            {errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
