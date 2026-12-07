import { NextResponse } from 'next/server'
import { isAdmin } from '@/lib/auth'
import { slugify } from '@/lib/slug'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { toPropertyDto } from '@/lib/supabase/mappers'
import { parseRequestBody, propertyUpdateSchema, uuidSchema } from '@/lib/validation'
import type { PropertyRow } from '@/types/database'
import {
  PROPERTY_STATUS_LABELS,
  canTransition,
  visibilityForStatus,
  type PropertyStatus,
} from '@/lib/property-status'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await isAdmin()
  const supabase = await createSupabaseServerClient()
  try {
    const { id } = await params
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json({ error: 'Bien introuvable' }, { status: 404 })
    }
    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .eq('id', id)
      .maybeSingle()
    if (error) throw error
    if (!data) {
      return NextResponse.json({ error: 'Bien introuvable' }, { status: 404 })
    }
    // Brouillons et archives : jamais publics (les biens loués/vendus restent
    // accessibles par lien direct avec badge + alerte de disponibilité).
    if (!admin && (data.status === 'DRAFT' || data.status === 'ARCHIVED')) {
      return NextResponse.json({ error: 'Bien introuvable' }, { status: 404 })
    }

    return NextResponse.json(toPropertyDto(data))
  } catch (error) {
    console.error('Failed to get property:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    const { id } = await params
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json({ error: 'Bien introuvable' }, { status: 404 })
    }
    const body = await parseRequestBody(request, propertyUpdateSchema)
    if (!body) {
      return NextResponse.json(
        { error: 'Les informations du bien sont invalides' },
        { status: 400 }
      )
    }
    if (Object.keys(body).length === 0) {
      return NextResponse.json(
        { error: 'Au moins un champ doit être modifié' },
        { status: 400 }
      )
    }

    const supabase = await createSupabaseServerClient()
    const { data: existing, error: existingError } = await supabase
      .from('properties')
      .select('*')
      .eq('id', id)
      .maybeSingle()
    if (existingError) throw existingError
    if (!existing) {
      return NextResponse.json({ error: 'Bien introuvable' }, { status: 404 })
    }

    if (body.status !== undefined) {
      const from = existing.status as PropertyStatus
      if (from !== body.status && !canTransition(from, body.status)) {
        return NextResponse.json(
          {
            error: `Transition de statut interdite : ${PROPERTY_STATUS_LABELS[from]} → ${PROPERTY_STATUS_LABELS[body.status]}`,
          },
          { status: 400 }
        )
      }
    }

    let slug = existing.slug
    if (body.title && body.title !== existing.title) {
      const slugBase = slugify(body.title, 'bien')
      if (slugBase !== existing.slug) {
        const { data: clash, error: clashError } = await supabase
          .from('properties')
          .select('id')
          .eq('slug', slugBase)
          .neq('id', id)
          .maybeSingle()
        if (clashError) throw clashError
        slug = clash ? `${slugBase}-${crypto.randomUUID()}` : slugBase
      }
    }

    const update: Partial<
      Omit<PropertyRow, 'id' | 'created_at' | 'updated_at'>
    > = {}
    if (body.title !== undefined) update.title = body.title
    if (body.description !== undefined) update.description = body.description
    if (body.price !== undefined) update.price = body.price
    if (body.deposit !== undefined) {
      update.deposit = body.deposit === '' || body.deposit === null ? null : body.deposit
    }
    if (body.type !== undefined) update.type = body.type
    if (body.category !== undefined) update.category = body.category
    if (body.city !== undefined) update.city = body.city
    if (body.neighborhood !== undefined) update.neighborhood = body.neighborhood
    if (body.address !== undefined) update.address = body.address
    if (body.mapsUrl !== undefined) update.maps_url = body.mapsUrl.trim() || ''
    if (body.bedrooms !== undefined) update.bedrooms = body.bedrooms
    if (body.bathrooms !== undefined) update.bathrooms = body.bathrooms
    if (body.surface !== undefined) update.surface = body.surface
    if (body.status !== undefined) update.status = body.status
    if (body.status !== undefined && body.status !== existing.status) {
      update.status_updated_at = new Date().toISOString()
      update.visibility = visibilityForStatus(body.status)
    }
    if (body.featured !== undefined) update.featured = body.featured
    if (body.images !== undefined) update.images = body.images
    if (slug !== existing.slug) update.slug = slug

    const { data, error } = await supabase
      .from('properties')
      .update(update)
      .eq('id', id)
      .select('*')
      .maybeSingle()
    if (error) throw error
    if (!data) {
      return NextResponse.json({ error: 'Bien introuvable' }, { status: 404 })
    }

    return NextResponse.json(toPropertyDto(data))
  } catch (error) {
    console.error('Failed to update property:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    const { id } = await params
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json({ error: 'Bien introuvable' }, { status: 404 })
    }
    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase
      .from('properties')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle()
    if (error) throw error
    if (!data) {
      return NextResponse.json({ error: 'Bien introuvable' }, { status: 404 })
    }
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to delete property:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}