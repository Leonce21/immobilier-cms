'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { useTranslation } from '@/lib/i18n'

const GOLD = 'hsl(39 82% 61%)'
const SKIN = '#8d5a3b'
const BLAZER = '#f4ecd8'

export function HeroAvatar() {
  const reduce = useReducedMotion()
  const { t } = useTranslation()

  return (
    <div className="relative hidden items-center justify-center lg:flex">
      <motion.svg
        role="img"
        aria-label={t('Conseiller immobilier local tenant les clés d’un bien')}
        viewBox="0 0 400 380"
        className="w-full max-w-md"
        animate={reduce ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
      >
        <defs>
          <clipPath id="hero-avatar-clip">
            <circle cx="200" cy="190" r="165" />
          </clipPath>
        </defs>

        <circle cx="200" cy="190" r="165" fill="white" fillOpacity="0.06" />
        <circle
          cx="200"
          cy="190"
          r="165"
          fill="none"
          stroke="white"
          strokeOpacity="0.15"
        />

        <g clipPath="url(#hero-avatar-clip)">
          {/* Skyline */}
          <g fill="white" fillOpacity="0.1">
            <rect x="62" y="190" width="46" height="170" rx="4" />
            <rect x="112" y="148" width="40" height="212" rx="4" />
            <rect x="248" y="165" width="44" height="195" rx="4" />
            <rect x="296" y="205" width="42" height="155" rx="4" />
          </g>
          <g fill={GOLD} fillOpacity="0.75">
            <rect x="72" y="205" width="6" height="6" rx="1" />
            <rect x="90" y="205" width="6" height="6" rx="1" />
            <rect x="72" y="228" width="6" height="6" rx="1" />
            <rect x="122" y="165" width="6" height="6" rx="1" />
            <rect x="138" y="188" width="6" height="6" rx="1" />
            <rect x="122" y="211" width="6" height="6" rx="1" />
            <rect x="258" y="182" width="6" height="6" rx="1" />
            <rect x="276" y="205" width="6" height="6" rx="1" />
            <rect x="306" y="222" width="6" height="6" rx="1" />
            <rect x="322" y="245" width="6" height="6" rx="1" />
          </g>

          {/* Body */}
          <path
            d="M95 372 C95 300 142 266 200 266 C258 266 305 300 305 372 Z"
            fill={BLAZER}
          />
          <path d="M172 270 L200 322 L228 270 Z" fill="#ffffff" />
          <path
            d="M172 270 L200 322 L186 372 M228 270 L200 322 L214 372"
            fill="none"
            stroke="#d9c9a3"
            strokeWidth="2"
          />

          {/* Neck, ears, head */}
          <rect x="186" y="232" width="28" height="42" rx="12" fill="#7a4a2e" />
          <circle cx="159" cy="205" r="8" fill={SKIN} />
          <circle cx="241" cy="205" r="8" fill={SKIN} />
          <ellipse cx="200" cy="200" rx="40" ry="46" fill={SKIN} />

          {/* Hair */}
          <path
            d="M158 196 C152 150 188 142 208 144 C240 146 252 170 242 196 C234 176 220 168 200 168 C180 168 166 178 158 196 Z"
            fill="#1c1917"
          />

          {/* Face */}
          <circle cx="185" cy="204" r="3.2" fill="#1c1917" />
          <circle cx="215" cy="204" r="3.2" fill="#1c1917" />
          <path
            d="M188 222 Q200 233 212 222"
            fill="none"
            stroke="#1c1917"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Raised arm + keys */}
          <path
            d="M268 300 Q312 292 316 248"
            fill="none"
            stroke={BLAZER}
            strokeWidth="30"
            strokeLinecap="round"
          />
          <circle cx="316" cy="236" r="14" fill={SKIN} />
          <g
            fill="none"
            stroke={GOLD}
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="316" cy="196" r="10" />
            <path d="M316 206 V232 M316 220 H326 M316 228 H324" />
          </g>
        </g>

        {/* Floating house badge */}
        <g transform="translate(72 96)">
          <circle r="26" fill={GOLD} />
          <path
            d="M-11 3 L0 -9 L11 3 M-8 1 V12 H8 V1 M-3 12 V5 H3 V12"
            fill="none"
            stroke="#1d3a2e"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </motion.svg>
    </div>
  )
}