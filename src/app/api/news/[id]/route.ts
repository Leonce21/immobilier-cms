import { NextResponse } from 'next/server'
import { isAdmin } from '@/lib/auth'
import { slugify } from '@/lib/slug'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { toNewsDto } from '@/lib/supabase/mappers'
import { newsUpdateSchema, parseRequestBody, uuidSchema } from '@/lib/validation'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createSupabaseServerClient()
  try {
    const { id } = await params
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json({ error: 'Article introuvable' }, { status: 404 })
    }
    const { data, error } = await supabase
      .from('news')
      .select('*')
      .eq('id', id)
      .maybeSingle()
    if (error) throw error
    if (!data) {
      return NextResponse.json({ error: 'Article introuvable' }, { status: 404 })
    }
    return NextResponse.json(toNewsDto(data))
  } catch (error) {
    console.error('Failed to get news:', error)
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
      return NextResponse.json({ error: 'Article introuvable' }, { status: 404 })
    }
    const body = await parseRequestBody(request, newsUpdateSchema)
    if (!body) {
      return NextResponse.json(
        { error: 'Les informations de l’article sont invalides' },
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
      .from('news')
      .select('*')
      .eq('id', id)
      .maybeSingle()
    if (existingError) throw existingError
    if (!existing) {
      return NextResponse.json({ error: 'Article introuvable' }, { status: 404 })
    }

    const update: {
      title?: string
      slug?: string
      excerpt?: string
      content?: string
      image_path?: string
      published?: boolean
    } = {}
    if (body.title !== undefined) {
      update.title = body.title
      const slugBase = slugify(body.title, 'article')
      if (slugBase !== existing.slug) {
        const { data: clash, error: clashError } = await supabase
          .from('news')
          .select('id')
          .eq('slug', slugBase)
          .neq('id', id)
          .maybeSingle()
        if (clashError) throw clashError
        update.slug = clash ? `${slugBase}-${crypto.randomUUID()}` : slugBase
      }
    }
    if (body.excerpt !== undefined) update.excerpt = body.excerpt
    if (body.content !== undefined) update.content = body.content
    if (body.image !== undefined) update.image_path = body.image
    if (body.published !== undefined) update.published = body.published

    const { data, error } = await supabase
      .from('news')
      .update(update)
      .eq('id', id)
      .select('*')
      .maybeSingle()
    if (error) throw error
    if (!data) {
      return NextResponse.json({ error: 'Article introuvable' }, { status: 404 })
    }
    return NextResponse.json(toNewsDto(data))
  } catch (error) {
    console.error('Failed to update news:', error)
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
      return NextResponse.json({ error: 'Article introuvable' }, { status: 404 })
    }
    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase
      .from('news')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle()
    if (error) throw error
    if (!data) {
      return NextResponse.json({ error: 'Article introuvable' }, { status: 404 })
    }
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to delete news:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
