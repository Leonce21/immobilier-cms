import { NextResponse } from 'next/server'
import { isAdmin } from '@/lib/auth'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { getTaxonomyConfig, type TaxonomyEntity } from '@/lib/taxonomies'
import {
  citySchema,
  parseRequestBody,
  priceRangeSchema,
  propertyCategorySchema,
  propertyTypeSchema,
  type TaxonomyInput,
} from '@/lib/validation'

const SCHEMAS = {
  categories: propertyCategorySchema,
  types: propertyTypeSchema,
  cities: citySchema,
  'price-ranges': priceRangeSchema,
} as const

// FIX: explicit return type so `row.value` is always accessible (optional).
// The DB row union type (4 tables) does not have `value` on price_ranges,
// so we widen with `?` here and narrow with `typeof === 'string'` below.
type TaxonomyUpdateRow = {
  label: string
  sort_order: number
  active: boolean
  value?: string
  description?: string | null
  icon?: string | null
  region?: string | null
  min_amount?: number
  max_amount?: number | null
}

function toUpdateRow(entity: TaxonomyEntity, body: TaxonomyInput): TaxonomyUpdateRow {
  // Mêmes règles que toInsertRow dans le fichier route.ts parent.
  const base = {
    label: body.label,
    sort_order: body.sortOrder,
    active: body.active,
  }
  if (entity === 'categories' || entity === 'types') {
    return {
      ...base,
      value: body.value ?? body.label.toUpperCase().replace(/\s+/g, '_').slice(0, 80),
      description: body.description || null,
      icon: body.icon || null,
    }
  }
  if (entity === 'cities') {
    return {
      ...base,
      value: body.value ?? body.label,
      region: body.region || null,
    }
  }
  return {
    ...base,
    min_amount: body.minAmount ?? 0,
    max_amount: body.maxAmount ?? null,
  }
}

// FIX: the DB returns a union of 4 row types; only 3 have `value`.
// We cast to a widened type so `existing.value` is type-safe to read.
type ExistingRow = {
  id: string
  value?: string
  label: string
  description?: string | null
  icon?: string | null
  region?: string | null
  min_amount?: number | null
  max_amount?: number | null
  sort_order: number
  active: boolean
  created_at: string
  updated_at: string
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ entity: string; id: string }> }
) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    const { entity, id } = await params
    const config = getTaxonomyConfig(entity)
    if (!config) return NextResponse.json({ error: 'Référentiel inconnu' }, { status: 404 })

    const body = await parseRequestBody(request, SCHEMAS[entity as TaxonomyEntity])
    if (!body) return NextResponse.json({ error: 'Les informations sont invalides' }, { status: 400 })

    const supabase = await createSupabaseServerClient()
    const { data: existingRaw, error: existingError } = await supabase
      .from(config.table)
      .select('*')
      .eq('id', id)
      .maybeSingle()
    if (existingError) throw existingError
    if (!existingRaw) return NextResponse.json({ error: 'Élément introuvable' }, { status: 404 })
    const existing = existingRaw as ExistingRow

    const row = toUpdateRow(entity as TaxonomyEntity, body)
    if (typeof row.value === 'string' && row.value !== existing.value) {
      const { data: clash } = await supabase
        .from(config.table)
        .select('id')
        .eq('value', row.value)
        .neq('id', id)
        .maybeSingle()
      if (clash) {
        return NextResponse.json(
          { error: `La valeur « ${row.value} » existe déjà.` },
          { status: 409 }
        )
      }
    }

    const { data, error } = await supabase
      .from(config.table)
      .update(row)
      .eq('id', id)
      .select('*')
      .maybeSingle()
    if (error) throw error
    if (!data) return NextResponse.json({ error: 'Élément introuvable' }, { status: 404 })
    return NextResponse.json(data)
  } catch (error) {
    console.error('Failed to update taxonomy item:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ entity: string; id: string }> }
) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    const { entity, id } = await params
    const config = getTaxonomyConfig(entity)
    if (!config) return NextResponse.json({ error: 'Référentiel inconnu' }, { status: 404 })

    const supabase = await createSupabaseServerClient()
    const { data: existingRaw, error: existingError } = await supabase
      .from(config.table)
      .select('*')
      .eq('id', id)
      .maybeSingle()
    if (existingError) throw existingError
    if (!existingRaw) return NextResponse.json({ error: 'Élément introuvable' }, { status: 404 })
    const existing = existingRaw as ExistingRow

    // Garde d'usage : combien de biens utilisent encore cette valeur ?
    if (config.usageColumn && typeof existing.value === 'string') {
      const { count, error: countError } = await supabase
        .from('properties')
        .select('id', { count: 'exact', head: true })
        .eq(config.usageColumn, existing.value)
      if (countError) throw countError
      const usageCount = count ?? 0
      const force = new URL(request.url).searchParams.get('force') === '1'
      if (usageCount > 0 && !force) {
        return NextResponse.json(
          { error: `${usageCount} bien(s) utilisent encore cette valeur.`, usageCount },
          { status: 409 }
        )
      }
    }

    const { data, error } = await supabase
      .from(config.table)
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle()
    if (error) throw error
    if (!data) return NextResponse.json({ error: 'Élément introuvable' }, { status: 404 })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to delete taxonomy item:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}