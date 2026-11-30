'use client'

import { motion, useReducedMotion, type Variants } from 'framer-motion'
import {
  FileCheck2,
  KeyRound,
  PhoneCall,
  Search,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from '@/lib/i18n'

const steps: { title: string; description: string; icon: LucideIcon }[] = [
  {
    title: 'Recherchez',
    description: 'Choisissez une ville, un type de bien et votre budget.',
    icon: Search,
  },
  {
    title: 'Faites une demande',
    description: 'Envoyez une demande en quelques secondes depuis une annonce.',
    icon: FileCheck2,
  },
  {
    title: 'On vous contacte',
    description: 'Nous vous contactons par appel ou WhatsApp.',
    icon: PhoneCall,
  },
  {
    title: 'Visitez et emménagez',
    description: 'Visitez le bien, finalisez votre dossier et installez-vous.',
    icon: KeyRound,
  },
]

const listVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12 } },
}

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.25, ease: 'easeOut' },
  },
}

export function HowItWorks() {
  const { t } = useTranslation()
  const reduce = useReducedMotion()

  return (
    <section className="border-y bg-secondary/30 py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            {t('Simple et transparent')}
          </span>
          <h2 className="mt-3 font-display text-3xl leading-tight tracking-tight sm:text-4xl">
            {t('Comment ça marche ?')}
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
            {t('Du premier filtre à la visite, avancez à votre rythme avec notre équipe locale.')}
          </p>
        </div>

        <div className="relative mt-12">
          {/* Desktop line: runs from the centre of icon 1 to the centre of icon 4, behind the icons */}
          <div
            aria-hidden="true"
            className="absolute left-[calc((100%_-_4.5rem)/8)] right-[calc((100%_-_4.5rem)/8)] top-10 hidden h-px bg-border lg:block"
          >
            <motion.div
              className="h-full origin-left bg-primary"
              initial={reduce ? false : { scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.9, ease: 'easeInOut' }}
            />
          </div>

          <motion.ol
            initial={reduce ? 'visible' : 'hidden'}
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            variants={listVariants}
            className="relative grid gap-8 lg:grid-cols-4 lg:gap-6"
          >
            {steps.map((step, index) => {
              const Icon = step.icon
              return (
                <motion.li
                  key={step.title}
                  variants={itemVariants}
                  className="group relative flex gap-5 lg:block lg:text-center"
                >
                  {/* Mobile connector between icons */}
                  {index < steps.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-8 left-10 top-20 w-px -translate-x-1/2 bg-border lg:hidden"
                    />
                  )}

                  <div className="relative h-20 w-20 shrink-0 lg:mx-auto lg:mb-6">
                    <div className="flex h-full w-full items-center justify-center rounded-[1.75rem] border bg-card text-primary shadow-sm transition-colors duration-200 group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground motion-reduce:transition-none">
                      <Icon className="h-8 w-8" strokeWidth={1.5} aria-hidden="true" />
                    </div>
                    <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-background bg-primary text-[11px] font-bold text-primary-foreground shadow-sm">
                      {index + 1}
                    </span>
                  </div>

                  <div className="pt-1 lg:mx-auto lg:max-w-64 lg:pt-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                      {t('Étape')} 0{index + 1}
                    </p>
                    <h3 className="mt-2 font-display text-xl leading-tight sm:text-2xl">
                      {t(step.title)}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {t(step.description)}
                    </p>
                  </div>
                </motion.li>
              )
            })}
          </motion.ol>
        </div>
      </div>
    </section>
  )
}