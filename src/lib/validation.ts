import { z } from 'zod'
import { REQUEST_STATUSES } from '@/lib/constants'
import { PROPERTY_STATUS_VALUES } from '@/lib/property-status'
import { toWhatsappDigits } from '@/lib/whatsapp'

const isAllowedValue = (value: string, values: readonly { value: string }[]) =>
  values.some((item) => item.value === value)

const propertyMediaPath = z
  .string()
  .max(60)
  .regex(/^properties\/[0-9a-f-]+\.(jpg|png|webp|avif|mp4|webm)$/i)
const newsImagePath = z
  .string()
  .max(60)
  .regex(/^news\/[0-9a-f-]+\.(jpg|png|webp|avif)$/i)
const MAX_INTEGER = 2_147_483_647
export const uuidSchema = z.string().uuid()

export const contactMessageSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(40).optional().transform((value) => value || null),
  subject: z.string().trim().min(1).max(200),
  message: z.string().trim().min(1).max(5000),
   website: z.string().max(200).optional(),
})

export const messageReplySchema = z.object({
  subject: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(5000),
})

export const propertyRequestSchema = z.object({
  propertyId: uuidSchema.nullable().optional(),
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(5).max(30),
  message: z.string().trim().min(1).max(5000),
  website: z.string().max(200).optional(),
})

/*
 * type / category / city acceptent désormais toute valeur textuelle courte :
 * les listes de référence sont gérées par le CRUD Référentiels (tables
 * property_types / property_categories / cities) et le formulaire admin
 * ne propose que ces valeurs.
 */
export const propertySchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(10000),
  price: z.coerce.number().int().min(0).max(MAX_INTEGER),
  deposit: z.union([
    z.literal(''),
    z.coerce.number().int().min(0).max(MAX_INTEGER),
  ]).nullable().optional(),
  type: z.string().trim().min(1).max(80),
  category: z.string().trim().min(1).max(80),
  city: z.string().trim().min(1).max(80),
  neighborhood: z.string().max(200),
  address: z.string().max(300),
  mapsUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (v) =>
        v === '' ||
        /^https?:\/\/(maps\.app\.goo\.gl|goo\.gl|maps\.google\.[a-z.]+|www\.google\.[a-z.]+\/maps)\S*$/i.test(
          v
        ),
      'Lien de carte invalide (utilisez un lien Google Maps)'
    )
    .optional()
    .default(''),
  bedrooms: z.coerce.number().int().min(0).max(MAX_INTEGER),
  bathrooms: z.coerce.number().int().min(0).max(MAX_INTEGER),
  surface: z.coerce.number().int().min(0).max(MAX_INTEGER),
  status: z.enum(PROPERTY_STATUS_VALUES).optional(),
  featured: z.boolean().optional(),
  images: z
    .array(propertyMediaPath)
    .max(20)
    .optional(),
})

export const propertyUpdateSchema = propertySchema.partial()

export const newsSchema = z.object({
  title: z.string().trim().min(1).max(200),
  excerpt: z.string().trim().max(500),
  content: z.string().max(50000),
  image: newsImagePath.or(z.literal('')),
  published: z.boolean().default(false),
})

export const newsUpdateSchema = newsSchema.partial()

export const requestStatusSchema = z.object({
  status: z
    .string()
    .refine((value) => isAllowedValue(value, REQUEST_STATUSES)),
})

const optionalEmail = z.string().trim().email().max(254).or(z.literal(''))
const optionalPhone = z.string().trim().max(40)

const optionalUrl = z
  .string()
  .trim()
  .max(255)
  .refine((value) => value === '' || /^https?:\/\//.test(value), 'Doit être une URL http(s)')
  .default('')

const logoImagePath = z
  .string()
  .max(80)
  .regex(/^branding\/[0-9a-f-]+\.(jpg|png|webp|avif)$/i)

export const siteSettingsSchema = z
  .object({
    contactName: z.string().trim().min(1).max(120),
    contactEmail: z.string().trim().email().max(254),
    contactPhone: z.string().trim().min(5).max(40),
    contactAddress: z.string().trim().max(300),
    contactWhatsapp: optionalPhone,
    logoPath: logoImagePath.or(z.literal('')).default(''),
    notificationEmail: optionalEmail,
    notificationWhatsapp: optionalPhone,
    emailNotificationsEnabled: z.boolean(),
    whatsappNotificationsEnabled: z.boolean(),
    socialFacebook: optionalUrl,
    socialInstagram: optionalUrl,
    socialTwitter: optionalUrl,
    socialLinkedin: optionalUrl,
    socialYoutube: optionalUrl,
    socialTiktok: optionalUrl,
  })
  .superRefine((value, ctx) => {
    if (value.emailNotificationsEnabled && !value.notificationEmail) {
      ctx.addIssue({
        code: 'custom',
        path: ['notificationEmail'],
        message: 'Adresse requise pour activer les alertes e-mail.',
      })
    }
    const digits = toWhatsappDigits(value.notificationWhatsapp)
    if (
      (value.whatsappNotificationsEnabled || value.notificationWhatsapp !== '') &&
      !digits
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['notificationWhatsapp'],
        message: 'Numéro WhatsApp invalide.',
      })
    }
  })

export async function parseRequestBody<Schema extends z.ZodType>(
  request: Request,
  schema: Schema
): Promise<z.output<Schema> | null> {
  const contentLength = Number(request.headers.get('content-length') ?? 0)
  if (Number.isFinite(contentLength) && contentLength > 64 * 1024) return null
  if (!request.body) return null

  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let totalBytes = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      totalBytes += value.byteLength
      if (totalBytes > 64 * 1024) {
        await reader.cancel()
        return null
      }
      chunks.push(value)
    }

    const body = new Uint8Array(totalBytes)
    let offset = 0
    for (const chunk of chunks) {
      body.set(chunk, offset)
      offset += chunk.byteLength
    }
    const input: unknown = JSON.parse(new TextDecoder().decode(body))
    const parsed = schema.safeParse(input)
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

// --- Référentiels (taxonomies) ---------------------------------------------
export const taxonomyBaseSchema = z.object({
  value: z.string().trim().min(1).max(80).optional(),
  label: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).optional(),
  icon: z.string().trim().max(40).optional(),
  region: z.string().trim().max(80).optional(),
  minAmount: z.coerce.number().int().min(0).max(1_000_000_000_000).optional(),
  maxAmount: z.coerce.number().int().min(0).max(1_000_000_000_000).nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  active: z.boolean().default(true),
})
export const propertyCategorySchema = taxonomyBaseSchema
export const propertyTypeSchema = taxonomyBaseSchema
export const citySchema = taxonomyBaseSchema
export const priceRangeSchema = taxonomyBaseSchema
export type TaxonomyInput = z.infer<typeof taxonomyBaseSchema>

// --- Statuts de bien --------------------------------------------------------
export const propertyStatusSchema = z.enum(PROPERTY_STATUS_VALUES)
export const propertyStatusUpdateSchema = z.object({
  status: propertyStatusSchema,
  availabilityDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  note: z.string().trim().max(300).optional(),
  notifyAlerts: z.boolean().optional(),
})

// --- Alertes de disponibilité ------------------------------------------------
export const availabilityAlertSchema = z.object({
  propertyId: uuidSchema,
  email: z.string().trim().email().max(160),
})