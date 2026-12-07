// src/app/api/properties/route.ts
import { NextResponse } from 'next/server'
import { isAdmin } from '@/lib/auth'
import { slugify } from '@/lib/slug'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { toPropertyDto } from '@/lib/supabase/mappers'
import { parseRequestBody, propertySchema } from '@/lib/validation'
import { PROPERTY_STATUS_VALUES, visibilityForStatus } from '@/lib/property-status'

function parseIntegerFilter(value: string | null) {
  if (value === null || value === '') return { valid: true, value: undefined }

  const parsed = Number(value)
  return {
    valid:
      Number.isSafeInteger(parsed) && parsed >= 0 && parsed <= 2_147_483_647,
    value: parsed,
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const admin = await isAdmin()
  const supabase = await createSupabaseServerClient()
  try {
    const search = url.searchParams.get('q')?.trim()
    const type = url.searchParams.get('type')
    const category = url.searchParams.get('category')
    const city = url.searchParams.get('city')
    const minPriceFilter = parseIntegerFilter(url.searchParams.get('minPrice'))
    const maxPriceFilter = parseIntegerFilter(url.searchParams.get('maxPrice'))
    const bedroomFilter = parseIntegerFilter(url.searchParams.get('bedrooms'))
    const sort = url.searchParams.get('sort')
    const statusFilter = url.searchParams.get('status')

    if (
      !minPriceFilter.valid ||
      !maxPriceFilter.valid ||
      !bedroomFilter.valid ||
      (search?.length ?? 0) > 200
    ) {
      return NextResponse.json({ error: 'Filtres invalides' }, { status: 400 })
    }

    let query = supabase.from('properties').select('*')
    if (!admin) query = query.eq('status', 'AVAILABLE')
    if (admin && statusFilter) {
      const allowed = statusFilter
        .split(',')
        .filter((s) => (PROPERTY_STATUS_VALUES as readonly string[]).includes(s))
      if (allowed.length > 0) query = query.in('status', allowed)
    }
    if (search) {
      const safeSearch = search
        .replace(/[(),.:*"'\\\u0000-\u001f]/g, ' ')
        .replace(/[%_]/g, '\\$&')
      query = query.or(
        `title.ilike.%${safeSearch}%,description.ilike.%${safeSearch}%,city.ilike.%${safeSearch}%,neighborhood.ilike.%${safeSearch}%`
      )
    }
    if (type) query = query.eq('type', type)
    if (category) query = query.eq('category', category)
    if (city) query = query.eq('city', city)
    if (minPriceFilter.value !== undefined) {
      query = query.gte('price', minPriceFilter.value)
    }
    if (maxPriceFilter.value !== undefined) {
      query = query.lte('price', maxPriceFilter.value)
    }
    if (bedroomFilter.value !== undefined) {
      query = query.gte('bedrooms', bedroomFilter.value)
    }

    const { data, error } = await query
      .order(
        sort === 'price-asc' || sort === 'price-desc' ? 'price' : 'created_at',
        { ascending: sort === 'price-asc' }
      )
      .limit(500)

    if (error) throw error
    return NextResponse.json(data.map(toPropertyDto))
  } catch (error) {
    console.error('Failed to list properties:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
    }

    const body = await parseRequestBody(request, propertySchema)
    if (!body) {
      return NextResponse.json(
        { error: 'Les informations du bien sont invalides' },
        { status: 400 }
      )
    }

    const supabase = await createSupabaseServerClient()
    const slugBase = slugify(body.title, 'bien')
    const { data: existing, error: existingError } = await supabase
      .from('properties')
      .select('id')
      .eq('slug', slugBase)
      .maybeSingle()
    if (existingError) throw existingError

    const { data, error } = await supabase
      .from('properties')
      .insert({
        title: body.title,
        slug: existing ? `${slugBase}-${crypto.randomUUID()}` : slugBase,
        description: body.description,
        price: body.price,
        deposit: body.deposit === '' || body.deposit == null ? null : body.deposit,
        type: body.type,
        category: body.category,
        city: body.city,
        neighborhood: body.neighborhood,
        address: body.address,
        maps_url: body.mapsUrl?.trim() || '',
        bedrooms: body.bedrooms,
        bathrooms: body.bathrooms,
        surface: body.surface,
        status: body.status ?? 'AVAILABLE',
        visibility: visibilityForStatus(body.status ?? 'AVAILABLE'),
        featured: body.featured ?? false,
        images: (body.images ?? []).filter(Boolean),
      })
      .select('*')
      .single()

    if (error) throw error
    return NextResponse.json(toPropertyDto(data), { status: 201 })
  } catch (error) {
    console.error('Failed to create property:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
