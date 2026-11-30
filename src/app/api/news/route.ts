import { NextResponse } from 'next/server'
import { isAdmin } from '@/lib/auth'
import { slugify } from '@/lib/slug'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { toNewsDto } from '@/lib/supabase/mappers'
import { newsSchema, parseRequestBody } from '@/lib/validation'

export async function GET() {
  const admin = await isAdmin()
  const supabase = await createSupabaseServerClient()
  try {
    let query = supabase.from('news').select('*')
    if (!admin) query = query.eq('published', true)
    const { data, error } = await query
      .order('created_at', { ascending: false })
      .limit(500)
    if (error) throw error
    return NextResponse.json(data.map(toNewsDto))
  } catch (error) {
    console.error('Failed to list news:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    const body = await parseRequestBody(request, newsSchema)
    if (!body) {
      return NextResponse.json(
        { error: 'Les informations de l’article sont invalides' },
        { status: 400 }
      )
    }

    const supabase = await createSupabaseServerClient()
    const slugBase = slugify(body.title, 'article')
    const { data: existing, error: existingError } = await supabase
      .from('news')
      .select('id')
      .eq('slug', slugBase)
      .maybeSingle()
    if (existingError) throw existingError

    const { data, error } = await supabase
      .from('news')
      .insert({
        title: body.title,
        slug: existing ? `${slugBase}-${crypto.randomUUID()}` : slugBase,
        excerpt: body.excerpt,
        content: body.content,
        image_path: body.image,
        published: body.published,
      })
      .select('*')
      .single()
    if (error) throw error
    return NextResponse.json(toNewsDto(data), { status: 201 })
  } catch (error) {
    console.error('Failed to create news:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
