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

// FIX: explicit return type so all properties are optional.
// Without this, tsc narrows the union by branch and `row.value` fails
// on the `price-ranges` branch (which has no `value`).
type TaxonomyInsertRow = {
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

function toInsertRow(entity: TaxonomyEntity, body: TaxonomyInput): TaxonomyInsertRow {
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

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ entity: string }> }
) {
  const { entity } = await params
  const config = getTaxonomyConfig(entity)
  if (!config) return NextResponse.json({ error: 'Référentiel inconnu' }, { status: 404 })

  const admin = await isAdmin()
  const supabase = await createSupabaseServerClient()
  try {
    let query = supabase
      .from(config.table)
      .select('*')
      .order('sort_order', { ascending: true })
      .order('label', { ascending: true })
    if (!admin) query = query.eq('active', true)
    const { data, error } = await query
    if (error) throw error
    return NextResponse.json(data)
  } catch (error) {
    console.error('Failed to list taxonomy items:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ entity: string }> }
) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    const { entity } = await params
    const config = getTaxonomyConfig(entity)
    if (!config) return NextResponse.json({ error: 'Référentiel inconnu' }, { status: 404 })

    const body = await parseRequestBody(request, SCHEMAS[entity as TaxonomyEntity])
    if (!body) return NextResponse.json({ error: 'Les informations sont invalides' }, { status: 400 })

    const row = toInsertRow(entity as TaxonomyEntity, body)

    const supabase = await createSupabaseServerClient()
    if (typeof row.value === 'string') {
      const { data: clash } = await supabase
        .from(config.table)
        .select('id')
        .eq('value', row.value)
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
      .insert(row)
      .select('*')
      .single()
    if (error) throw error
    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    console.error('Failed to create taxonomy item:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}