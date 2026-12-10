'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Camera, Check, Globe, Link2, Pencil, RefreshCw, Send, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { ApiError } from '@/types/api'

import {
  useDeleteTeacherPhoto,
  useSyncTeacherEducation,
  useTeacherProfile,
  useUploadTeacherPhoto,
} from '../../api'
import {
  formatDate,
  formatUpgradeDate,
  formatUpgradeDocument,
  formatUpgradeVolume,
  type QualificationUpgradeDto,
  TEACHER_PROFILE_SECTIONS,
  type TeacherEducationDocumentDto,
  type TeacherProfileDto,
  type TeacherProfileEntryDto,
  type TeacherProfileSection,
} from '../../types'
import { ProfileContactsDialog } from './profile-contacts-dialog'
import { ProfileSectionDialog } from './profile-section-dialog'
import { QualificationLinksDialog } from './qualification-links-dialog'

const MAX_PHOTO_BYTES = 5 * 1024 * 1024
const PHOTO_SIDE = 800

/**
 * Обрізає фото до квадрата по центру й зменшує до PHOTO_SIDE (як на
 * kpefk.com.ua — квадратні фото). Обробка в браузері: на бекенді немає
 * бібліотеки зображень, а так ще й менший файл їде на Drive.
 */
async function cropToSquare(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const target = Math.min(side, PHOTO_SIDE)
  const canvas = document.createElement('canvas')
  canvas.width = target
  canvas.height = target
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Не вдалося обробити фото')
  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    target,
    target,
  )
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9))
  if (!blob) throw new Error('Не вдалося обробити фото')
  return new File([blob], 'photo.jpg', { type: 'image/jpeg' })
}

// ── Helpers ───────────────────────────────────────────────────────

function initials(t: TeacherProfileDto['teacher']): string {
  return `${t.lastName[0] ?? ''}${t.firstName[0] ?? ''}`.toUpperCase()
}

const SOCIAL_NAMES: [RegExp, string][] = [
  [/(^|\.)facebook\.com$/, 'Facebook'],
  [/(^|\.)instagram\.com$/, 'Instagram'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'],
  [/(^|\.)linkedin\.com$/, 'LinkedIn'],
  [/(^|\.)(t\.me|telegram\.me)$/, 'Telegram'],
  [/(^|\.)github\.com$/, 'GitHub'],
]

function socialLabel(url: string): { label: string; isTelegram: boolean } {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '')
    const known = SOCIAL_NAMES.find(([re]) => re.test(host))
    return { label: known?.[1] ?? host, isTelegram: known?.[1] === 'Telegram' }
  } catch {
    return { label: url, isTelegram: false }
  }
}

/*
 * Розмітка повторює шаблон profile_teacher.php сайту kpefk.com.ua: темна
 * картка зліва (фото, ПІБ, підрозділ, освітні компоненти, контакти), справа —
 * картка фактів про освіту і розділи-списки «рік — текст». Порожні розділи
 * показують «—», як на сайті. Кольори — токени MyKPEFK (brand/gold).
 */

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-brand-900 dark:text-foreground text-lg font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function EditButton({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="ghost" size="sm" onClick={onClick}>
      <Pencil size={14} />
      Редагувати
    </Button>
  )
}

/** Текст із необов'язковим посиланням — лінк у новій вкладці, як на сайті. */
function MaybeLink({ url, children }: { url: string | null; children: React.ReactNode }) {
  if (!url) return <>{children}</>
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="text-brand-700 dark:text-primary underline-offset-4 hover:underline"
    >
      {children}
    </a>
  )
}

function EntryText({ entry }: { entry: TeacherProfileEntryDto }) {
  return <MaybeLink url={entry.url}>{entry.text}</MaybeLink>
}

function Dash() {
  return <p className="text-muted-foreground text-[15px]">—</p>
}

/** Рядок списку «рік — текст» (`.teacher-list` на сайті). */
function YearRow({ year, children }: { year: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[3rem_1fr] gap-3 text-[15px]">
      <span className="text-brand-700 dark:text-primary font-semibold tabular-nums">{year}</span>
      <span className="min-w-0 break-words whitespace-pre-line">{children}</span>
    </li>
  )
}

/** Рядок картки фактів (`.teacher-facts`). */
function FactRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="border-border/70 grid gap-1 border-b py-3 text-[15px] last:border-b-0 sm:grid-cols-[15rem_1fr] sm:gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium break-words">{value || '—'}</dd>
    </div>
  )
}

function diplomaDate(doc: TeacherEducationDocumentDto): string | number | null {
  return doc.documentDateGet ? formatDate(doc.documentDateGet) : doc.yearEnd
}

/** Перший диплом — «освіта», другий — «додаткова освіта», як на сайті. */
function DiplomaRows({ doc, index }: { doc: TeacherEducationDocumentDto; index: number }) {
  return (
    <>
      <FactRow label={index === 0 ? 'освіта' : 'додаткова освіта'} value="вища" />
      <FactRow label="закінчив(ла)" value={doc.issuedBy} />
      <FactRow label="дата закінчення" value={diplomaDate(doc)} />
      <FactRow label="спеціальність" value={[doc.specialtyCode, doc.specialtyName].filter(Boolean).join(' ')} />
      <FactRow label="кваліфікація" value={doc.qualificationName} />
    </>
  )
}

/**
 * Освіта: дипломи магістра/спеціаліста (або бакалавра, якщо їх немає) — відбір
 * на бекенді; науковий ступінь і вчене звання — з документів ЄДЕБО.
 */
function EducationFacts({ profile }: { profile: TeacherProfileDto }) {
  const sync = useSyncTeacherEducation(profile.teacher.id)
  const docs = profile.educationDocuments
  const diplomas = docs.filter((d) => !d.scienceDegree && !d.academicTitle)
  const degree = docs.find((d) => d.scienceDegree)
  const title = docs.find((d) => d.academicTitle)?.academicTitle ?? null
  const degreeText = degree
    ? [degree.scienceDegree, degree.scienceSpeciality && `(${degree.scienceSpeciality})`].filter(Boolean).join(' ')
    : null

  return (
    <div className="space-y-2">
      <dl className="bg-muted/60 rounded-3xl px-5 py-2 sm:px-6">
        {diplomas.length === 0 && <FactRow label="освіта" value={null} />}
        {diplomas.map((doc, i) => (
          <DiplomaRows key={doc.id} doc={doc} index={i} />
        ))}
        <FactRow label="кваліфікаційна категорія" value={profile.teacher.skillName} />
        <FactRow label="педагогічне звання" value={profile.teacher.dignityNames} />
        <FactRow label="науковий ступінь" value={degreeText} />
        <FactRow label="вчене звання" value={title} />
      </dl>

      {profile.canEdit && (
        <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
          <span>
            Освіта — з ЄДЕБО
            {profile.educationSyncedAt ? `, оновлено ${formatDate(profile.educationSyncedAt)}` : ', ще не отримано'}.
            Виправлення вносить відділ кадрів.
          </span>
          <Button variant="ghost" size="sm" onClick={() => sync.mutate(undefined)} disabled={sync.isPending}>
            <RefreshCw size={14} className={sync.isPending ? 'animate-spin' : undefined} />
            Оновити з ЄДЕБО
          </Button>
        </div>
      )}
    </div>
  )
}

function qualificationDetails(u: QualificationUpgradeDto): string {
  const doc = formatUpgradeDocument(u)
  return [u.organizationName, doc ? `${doc} від ${formatUpgradeDate(u.endDate)}` : null, formatUpgradeVolume(u)]
    .filter(Boolean)
    .join(' · ')
}

function QualificationSection({ profile }: { profile: TeacherProfileDto }) {
  const [open, setOpen] = useState(false)
  const items = profile.qualificationUpgrades
  return (
    <Section
      title="Підвищення кваліфікації"
      action={
        profile.canEdit &&
        items.length > 0 && (
          <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
            <Link2 size={14} />
            Посилання
          </Button>
        )
      }
    >
      {items.length === 0 ? (
        <Dash />
      ) : (
        <ul className="space-y-3">
          {items.map((u) => (
            <YearRow key={u.id} year={new Date(u.endDate).getFullYear()}>
              <MaybeLink url={u.url}>«{u.courseName}»</MaybeLink>
              <span className="text-muted-foreground block text-sm">{qualificationDetails(u)}</span>
            </YearRow>
          ))}
        </ul>
      )}
      {profile.canEdit && (
        <p className="text-muted-foreground text-xs">
          Дані з ЄДЕБО. Щоб додати чи виправити запис, зверніться до відділу кадрів. Посилання на сертифікати можна
          додати самостійно.
        </p>
      )}
      <QualificationLinksDialog
        teacherId={profile.teacher.id}
        upgrades={items}
        open={open}
        onOpenChange={setOpen}
      />
    </Section>
  )
}

interface EntryGroup {
  title: string
  entries: TeacherProfileEntryDto[]
}

/** «Додаткова інформація»: рядок «## Заголовок» відкриває групу (як на сайті). */
function groupAdditionalInfo(entries: TeacherProfileEntryDto[]): EntryGroup[] {
  const groups: EntryGroup[] = []
  let current: EntryGroup = { title: '', entries: [] }
  for (const entry of entries) {
    const text = entry.text.trim()
    if (text.startsWith('##')) {
      if (current.title || current.entries.length > 0) groups.push(current)
      current = { title: text.replace(/^#+/, '').trim(), entries: [] }
      continue
    }
    current.entries.push(entry)
  }
  if (current.title || current.entries.length > 0) groups.push(current)
  return groups
}

function AdditionalInfo({ entries }: { entries: TeacherProfileEntryDto[] }) {
  return (
    <div className="space-y-4">
      {groupAdditionalInfo(entries).map((group, i) => (
        <div key={`${group.title}-${i}`} className="space-y-2">
          {group.title && <h3 className="text-[15px] font-semibold">{group.title}</h3>}
          <ul className="space-y-2">
            {group.entries.map((e) => (
              <li key={e.id} className="flex gap-2.5 text-[15px]">
                <Check size={16} className="text-brand-700 dark:text-primary mt-1 shrink-0" aria-hidden />
                <span className="min-w-0 break-words whitespace-pre-line">
                  <EntryText entry={e} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

function EntriesSection({
  profile,
  config,
}: {
  profile: TeacherProfileDto
  config: (typeof TEACHER_PROFILE_SECTIONS)[number]
}) {
  const [open, setOpen] = useState(false)
  const entries = profile.entries[config.key]
  const hasYear = entries.some((e) => e.year != null)
  const isAdditional = config.key === 'ADDITIONAL_INFO'

  return (
    <Section title={config.title} action={profile.canEdit && <EditButton onClick={() => setOpen(true)} />}>
      {entries.length === 0 ? (
        <Dash />
      ) : isAdditional ? (
        <AdditionalInfo entries={entries} />
      ) : hasYear ? (
        <ul className="space-y-3">
          {entries.map((e) => (
            <YearRow key={e.id} year={e.year ?? ''}>
              <EntryText entry={e} />
            </YearRow>
          ))}
        </ul>
      ) : (
        <ul className="space-y-3 text-[15px]">
          {entries.map((e) => (
            <li key={e.id} className="break-words whitespace-pre-line">
              <EntryText entry={e} />
            </li>
          ))}
        </ul>
      )}
      <ProfileSectionDialog
        teacherId={profile.teacher.id}
        section={config.key as TeacherProfileSection}
        title={config.title}
        withYear={config.withYear}
        placeholder={isAdditional ? `${config.placeholder} (рядок «## Заголовок» — нова група)` : config.placeholder}
        entries={entries}
        open={open}
        onOpenChange={setOpen}
      />
    </Section>
  )
}

// ── Темна картка: фото, ПІБ, підрозділ, ОК, контакти ──────────────

function CardBlock({
  label,
  action,
  children,
}: {
  label: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="space-y-2 border-t border-white/10 pt-5">
      <div className="flex min-h-7 items-center justify-between gap-2">
        <p className="text-gold-400 text-[13px] font-semibold">{label}</p>
        {action}
      </div>
      {children}
    </div>
  )
}

const ON_DARK_BUTTON = 'text-white hover:bg-white/10 hover:text-white'

function PhotoBlock({ profile }: { profile: TeacherProfileDto }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const upload = useUploadTeacherPhoto(profile.teacher.id)
  const remove = useDeleteTeacherPhoto(profile.teacher.id)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const busy = processing || upload.isPending || remove.isPending

  const onFile = async (file: File | undefined) => {
    if (inputRef.current) inputRef.current.value = ''
    if (!file) return
    setPhotoError(null)
    setProcessing(true)
    try {
      const square = await cropToSquare(file)
      if (square.size > MAX_PHOTO_BYTES) setPhotoError('Фото має бути до 5 МБ.')
      else upload.mutate(square)
    } catch {
      setPhotoError('Не вдалося прочитати фото. Спробуйте JPG або PNG.')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="size-33 overflow-hidden rounded-full bg-white/10 ring-4 ring-white">
        {profile.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- проксі бекенду, next/image тут нічого не дає
          <img
            src={profile.photoUrl}
            alt={`${profile.teacher.lastName} ${profile.teacher.firstName}`}
            width={132}
            height={132}
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-3xl font-semibold select-none" aria-hidden>
            {initials(profile.teacher)}
          </div>
        )}
      </div>
      {profile.canEdit && (
        <div className="flex gap-1">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
          <Button
            variant="ghost"
            size="sm"
            className={ON_DARK_BUTTON}
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            <Camera size={14} />
            {busy && !remove.isPending ? 'Завантаження…' : profile.photoUrl ? 'Змінити фото' : 'Додати фото'}
          </Button>
          {profile.photoUrl && (
            <Button
              variant="ghost"
              size="sm"
              className={ON_DARK_BUTTON}
              aria-label="Видалити фото"
              disabled={busy}
              onClick={() => {
                if (window.confirm('Видалити фото?')) remove.mutate(undefined)
              }}
            >
              <Trash2 size={14} />
            </Button>
          )}
        </div>
      )}
      {photoError && <p className="text-center text-xs text-red-300">{photoError}</p>}
      {profile.canEdit && !photoError && (
        <p className="text-center text-xs text-white/60">Фото обріжеться до квадрата по центру.</p>
      )}
    </div>
  )
}

function ComponentsBlock({ profile }: { profile: TeacherProfileDto }) {
  const { items } = profile.components
  const groups = [
    { title: "Обов'язкові ОК", list: items.filter((c) => c.isMandatory) },
    { title: 'Вибіркові ОК', list: items.filter((c) => !c.isMandatory) },
  ].filter((g) => g.list.length > 0)

  return (
    <CardBlock label="Освітні компоненти">
      {groups.length === 0 && <p className="text-[15px]">—</p>}
      {groups.map((g) => (
        <div key={g.title} className="space-y-1.5 pt-1">
          <p className="text-xs text-white/60">{g.title}</p>
          <ul className="space-y-1.5 text-[15px]">
            {g.list.map((c) => (
              <li key={c.name}>{c.name}</li>
            ))}
          </ul>
        </div>
      ))}
    </CardBlock>
  )
}

function ContactRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-xs text-white/60">{label}</dt>
      <dd className="text-[15px] break-words">{children}</dd>
    </div>
  )
}

const LINK = 'underline-offset-4 hover:underline'

function ContactsBlock({ profile }: { profile: TeacherProfileDto }) {
  const [open, setOpen] = useState(false)

  return (
    <CardBlock
      label="Контактна інформація"
      action={
        profile.canEdit && (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Редагувати контакти"
            title="Редагувати контакти"
            className={cn('size-7', ON_DARK_BUTTON)}
            onClick={() => setOpen(true)}
          >
            <Pencil size={14} />
          </Button>
        )
      }
    >
      <dl className="space-y-3">
        <ContactRow label="Телефон">
          {profile.phone ? (
            <a href={`tel:${profile.phone.replace(/[^\d+]/g, '')}`} className={LINK}>
              {profile.phone}
            </a>
          ) : (
            '—'
          )}
        </ContactRow>
        <ContactRow label="E-mail">
          {profile.publicEmail ? (
            <a href={`mailto:${profile.publicEmail}`} className={cn(LINK, 'break-all')}>
              {profile.publicEmail}
            </a>
          ) : (
            '—'
          )}
        </ContactRow>
        <ContactRow label="Соціальні мережі">
          {profile.socialLinks.length === 0 ? (
            '—'
          ) : (
            <ul className="mt-1 flex flex-wrap gap-2">
              {profile.socialLinks.map((url) => {
                const { label, isTelegram } = socialLabel(url)
                const Icon = isTelegram ? Send : Globe
                return (
                  <li key={url}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={label}
                      title={label}
                      className="flex size-9 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
                    >
                      <Icon size={16} />
                    </a>
                  </li>
                )
              })}
            </ul>
          )}
        </ContactRow>
      </dl>
      <ProfileContactsDialog
        teacherId={profile.teacher.id}
        phone={profile.phone}
        publicEmail={profile.publicEmail}
        socialLinks={profile.socialLinks}
        open={open}
        onOpenChange={setOpen}
      />
    </CardBlock>
  )
}

function ProfileAside({ profile }: { profile: TeacherProfileDto }) {
  const t = profile.teacher
  return (
    <aside className="bg-brand-950 h-fit space-y-5 rounded-3xl px-5 py-6 text-white lg:sticky lg:top-22">
      <PhotoBlock profile={profile} />
      <div>
        <h1>
          <span className="block text-xl font-semibold">{t.lastName}</span>
          <span className="block font-medium">{[t.firstName, t.middleName].filter(Boolean).join(' ')}</span>
        </h1>
        {t.positionName && <p className="mt-1 text-sm text-white/70">{t.positionName.toLowerCase()}</p>}
        {!t.isActive && <p className="mt-1 text-sm text-white/70">не працює в коледжі</p>}
      </div>
      <CardBlock label="Підрозділ">
        <p className="text-[15px]">{t.chairName ?? '—'}</p>
      </CardBlock>
      <ComponentsBlock profile={profile} />
      <ContactsBlock profile={profile} />
    </aside>
  )
}

// ── Page ──────────────────────────────────────────────────────────

function ProfileSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[17rem_1fr]">
      <div className="border-border bg-card space-y-4 rounded-3xl border p-6">
        <Skeleton className="mx-auto size-33 rounded-full" />
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-24" />
      </div>
      <div className="space-y-6">
        {[0, 1, 2].map((i) => (
          <div key={i} className="border-border bg-card space-y-3 rounded-xl border p-6">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * Розмітка профілю. Публічна сторінка рендерить її на сервері лише для
 * перегляду (editable=false); кабінет (/profile, /teachers/[id]/edit) — з
 * кнопками редагування, якщо бекенд дозволяє (canEdit за сесією).
 */
export function TeacherProfileView({ profile, editable }: { profile: TeacherProfileDto; editable: boolean }) {
  // Блоки показують кнопки за profile.canEdit — у режимі перегляду гасимо його.
  const view = editable ? profile : { ...profile, canEdit: false }
  const pedagogical = TEACHER_PROFILE_SECTIONS.find((c) => c.key === 'PEDAGOGICAL_ACTIVITY')
  const publications = TEACHER_PROFILE_SECTIONS.find((c) => c.key === 'PUBLICATION')
  const rest = TEACHER_PROFILE_SECTIONS.filter((c) => c.key !== 'PEDAGOGICAL_ACTIVITY' && c.key !== 'PUBLICATION')

  return (
    <div className="grid gap-8 lg:grid-cols-[17rem_1fr]">
      <ProfileAside profile={view} />
      <div className="min-w-0 space-y-10">
        <EducationFacts profile={view} />
        {pedagogical && <EntriesSection profile={view} config={pedagogical} />}
        {publications && <EntriesSection profile={view} config={publications} />}
        <QualificationSection profile={view} />
        {rest.map((c) => (
          <EntriesSection key={c.key} profile={view} config={c} />
        ))}
        {view.canEdit && (
          <p className="text-muted-foreground text-xs">
            Посаду, підрозділ, категорію та звання оновлює синхронізація з ЄДЕБО.
          </p>
        )}
      </div>
    </div>
  )
}

/**
 * Редагування профілю в кабінеті: дані за сесією (canEdit від бекенду).
 * Без прав — той самий профіль лише для перегляду з поясненням.
 */
export function TeacherProfileEditor({ teacherId }: { teacherId: string }) {
  const { data: profile, isLoading, error, refetch } = useTeacherProfile(teacherId)

  if (isLoading) return <ProfileSkeleton />

  if (!profile) {
    const notFound = error instanceof ApiError && error.statusCode === 404
    return (
      <div className="flex flex-col items-center justify-center gap-4 px-4 py-24 text-center">
        <div className="max-w-xs space-y-1">
          <p className="text-base font-medium">{notFound ? 'Викладача не знайдено' : 'Помилка завантаження'}</p>
          {!notFound && error instanceof Error && <p className="text-muted-foreground text-sm">{error.message}</p>}
        </div>
        {!notFound && (
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Спробувати знову
          </Button>
        )}
      </div>
    )
  }

  const slug = profile.teacher.slug
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">
          {profile.canEdit
            ? 'Зміни одразу з’являються на публічній сторінці (оновлення — до 5 хвилин).'
            : 'Редагувати цей профіль можуть сам викладач і керівництво.'}
        </p>
        {slug && (
          <Button variant="outline" size="sm" asChild>
            <Link href={`/teachers/${slug}`} target="_blank">
              Публічна сторінка
              <ArrowUpRight size={14} />
            </Link>
          </Button>
        )}
      </div>
      <TeacherProfileView profile={profile} editable />
    </div>
  )
}
