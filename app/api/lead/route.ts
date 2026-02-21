import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod/v4'
import { createAdminClient } from '@/lib/supabase/admin'
import { fireWebhook } from '@/lib/webhook'
import { sendLeadNotification } from '@/lib/email'

const LeadSchema = z.object({
  business_id: z.string().uuid(),
  name: z.string().min(1),
  email: z.email(),
  phone: z.string().optional(),
  message: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = LeadSchema.parse(body)

    const supabase = createAdminClient()

    // 1. Get business details for webhook payload and email
    const { data: business } = await supabase
      .from('businesses')
      .select('*, category:categories(name, slug), city:cities(name, state, state_abbr, slug)')
      .eq('id', parsed.business_id)
      .single()

    if (!business) {
      return NextResponse.json({ error: 'Business not found' }, { status: 404 })
    }

    const category = business.category as unknown as { name: string; slug: string }
    const city = business.city as unknown as { name: string; state: string; state_abbr: string; slug: string }

    // 2. Insert lead into database
    const { data: lead, error: insertError } = await supabase
      .from('leads')
      .insert({
        business_id: parsed.business_id,
        name: parsed.name,
        email: parsed.email,
        phone: parsed.phone || null,
        message: parsed.message || null,
      })
      .select('id')
      .single()

    if (insertError || !lead) {
      return NextResponse.json({ error: 'Failed to save lead' }, { status: 500 })
    }

    // 3. Get site config for global webhook URL and email settings
    const { data: configRows } = await supabase
      .from('site_config')
      .select('key, value')
      .in('key', ['ghl_webhook_url', 'admin_notification_email', 'resend_from_email'])

    const config: Record<string, string> = {}
    for (const row of configRows || []) config[row.key] = row.value

    // Split name into first/last for webhook
    const nameParts = parsed.name.trim().split(/\s+/)
    const firstName = nameParts[0] || ''
    const lastName = nameParts.slice(1).join(' ') || ''

    // 4. Send email notification to admin (non-blocking)
    const adminEmail = config.admin_notification_email
    if (adminEmail) {
      sendLeadNotification(adminEmail, config.resend_from_email, {
        leadName: parsed.name,
        leadEmail: parsed.email,
        leadPhone: parsed.phone || null,
        leadMessage: parsed.message || null,
        businessName: business.name,
        businessCategory: category.name,
        businessCity: city.name,
        businessState: city.state_abbr,
      }).catch(() => {}) // Don't block on email failure
    }

    // 5. Send email to business owner if lead_notifications is enabled
    if (business.lead_notifications && business.owner_email) {
      sendLeadNotification(business.owner_email, config.resend_from_email, {
        leadName: parsed.name,
        leadEmail: parsed.email,
        leadPhone: parsed.phone || null,
        leadMessage: parsed.message || null,
        businessName: business.name,
        businessCategory: category.name,
        businessCity: city.name,
        businessState: city.state_abbr,
      }).catch(() => {})
    }

    // 6. Fire webhook (business-level override, else global)
    const webhookUrl = business.ghl_webhook_url || config.ghl_webhook_url
    if (webhookUrl) {
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || ''
      const sourceUrl = `${siteUrl}/${category.slug}/${city.slug}/${business.slug}`

      // Non-blocking — webhook failure doesn't affect lead submission
      fireWebhook(lead.id, webhookUrl, {
        first_name: firstName,
        last_name: lastName,
        email: parsed.email,
        phone: parsed.phone || '',
        message: parsed.message || '',
        source: sourceUrl,
        business_name: business.name,
        business_category: category.name,
        business_city: city.name,
        business_state: city.state_abbr,
        tags: ['directory-lead', category.slug, city.slug],
        timestamp: new Date().toISOString(),
      }).catch(() => {})
    }

    return NextResponse.json({ success: true, lead_id: lead.id })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: err.issues }, { status: 400 })
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
