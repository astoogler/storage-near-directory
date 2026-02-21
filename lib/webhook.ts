import { createAdminClient } from '@/lib/supabase/admin'

interface WebhookPayload {
  first_name: string
  last_name: string
  email: string
  phone: string
  message: string
  source: string
  business_name: string
  business_category: string
  business_city: string
  business_state: string
  tags: string[]
  timestamp: string
}

export async function fireWebhook(
  leadId: string,
  webhookUrl: string,
  payload: WebhookPayload
): Promise<{ success: boolean; error?: string }> {
  const supabase = createAdminClient()

  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 5000)

    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    clearTimeout(timeoutId)

    const status = res.ok ? 'success' : 'failed'
    const errorMessage = res.ok ? null : `HTTP ${res.status}`

    await supabase.from('webhook_log').insert({
      lead_id: leadId,
      webhook_url: webhookUrl,
      status,
      error_message: errorMessage,
      payload,
    })

    return { success: res.ok, error: errorMessage || undefined }
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error'

    await supabase.from('webhook_log').insert({
      lead_id: leadId,
      webhook_url: webhookUrl,
      status: 'failed',
      error_message: errorMessage,
      payload,
    })

    return { success: false, error: errorMessage }
  }
}
