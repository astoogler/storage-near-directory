import { Resend } from 'resend'

function getResend() {
  const key = process.env.RESEND_API_KEY
  if (!key) throw new Error('RESEND_API_KEY not configured')
  return new Resend(key)
}

interface LeadNotificationData {
  leadName: string
  leadEmail: string
  leadPhone: string | null
  leadMessage: string | null
  businessName: string
  businessCategory: string
  businessCity: string
  businessState: string
}

export async function sendLeadNotification(
  toEmail: string,
  fromEmail: string,
  data: LeadNotificationData
) {
  try {
    await getResend().emails.send({
      from: fromEmail || 'notifications@resend.dev',
      to: toEmail,
      subject: `New Lead: ${data.businessName} — ${data.leadName}`,
      html: `
        <h2>New Lead Received</h2>
        <p><strong>Business:</strong> ${data.businessName}</p>
        <p><strong>Category:</strong> ${data.businessCategory}</p>
        <p><strong>Location:</strong> ${data.businessCity}, ${data.businessState}</p>
        <hr />
        <p><strong>Name:</strong> ${data.leadName}</p>
        <p><strong>Email:</strong> ${data.leadEmail}</p>
        <p><strong>Phone:</strong> ${data.leadPhone || 'Not provided'}</p>
        <p><strong>Message:</strong> ${data.leadMessage || 'No message'}</p>
        <hr />
        <p><em>This notification was sent automatically by your directory site.</em></p>
      `,
    })
    return { success: true }
  } catch (err) {
    console.error('Email send failed:', err)
    return { success: false, error: err instanceof Error ? err.message : 'Unknown error' }
  }
}
