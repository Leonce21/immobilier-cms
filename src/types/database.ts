/**
 * Canonical database types — matches supabase/migrations/20261126000000_consolidated_upgrade.sql
 */
export type PropertyRow = {
  id: string
  title: string
  slug: string
  description: string
  price: number
  deposit: number | null
  type: string
  category: string
  city: string
  neighborhood: string
  address: string
  maps_url: string
  bedrooms: number
  bathrooms: number
  surface: number
  status: string
  visibility: 'PUBLIC' | 'HIDDEN' | 'ARCHIVED'
  availability_date: string | null
  status_note: string | null
  status_updated_at: string | null
  featured: boolean
  images: string[]
  created_at: string
  updated_at: string
}

export type NewsRow = {
  id: string
  title: string
  slug: string
  excerpt: string
  content: string
  image_path: string
  published: boolean
  created_at: string
  updated_at: string
}

export type PropertyRequestRow = {
  id: string
  property_id: string | null
  name: string
  email: string
  phone: string
  message: string
  status: string
  created_at: string
}

export type ContactMessageRow = {
  id: string
  name: string
  email: string
  phone: string | null
  subject: string
  message: string
  read_at: string | null
  replied_at: string | null
  reply_body: string | null
  created_at: string
}

export type PropertyStatusHistoryRow = {
  id: string
  property_id: string
  from_status: string | null
  to_status: string
  note: string | null
  changed_by: string | null
  created_at: string
}

export type AvailabilityAlertRow = {
  id: string
  property_id: string
  email: string
  notified_at: string | null
  created_at: string
}

export type PropertyCategoryRow = {
  id: string
  value: string
  label: string
  description: string | null
  icon: string | null
  sort_order: number
  active: boolean
  created_at: string
  updated_at: string
}

export type PropertyTypeRow = {
  id: string
  value: string
  label: string
  description: string | null
  icon: string | null
  sort_order: number
  active: boolean
  created_at: string
  updated_at: string
}

export type CityRow = {
  id: string
  value: string
  label: string
  region: string | null
  sort_order: number
  active: boolean
  created_at: string
  updated_at: string
}

export type PriceRangeRow = {
  id: string
  label: string
  min_amount: number
  max_amount: number | null
  currency: string
  sort_order: number
  active: boolean
  created_at: string
  updated_at: string
}

export type SiteSettingsRow = {
  id: boolean
  contact_name: string
  contact_email: string
  contact_phone: string
  contact_address: string
  contact_whatsapp: string
  logo_path: string
  notification_email: string
  notification_whatsapp: string
  email_notifications_enabled: boolean
  whatsapp_notifications_enabled: boolean
  social_facebook: string
  social_instagram: string
  social_twitter: string
  social_linkedin: string
  social_youtube: string
  social_tiktok: string
  updated_at: string
}

type Table<Row, Insert, Update = Partial<Insert>, Relationships = []> = {
  Row: Row
  Insert: Insert
  Update: Update
  Relationships: Relationships
}

type PropertyInsert = Omit<
  PropertyRow,
  'id' | 'created_at' | 'updated_at' | 'visibility' | 'availability_date' | 'status_note' | 'status_updated_at'
> &
  Partial<Pick<PropertyRow, 'visibility' | 'availability_date' | 'status_note' | 'status_updated_at'>>
type NewsInsert = Omit<NewsRow, 'id' | 'created_at' | 'updated_at'>
type PropertyRequestInsert = Omit<PropertyRequestRow, 'id' | 'created_at'> & { id?: string }
type ContactMessageInsert = Omit<
  ContactMessageRow,
  'id' | 'created_at' | 'phone' | 'read_at' | 'replied_at' | 'reply_body'
> &
  Partial<Pick<ContactMessageRow, 'phone' | 'read_at' | 'replied_at' | 'reply_body'>>
type PropertyStatusHistoryInsert = Omit<PropertyStatusHistoryRow, 'id' | 'created_at'>
type AvailabilityAlertInsert = Omit<AvailabilityAlertRow, 'id' | 'created_at' | 'notified_at'> &
  Partial<Pick<AvailabilityAlertRow, 'notified_at'>>
type PropertyCategoryInsert = Omit<PropertyCategoryRow, 'id' | 'created_at' | 'updated_at'>
type PropertyTypeInsert = Omit<PropertyTypeRow, 'id' | 'created_at' | 'updated_at'>
type CityInsert = Omit<CityRow, 'id' | 'created_at' | 'updated_at'>
type PriceRangeInsert = Omit<PriceRangeRow, 'id' | 'created_at' | 'updated_at'>
type SiteSettingsInsert = Omit<SiteSettingsRow, 'updated_at'>

export type Database = {
  public: {
    Tables: {
      properties: Table<PropertyRow, PropertyInsert>
      news: Table<NewsRow, NewsInsert>
      property_requests: Table<
        PropertyRequestRow,
        PropertyRequestInsert,
        Partial<PropertyRequestInsert>,
        [
          {
            foreignKeyName: 'property_requests_property_id_fkey'
            columns: ['property_id']
            isOneToOne: false
            referencedRelation: 'properties'
            referencedColumns: ['id']
          },
        ]
      >
      contact_messages: Table<ContactMessageRow, ContactMessageInsert>
      property_status_history: Table<PropertyStatusHistoryRow, PropertyStatusHistoryInsert>
      availability_alerts: Table<AvailabilityAlertRow, AvailabilityAlertInsert>
      site_settings: Table<SiteSettingsRow, SiteSettingsInsert>
      property_categories: Table<PropertyCategoryRow, PropertyCategoryInsert>
      property_types: Table<PropertyTypeRow, PropertyTypeInsert>
      cities: Table<CityRow, CityInsert>
      price_ranges: Table<PriceRangeRow, PriceRangeInsert>
    }
    Views: {
      site_contact_details: {
        Row: Pick<
          SiteSettingsRow,
          | 'contact_name'
          | 'contact_email'
          | 'contact_phone'
          | 'contact_address'
          | 'contact_whatsapp'
          | 'logo_path'
          | 'social_facebook'
          | 'social_instagram'
          | 'social_twitter'
          | 'social_linkedin'
          | 'social_youtube'
          | 'social_tiktok'
        >
        Relationships: []
      }
    }
     Functions: {
      rate_limit_hit: {
        Args: { p_key: string; p_limit: number; p_window_seconds: number }
        Returns: { allowed: boolean; retry_after: number }[]
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}