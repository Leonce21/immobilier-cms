import { createSupabaseBrowserClient } from '@/lib/supabase/client'

export const MEDIA_BUCKET = 'property-media'
export const MEDIA_BLUR_DATA_URL =
  'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 8 6%22%3E%3Crect width=%228%22 height=%226%22 fill=%22%23e6ebe7%22/%3E%3C/svg%3E'
const MAX_IMAGE_FILE_SIZE = 10 * 1024 * 1024
const MAX_VIDEO_FILE_SIZE = 50 * 1024 * 1024
const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
}

export function isVideoMediaPath(path: string) {
  return /\.(mp4|webm)$/i.test(path)
}

export function getPublicMediaUrl(path: string) {
  if (!path) return ''
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!baseUrl) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL must be configured.')
  }
  const encodedPath = path.split('/').map(encodeURIComponent).join('/')
  return `${baseUrl.replace(/\/$/, '')}/storage/v1/object/public/${MEDIA_BUCKET}/${encodedPath}`
}

export async function uploadMediaFiles(
  files: File[],
  folder: 'properties' | 'news' | 'branding'
) {
  const paths: string[] = []
  const supabase = createSupabaseBrowserClient()
  const storage = supabase.storage.from(MEDIA_BUCKET)

  try {
    for (const file of files) {
      const extension = EXTENSIONS[file.type]
      const isVideo = file.type.startsWith('video/')
      const allowedVideo = folder === 'properties' && isVideo
      const maxFileSize = isVideo ? MAX_VIDEO_FILE_SIZE : MAX_IMAGE_FILE_SIZE
      if (
        !extension ||
        (isVideo && !allowedVideo) ||
        file.size === 0 ||
        file.size > maxFileSize
      ) {
        throw new Error(
          folder === 'properties'
            ? 'Ajoutez des images JPEG, PNG, WebP ou AVIF de 10 Mo maximum, ou des vidéos MP4/WebM de 50 Mo maximum.'
            : 'Choisissez une image JPEG, PNG, WebP ou AVIF de 10 Mo maximum.'
        )
      }

      const path = `${folder}/${crypto.randomUUID()}.${extension}`
      const { error } = await storage.upload(path, file, {
        cacheControl: '31536000',
        contentType: file.type,
        upsert: false,
      })
      if (error) throw error
      paths.push(path)
    }
    return paths
  } catch (error) {
    if (paths.length > 0) {
      const { error: cleanupError } = await storage.remove(paths)
      if (cleanupError) {
        console.error('Failed to clean up incomplete media upload:', cleanupError)
      }
    }
    throw error
  }
}

export async function removeMediaFiles(paths: string[]) {
  if (paths.length === 0) return
  const { error } = await createSupabaseBrowserClient()
    .storage.from(MEDIA_BUCKET)
    .remove(paths)
  if (error) throw error
}
