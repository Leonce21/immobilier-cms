import type {
  ContactMessageRow,
  NewsRow,
  PropertyRequestRow,
  PropertyRow,
} from '@/types/database'

export function toPropertyDto(row: PropertyRow) {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description,
    price: row.price,
    deposit: row.deposit,
    type: row.type,
    category: row.category,
    city: row.city,
    neighborhood: row.neighborhood,
    address: row.address,
    mapsUrl: row.maps_url || '',
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    surface: row.surface,
    status: row.status,
    featured: row.featured,
    images: row.images,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function toNewsDto(row: NewsRow) {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt,
    content: row.content,
    image: row.image_path,
    published: row.published,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function toRequestDto(row: PropertyRequestRow) {
  return {
    id: row.id,
    propertyId: row.property_id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    message: row.message,
    status: row.status,
    createdAt: row.created_at,
  }
}

export function toContactMessageDto(row: ContactMessageRow) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    subject: row.subject,
    message: row.message,
    readAt: row.read_at,
    repliedAt: row.replied_at,
    replyBody: row.reply_body,
    createdAt: row.created_at,
  }
}

