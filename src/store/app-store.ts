'use client'

import { create } from 'zustand'

/**
 * Drop-in replacement for src/store/app-store.ts.
 *
 * Adds two new admin views:
 *   - admin-lookups : CRUD for categories / types / cities
 *   - admin-status  : property status + visibility workflow
 */

export type View =
  | 'home'
  | 'properties'
  | 'property-detail'
  | 'add-request'
  | 'news'
  | 'news-detail'
  | 'contact'
  | 'admin-dashboard'
  | 'admin-properties'
  | 'admin-requests'
  | 'admin-news'
  | 'admin-messages'
  | 'admin-settings'
  | 'admin-categories'
  | 'admin-types'
  | 'admin-cities'
  | 'admin-price-ranges'
  | 'admin-lookups'
  | 'admin-status'

export type Locale = 'fr' | 'en'

export interface Filters {
  q?: string
  type?: string
  category?: string
  city?: string
  minPrice?: string
  maxPrice?: string
  bedrooms?: string
  sort?: string
}

interface AppState {
  view: View
  setView: (v: View) => void
  adminMenuOpen: boolean
  setAdminMenuOpen: (open: boolean) => void
  locale: Locale
  setLocale: (locale: Locale) => void

  currentPropertyId: string | null
  setCurrentPropertyId: (id: string | null) => void

  currentNewsId: string | null
  setCurrentNewsId: (id: string | null) => void

  filters: Filters
  setFilters: (f: Filters) => void
  patchFilters: (f: Partial<Filters>) => void
  resetFilters: () => void
}

export const useAppStore = create<AppState>((set) => ({
  view: 'home',
  setView: (view) => {
    set({ view })
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  },
  adminMenuOpen: false,
  setAdminMenuOpen: (adminMenuOpen) => set({ adminMenuOpen }),
  locale: 'fr',
  setLocale: (locale) => {
    set({ locale })
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('immobilier-locale', locale)
    }
  },

  currentPropertyId: null,
  setCurrentPropertyId: (currentPropertyId) => set({ currentPropertyId }),

  currentNewsId: null,
  setCurrentNewsId: (currentNewsId) => set({ currentNewsId }),

  filters: {},
  setFilters: (filters) => set({ filters }),
  patchFilters: (f) =>
    set((state) => ({ filters: { ...state.filters, ...f } })),
  resetFilters: () => set({ filters: {} }),
}))