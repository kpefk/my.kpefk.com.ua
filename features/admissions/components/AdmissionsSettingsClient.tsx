'use client'

import { useState } from 'react'
import { AlertTriangle, Loader2, PlayCircle } from 'lucide-react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

import {
  useAdmissionSettings,
  useAutoRegister,
  useUpdateCampaignSettings,
  useUpdateOfferSettings,
} from '../api'
import type {
  AdmissionOfferSettingRow,
  AdmissionSettings,
  UpdateCampaignSettingsPayload,
} from '../types'
import { AdmissionsGuard } from './admissions-guard'
import { useAdmissionYear } from './use-admission-year'
import { YearSelector } from './year-selector'

export function AdmissionsSettingsClient() {
  return (
    <AdmissionsGuard adminOnly>
      {() => <SettingsView />}
    </AdmissionsGuard>
  )
}

function SettingsView() {
  const { years, year, setYear, selectedCampaign } = useAdmissionYear()
  const { data: settings, isLoading } = useAdmissionSettings(year)

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Налаштування вступу</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Авто-реєстрація заяв у ЄДЕБО та нумерація особових справ
        </p>
      </div>

      <YearSelector
        years={years}
        year={year}
        onChange={setYear}
        selectedCampaign={selectedCampaign}
      />

      {isLoading || !settings || year === null ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : (
        <>
          <AutomationCard year={year} settings={settings} />
          <OffersCard year={year} offers={settings.offers} />
        </>
      )}
    </div>
  )
}

// ─── Автоматизація ────────────────────────────────────────────────────────────

function AutomationCard({ year, settings }: { year: number; settings: AdmissionSettings }) {
  const updateMut = useUpdateCampaignSettings(year)

  const [draft, setDraft] = useState<UpdateCampaignSettingsPayload>({})
  const [draftYear, setDraftYear] = useState(year)

  // Скидаємо чернетку при зміні року — під час рендеру, без useEffect (React 19).
  if (draftYear !== year) {
    setDraftYear(year)
    setDraft({})
  }

  const value = <K extends keyof UpdateCampaignSettingsPayload>(
    key: K,
  ): NonNullable<UpdateCampaignSettingsPayload[K]> => {
    const d = draft[key]
    return (d !== undefined ? d : settings[key as keyof AdmissionSettings]) as NonNullable<
      UpdateCampaignSettingsPayload[K]
    >
  }
  const set = <K extends keyof UpdateCampaignSettingsPayload>(
    key: K,
    v: UpdateCampaignSettingsPayload[K],
  ) => setDraft((prev) => ({ ...prev, [key]: v }))

  const dirty = Object.keys(draft).length > 0

  return (
    <section className="flex flex-col gap-6 rounded-xl border p-5">
      <div className="flex flex-col gap-4">
        <h2 className="text-base font-medium">Автоматизація</h2>
        <div className="flex gap-3 rounded-lg bg-muted/60 p-3 text-sm text-muted-foreground">
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
            strokeWidth={1.75}
          />
          <p>
            Авто-реєстрація змінює статус заяв і присвоює номери справ безпосередньо в ЄДЕБО. У
            режимі розробки виконується пробний прогін: реальних запитів немає, у лог пишеться лише
            розрахований номер.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-5">
        <SwitchRow
          label="Авто-реєстрація"
          hint="Для всіх активних конкурсних пропозицій: заяви «з сайту» отримують статус «Зареєстровано»"
          checked={value('autoRegisterEnabled')}
          onCheckedChange={(v) => set('autoRegisterEnabled', v)}
        />
        <SwitchRow
          label="Автопроставляння номера справи"
          hint="Під час реєстрації заява отримує номер особової справи за суфіксом пропозиції"
          checked={value('autoCaseNumberEnabled')}
          onCheckedChange={(v) => set('autoCaseNumberEnabled', v)}
        />
        <SwitchRow
          label="Частий ресинк заяв"
          hint={
            settings.lastAutoPollAt
              ? `Оновлює заяви з ЄДЕБО, щоб номери справ ішли без пропусків · останній ${formatDateTime(settings.lastAutoPollAt)}`
              : 'Оновлює заяви з ЄДЕБО, щоб номери справ ішли без пропусків'
          }
          checked={value('pollEnabled')}
          onCheckedChange={(v) => set('pollEnabled', v)}
        />
      </div>

      <div className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <NumField
            label="Початок вікна, год"
            value={value('pollWindowStartHour')}
            min={0}
            max={23}
            onChange={(v) => set('pollWindowStartHour', v)}
          />
          <NumField
            label="Кінець вікна, год"
            value={value('pollWindowEndHour')}
            min={1}
            max={24}
            onChange={(v) => set('pollWindowEndHour', v)}
          />
          <NumField
            label="Інтервал у вікні, с"
            value={value('pollIntervalActiveSec')}
            min={10}
            max={86400}
            hint={intervalHint(value('pollIntervalActiveSec'))}
            onChange={(v) => set('pollIntervalActiveSec', v)}
          />
          <NumField
            label="Інтервал поза вікном, с"
            value={value('pollIntervalOffHoursSec')}
            min={10}
            max={86400}
            hint={intervalHint(value('pollIntervalOffHoursSec'))}
            onChange={(v) => set('pollIntervalOffHoursSec', v)}
          />
        </div>
        <PollDayBar
          start={value('pollWindowStartHour')}
          end={value('pollWindowEndHour')}
          activeSec={value('pollIntervalActiveSec')}
          offSec={value('pollIntervalOffHoursSec')}
          enabled={value('pollEnabled')}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="registration-default">Текст реєстрації за замовчуванням</Label>
        <Textarea
          id="registration-default"
          rows={2}
          placeholder="Час та місце проведення творчого конкурсу"
          value={value('registrationDescryptionDefault') ?? ''}
          onChange={(e) => set('registrationDescryptionDefault', e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          Використовується, якщо для конкурсної пропозиції власний текст не задано
        </p>
      </div>

      <div className="flex items-center justify-end gap-2">
        {dirty && (
          <>
            <span className="mr-auto text-sm text-muted-foreground">Є незбережені зміни</span>
            <Button variant="ghost" onClick={() => setDraft({})} disabled={updateMut.isPending}>
              Скасувати
            </Button>
          </>
        )}
        <Button
          onClick={() => updateMut.mutate(draft, { onSuccess: () => setDraft({}) })}
          disabled={!dirty || updateMut.isPending}
        >
          {updateMut.isPending && <Loader2 className="animate-spin" />}
          Зберегти
        </Button>
      </div>

      <ManualRunRow year={year} />
    </section>
  )
}

/** Доба 0–24 з виділеним вікном частого ресинку (логіка як на бекенді: start ≤ год < end). */
function PollDayBar({
  start,
  end,
  activeSec,
  offSec,
  enabled,
}: {
  start: number
  end: number
  activeSec: number
  offSec: number
  enabled: boolean
}) {
  const hasWindow = start < end
  const left = (Math.max(0, start) / 24) * 100
  const width = ((Math.min(24, end) - Math.max(0, start)) / 24) * 100

  return (
    <div className={cn('flex flex-col gap-2 transition-opacity', !enabled && 'opacity-50')}>
      <div className="relative h-2 overflow-hidden rounded-full bg-muted">
        {hasWindow && (
          <div
            className="absolute inset-y-0 rounded-full bg-primary"
            style={{ left: `${left}%`, width: `${width}%` }}
          />
        )}
      </div>
      <div className="flex justify-between font-mono text-xs text-muted-foreground tabular-nums">
        {[0, 6, 12, 18, 24].map((h) => (
          <span key={h}>{String(h).padStart(2, '0')}:00</span>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        {!enabled
          ? 'Частий ресинк вимкнено'
          : hasWindow
            ? `З ${hh(start)} до ${hh(end)} — кожні ${formatInterval(activeSec)}, решту доби — кожні ${formatInterval(offSec)}`
            : `Вікно порожнє (початок не раніше кінця) — цілодобово кожні ${formatInterval(offSec)}`}
      </p>
    </div>
  )
}

function ManualRunRow({ year }: { year: number }) {
  const autoRegisterMut = useAutoRegister()

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-5">
      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium">Ручний запуск</span>
        <span className="text-sm text-muted-foreground">
          Зареєструвати всі заяви зі статусом «Заява надійшла з сайту» просто зараз
        </span>
      </div>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" disabled={autoRegisterMut.isPending}>
            {autoRegisterMut.isPending ? <Loader2 className="animate-spin" /> : <PlayCircle />}
            Зареєструвати зараз
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Зареєструвати заяви зараз?</AlertDialogTitle>
            <AlertDialogDescription>
              Усі заяви «з сайту» за {year} рік отримають статус «Зареєстровано» в ЄДЕБО, а за
              увімкненого автопроставляння — номери справ. Скасувати це з MyKPEFK не можна.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Скасувати</AlertDialogCancel>
            <AlertDialogAction onClick={() => autoRegisterMut.mutate(year)}>
              Зареєструвати
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

// ─── Конкурсні пропозиції ────────────────────────────────────────────────────

function OffersCard({ year, offers }: { year: number; offers: AdmissionOfferSettingRow[] }) {
  return (
    <section className="overflow-hidden rounded-xl border">
      <div className="flex flex-col gap-1 border-b p-5">
        <h2 className="text-base font-medium">Конкурсні пропозиції</h2>
        <p className="text-sm text-muted-foreground">
          Суфікс додається до порядкового номера справи. Текст реєстрації — час і місце творчого
          конкурсу для цієї пропозиції.
        </p>
      </div>
      <div className="max-h-140 overflow-auto">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-background">
            <TableRow>
              <TableHead className="pl-5">Конкурсна пропозиція</TableHead>
              <TableHead className="w-24 text-right">З сайту</TableHead>
              <TableHead className="w-44">Суфікс</TableHead>
              <TableHead className="w-72 pr-5">Текст реєстрації</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {offers.map((o) => (
              <OfferRow key={o.universitySpecialitiesId} year={year} offer={o} />
            ))}
            {offers.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                  Немає конкурсних пропозицій за цей рік
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </section>
  )
}

function OfferRow({ year, offer }: { year: number; offer: AdmissionOfferSettingRow }) {
  const updateMut = useUpdateOfferSettings(year)
  const [suffix, setSuffix] = useState(offer.caseSuffix ?? '')
  const [descr, setDescr] = useState(offer.registrationDescryption ?? '')

  // Підтягуємо свіжі значення з сервера — під час рендеру, без useEffect (React 19).
  const [synced, setSynced] = useState({
    caseSuffix: offer.caseSuffix,
    registrationDescryption: offer.registrationDescryption,
  })
  if (
    synced.caseSuffix !== offer.caseSuffix ||
    synced.registrationDescryption !== offer.registrationDescryption
  ) {
    setSynced({
      caseSuffix: offer.caseSuffix,
      registrationDescryption: offer.registrationDescryption,
    })
    setSuffix(offer.caseSuffix ?? '')
    setDescr(offer.registrationDescryption ?? '')
  }

  const saveSuffix = () => {
    if (suffix.trim() !== (offer.caseSuffix ?? '')) {
      updateMut.mutate({ universitySpecialitiesId: offer.universitySpecialitiesId, caseSuffix: suffix.trim() })
    }
  }
  const saveDescr = () => {
    if (descr.trim() !== (offer.registrationDescryption ?? '')) {
      updateMut.mutate({
        universitySpecialitiesId: offer.universitySpecialitiesId,
        registrationDescryption: descr.trim(),
      })
    }
  }

  const trimmed = suffix.trim()

  return (
    <TableRow>
      <TableCell className="min-w-64 pl-5 text-sm whitespace-normal">{offer.name ?? offer.specialityCode ?? '—'}</TableCell>
      <TableCell className="text-right tabular-nums">
        {offer.siteCount > 0 ? (
          <span className="font-medium">{offer.siteCount}</span>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-3">
          <Input
            value={suffix}
            onChange={(e) => setSuffix(e.target.value)}
            onBlur={saveSuffix}
            placeholder="Т"
            aria-label="Суфікс номера справи"
            className="h-8 w-16"
          />
          <span
            className="font-mono text-xs text-muted-foreground tabular-nums"
            title="Так виглядатиме номер справи"
          >
            {trimmed ? `NN-${trimmed}` : 'NN'}
          </span>
        </div>
      </TableCell>
      <TableCell className="pr-5">
        <Input
          value={descr}
          onChange={(e) => setDescr(e.target.value)}
          onBlur={saveDescr}
          placeholder="Час та місце творчого конкурсу"
          aria-label="Текст реєстрації"
          className="h-8"
        />
      </TableCell>
    </TableRow>
  )
}

// ─── Дрібні поля ─────────────────────────────────────────────────────────────

function SwitchRow({
  label,
  hint,
  checked,
  onCheckedChange,
}: {
  label: string
  hint: string
  checked: boolean
  onCheckedChange: (v: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4">
      <span className="flex flex-col gap-1">
        <span className="text-sm font-medium">{label}</span>
        <span className="max-w-xl text-sm text-muted-foreground">{hint}</span>
      </span>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </label>
  )
}

function NumField({
  label,
  value,
  min,
  max,
  hint,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  hint?: string
  onChange: (v: number) => void
}) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="relative">
        <Input
          type="number"
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="h-8 tabular-nums"
        />
        {hint && (
          <span className="pointer-events-none absolute inset-y-0 right-8 flex items-center text-xs text-muted-foreground">
            {hint}
          </span>
        )}
      </div>
    </label>
  )
}

// ─── Форматування ────────────────────────────────────────────────────────────

function hh(h: number): string {
  return `${String(h).padStart(2, '0')}:00`
}

/** Підказка в полі секунд: лише коли є що перекладати (від хвилини). */
function intervalHint(sec: number): string | undefined {
  return sec >= 60 ? formatInterval(sec) : undefined
}

/** 90 → «1 хв 30 с», 3600 → «1 год», 45 → «45 с». */
function formatInterval(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '—'
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  const parts: string[] = []
  if (h) parts.push(`${h} год`)
  if (m) parts.push(`${m} хв`)
  if (s && !h) parts.push(`${s} с`)
  return parts.join(' ') || '0 с'
}

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('uk-UA', { dateStyle: 'short', timeStyle: 'short' }).format(
    new Date(iso),
  )
}
