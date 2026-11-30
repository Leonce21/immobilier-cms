'use client'

import { useState } from 'react'
import { SlidersHorizontal, X, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { useAppStore } from '@/store/app-store'
import { PROPERTY_TYPES, CATEGORIES, CITIES } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'

interface Props {
  className?: string
}

export function PropertyFilters({ className }: Props) {
  const { filters, patchFilters, resetFilters } = useAppStore()
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)

  const FilterBody = (
    <div className="space-y-4">
      <div>
        <Label htmlFor="q" className="text-xs">
          {t('Recherche')}
        </Label>
        <Input
          id="q"
          placeholder={t('Mot-clé, quartier...')}
          value={filters.q || ''}
          onChange={(e) => patchFilters({ q: e.target.value })}
        />
      </div>

      <div>
        <Label className="text-xs">{t('Type de bien')}</Label>
        <Select
          value={filters.type || 'ALL'}
          onValueChange={(v) =>
            patchFilters({ type: v === 'ALL' || v === null ? undefined : v })
          }
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder={t('Tous les types')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t('Tous les types')}</SelectItem>
            {PROPERTY_TYPES.map((typeOption) => (
              <SelectItem key={typeOption.value} value={typeOption.value}>
                {t(typeOption.label)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="text-xs">{t('Catégorie')}</Label>
        <Select
          value={filters.category || 'ALL'}
          onValueChange={(v) =>
            patchFilters({
              category: v === 'ALL' || v === null ? undefined : v,
            })
          }
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder={t('Toutes les catégories')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t('Toutes les catégories')}</SelectItem>
            {CATEGORIES.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {t(c.label)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="text-xs">{t('Ville')}</Label>
        <Select
          value={filters.city || 'ALL'}
          onValueChange={(v) =>
            patchFilters({ city: v === 'ALL' || v === null ? undefined : v })
          }
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder={t('Toutes les villes')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t('Toutes les villes')}</SelectItem>
            {CITIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-xs">{t('Prix min')}</Label>
          <Input
            type="number"
            placeholder="0"
            value={filters.minPrice || ''}
            onChange={(e) =>
              patchFilters({ minPrice: e.target.value || undefined })
            }
          />
        </div>
        <div>
          <Label className="text-xs">{t('Prix max')}</Label>
          <Input
            type="number"
            placeholder="—"
            value={filters.maxPrice || ''}
            onChange={(e) =>
              patchFilters({ maxPrice: e.target.value || undefined })
            }
          />
        </div>
      </div>

      <div>
        <Label className="text-xs">{t('Chambres min')}</Label>
        <Select
          value={filters.bedrooms || 'ALL'}
          onValueChange={(v) =>
            patchFilters({
              bedrooms: v === 'ALL' || v === null ? undefined : v,
            })
          }
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder={t('Indifférent')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t('Indifférent')}</SelectItem>
            {[1, 2, 3, 4, 5].map((n) => (
              <SelectItem key={n} value={String(n)}>
                {n}+
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button variant="outline" className="w-full" onClick={resetFilters}>
        <RotateCcw className="h-4 w-4" />
        {t('Réinitialiser')}
      </Button>
    </div>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside className={cn('hidden lg:block', className)}>
        <div className="sticky top-20 rounded-2xl border bg-card p-4 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold">{t('Filtres')}</h2>
          </div>
          {FilterBody}
        </div>
      </aside>

      {/* Mobile sheet */}
      <div className={cn('lg:hidden', className)}>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            render={<Button variant="outline" className="w-full gap-2" />}
          >
              <SlidersHorizontal className="h-4 w-4" />
              {t('Filtres')}
          </SheetTrigger>
          <SheetContent side="left" className="w-full sm:max-w-sm">
            <SheetHeader>
              <SheetTitle className="flex items-center justify-between">
                <span>{t('Filtres')}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setOpen(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </SheetTitle>
            </SheetHeader>
            <div className="mt-4 max-h-[calc(100vh-100px)] overflow-y-auto scroll-soft px-4 pb-6">
              {FilterBody}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </>
  )
}
