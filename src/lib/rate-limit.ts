import 'server-only'

import { createHash } from 'node:crypto'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'

export interface RateLimitResult {
  success: boolean
  retryAfterSeconds: number
}

// Fallback only (used if the DB function is unavailable). Per-instance memory.
const memory = new Map<string, number[]>()

function memoryLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now()
  const hits = (memory.get(key) ?? []).filter((t) => now - t < windowMs)
  if (hits.length >= limit) {
    memory.set(key, hits)
    return {
      success: false,
      retryAfterSeconds: Math.max(1, Math.ceil((windowMs - (now - hits[0])) / 1000)),
    }
  }
  hits.push(now)
  memory.set(key, hits)
  if (memory.size > 5000) memory.clear()
  return { success: true, retryAfterSeconds: 0 }
}

/** Fixed-window limiter shared by all serverless instances (Postgres rate_limit_hit). */
export async function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  try {
    const { data, error } = await createSupabaseAdminClient().rpc('rate_limit_hit', {
      p_key: key,
      p_limit: limit,
      p_window_seconds: Math.max(1, Math.ceil(windowMs / 1000)),
    })
    if (error) throw error
    const row = Array.isArray(data) ? data[0] : data
    if (!row) throw new Error('Empty rate-limit response')
    return { success: row.allowed, retryAfterSeconds: row.retry_after }
  } catch (error) {
    console.error('[rate-limit] DB limiter unavailable, using memory fallback:', error)
    return memoryLimit(key, limit, windowMs)
  }
}

async function clientFingerprint() {
  const h = await headers()
  const ip =
    h.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() ??
    h.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    h.get('x-real-ip') ??
    'unknown'
  // Store a hash, never the raw IP.
  return createHash('sha256').update(ip).digest('hex').slice(0, 24)
}

export async function rateLimitByIp(bucket: string, limit: number, windowMs: number) {
  return rateLimit(`${bucket}:ip:${await clientFingerprint()}`, limit, windowMs)
}

export async function rateLimitByKey(bucket: string, key: string, limit: number, windowMs: number) {
  const hashed = createHash('sha256').update(key.trim().toLowerCase()).digest('hex').slice(0, 24)
  return rateLimit(`${bucket}:key:${hashed}`, limit, windowMs)
}

export function tooManyRequests(result: RateLimitResult) {
  return NextResponse.json(
    { error: `Trop de requêtes. Réessayez dans ${result.retryAfterSeconds} s.` },
    { status: 429, headers: { 'Retry-After': String(result.retryAfterSeconds) } }
  )
}