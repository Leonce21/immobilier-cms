'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useTranslation } from '@/lib/i18n'

export interface Column<T> {
  key: string
  header: React.ReactNode
  cell: (row: T) => React.ReactNode
  className?: string
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  emptyText?: string
  onRowClick?: (row: T) => void
  pageSize?: number
}

export function DataTable<T extends { id: string }>({
  columns,
  data,
  emptyText = 'Aucun résultat.',
  onRowClick,
  pageSize = 10,
}: DataTableProps<T>) {
  const { t, locale } = useTranslation()
  const [page, setPage] = useState(1)
  const pageCount = Math.max(1, Math.ceil(data.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const pageData = data.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  )

  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40">
            {columns.map((c) => (
              <TableHead key={c.key} className={c.className}>
                {c.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="h-24 text-center text-muted-foreground"
              >
                {emptyText}
              </TableCell>
            </TableRow>
          ) : (
            pageData.map((row) => (
              <TableRow
                key={row.id}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={onRowClick ? 'cursor-pointer' : ''}
              >
                {columns.map((c) => (
                  <TableCell key={c.key} className={c.className}>
                    {c.cell(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      {data.length > 0 && (
        <div className="flex flex-col gap-3 border-t bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {locale === 'fr' ? (
              <>
                {t('Affichage')} {(currentPage - 1) * pageSize + 1}–
                {Math.min(currentPage * pageSize, data.length)} {t('sur')}{' '}
                {data.length}
              </>
            ) : (
              <>
                {t('Showing')} {(currentPage - 1) * pageSize + 1}–
                {Math.min(currentPage * pageSize, data.length)} {t('of')}{' '}
                {data.length}
              </>
            )}
          </p>
          {pageCount > 1 && (
            <nav
              aria-label={t('Pagination du tableau')}
              className="flex items-center justify-between gap-2 sm:justify-end"
            >
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentPage === 1}
                onClick={() => setPage(currentPage - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="hidden sm:inline">{t('Précédent')}</span>
              </Button>
              <span className="min-w-20 text-center text-xs font-medium text-muted-foreground">
                {t('Page')} {currentPage} / {pageCount}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentPage === pageCount}
                onClick={() => setPage(currentPage + 1)}
              >
                <span className="hidden sm:inline">{t('Suivant')}</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </nav>
          )}
        </div>
      )}
    </div>
  )
}
