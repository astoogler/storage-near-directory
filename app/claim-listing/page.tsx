import type { Metadata } from 'next'
import { getSiteConfig } from '@/lib/config'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'

export async function generateMetadata(): Promise<Metadata> {
  const config = await getSiteConfig()
  return {
    title: `Claim Your Listing | ${config.site_name}`,
    description: `Own a business? Claim your listing on ${config.site_name} to manage your profile, respond to leads, and attract new customers.`,
  }
}

export default function ClaimListingPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs items={[{ label: 'Claim Your Listing' }]} />

      <h1 className="text-3xl md:text-4xl font-bold mb-4">Claim Your Business Listing</h1>
      <p className="text-muted mb-8">
        Are you the owner of a business listed on our directory? Claim your listing to manage
        your profile, receive leads directly, and promote your business.
      </p>

      <form className="space-y-5 max-w-lg">
        <div>
          <label htmlFor="business_name" className="block text-sm font-medium mb-1">
            Business Name
          </label>
          <input
            type="text"
            id="business_name"
            name="business_name"
            required
            className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2.5 text-sm placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent min-h-[44px]"
            placeholder="Enter your business name as listed"
          />
        </div>

        <div>
          <label htmlFor="owner_name" className="block text-sm font-medium mb-1">
            Your Full Name
          </label>
          <input
            type="text"
            id="owner_name"
            name="owner_name"
            required
            className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2.5 text-sm placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent min-h-[44px]"
          />
        </div>

        <div>
          <label htmlFor="owner_email" className="block text-sm font-medium mb-1">
            Email Address
          </label>
          <input
            type="email"
            id="owner_email"
            name="owner_email"
            required
            className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2.5 text-sm placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent min-h-[44px]"
          />
        </div>

        <div>
          <label htmlFor="owner_phone" className="block text-sm font-medium mb-1">
            Phone Number
          </label>
          <input
            type="tel"
            id="owner_phone"
            name="owner_phone"
            className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2.5 text-sm placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent min-h-[44px]"
          />
        </div>

        <div>
          <label htmlFor="message" className="block text-sm font-medium mb-1">
            How can you verify ownership?
          </label>
          <textarea
            id="message"
            name="message"
            rows={4}
            className="w-full rounded-[var(--radius-button)] border border-border px-3 py-2.5 text-sm placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent resize-none"
            placeholder="E.g., I am the owner and can verify via the business phone number or email on file."
          />
        </div>

        <button
          type="submit"
          className="rounded-[var(--radius-button)] bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover transition-colors min-h-[44px]"
        >
          Submit Claim Request
        </button>
      </form>
    </div>
  )
}
