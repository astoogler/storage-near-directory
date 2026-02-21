export interface Business {
  id: string
  slug: string
  name: string
  tagline: string | null
  category_id: string
  city_id: string
  address: string
  lat: number | null
  lng: number | null
  phone: string | null
  website: string | null
  owner_email: string | null
  hours: BusinessHours | null
  price_range: number | null
  description: string | null
  services: string[] | null
  photos: BusinessPhoto[] | null
  rating: number | null
  review_count: number
  is_featured: boolean
  is_verified: boolean
  is_sponsored: boolean
  lead_notifications: boolean
  ghl_webhook_url: string | null
  last_verified_at: string | null
  meta_title: string | null
  meta_description: string | null
  years_in_business: number | null
  created_at: string
  updated_at: string
  // Joined fields
  category?: Category
  city?: City
}

export interface BusinessHours {
  [key: string]: {
    open: string
    close: string
    closed: boolean
  }
}

export interface BusinessPhoto {
  url: string
  alt: string
  is_primary: boolean
}

export interface Category {
  id: string
  slug: string
  name: string
  description: string | null
  long_description: string | null
  icon: string | null
  meta_title: string | null
  meta_description: string | null
  display_order: number
}

export interface City {
  id: string
  slug: string
  name: string
  state: string
  state_abbr: string
  country: string
  lat: number | null
  lng: number | null
  population: number | null
  intro_copy: string | null
  neighborhoods: string[] | null
  meta_title: string | null
  meta_description: string | null
}

export interface Review {
  id: string
  business_id: string
  author_name: string
  rating: number
  body: string | null
  source: string
  created_at: string
}

export interface Lead {
  id: string
  business_id: string
  name: string
  email: string
  phone: string | null
  message: string | null
  created_at: string
  is_read: boolean
}

export interface ClaimedListing {
  id: string
  business_id: string
  owner_name: string
  owner_email: string
  owner_phone: string | null
  message: string | null
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
}

export interface WebhookLog {
  id: string
  lead_id: string
  webhook_url: string
  status: 'success' | 'failed'
  error_message: string | null
  payload: Record<string, unknown>
  attempted_at: string
}

export interface StaticPage {
  id: string
  slug: string
  title: string
  content: string
  meta_title: string | null
  meta_description: string | null
}

export interface HomepageFAQ {
  id: string
  question: string
  answer: string
  display_order: number
}

export interface SiteConfig {
  site_name: string
  tagline: string
  logo_url: string
  favicon_url: string
  primary_color: string
  accent_color: string
  background_color: string
  text_color: string
  hero_headline: string
  hero_subheadline: string
  hero_image_url: string
  ga_measurement_id: string
  contact_email: string
  footer_text: string
  primary_category: string
  trust_bar_text: string
  resend_from_email: string
  admin_notification_email: string
  ghl_webhook_url: string
  og_image_url: string
}
