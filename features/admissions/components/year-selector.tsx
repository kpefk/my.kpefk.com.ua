'use client'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

import { CAMPAIGN_STATUS_LABELS, type AdmissionYearDto } from '../types'

interface YearSelectorProps {
  years: AdmissionYearDto[]
  year: number | null
  onChange: (year: number) => void
  selectedCampaign: AdmissionYearDto | undefined
}

/** Селектор року кампанії + бейдж статусу + мітка останньої синхронізації. */
export function YearSelector({ years, year, onChange, selectedCampaign }: YearSelectorProps) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="flex items-center gap-2">
        <label htmlFor="admission-year" className="text-sm text-muted-foreground">
          Рік кампанії
        </label>
        <Select value={year !== null ? String(year) : ''} onValueChange={(v) => onChange(Number(v))}>
          <SelectTrigger id="admission-year" className="h-8 min-w-28 tabular-nums">
            <SelectValue placeholder="Рік" />
          </SelectTrigger>
          <SelectContent>
            {years.map((y) => (
              <SelectItem key={y.admissionYear} value={String(y.admissionYear)}>
                {y.admissionYear}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {selectedCampaign && (
        <span className="flex items-center gap-2 text-sm">
          <span
            aria-hidden
            className={cn(
              'size-2 rounded-full',
              selectedCampaign.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-muted-foreground/50',
            )}
          />
          {CAMPAIGN_STATUS_LABELS[selectedCampaign.status]}
        </span>
      )}
      {selectedCampaign?.lastSyncedAt && (
        <span className="text-sm text-muted-foreground tabular-nums">
          Синхронізовано{' '}
          {new Intl.DateTimeFormat('uk-UA', { dateStyle: 'short', timeStyle: 'short' }).format(
            new Date(selectedCampaign.lastSyncedAt),
          )}
        </span>
      )}
    </div>
  )
}
