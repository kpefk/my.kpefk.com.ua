'use client'

import { useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Camera, Globe, Mail, Pencil, Phone, RefreshCw, Send, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ApiError } from '@/types/api'

import {
  useDeleteTeacherPhoto,
  useSyncTeacherEducation,
  useTeacherProfile,
  useUploadTeacherPhoto,
} from '../../api'
import {
  formatDate,
  TEACHER_PROFILE_SECTIONS,
  type TeacherEducationDocumentDto,
  type TeacherProfileDto,
  type TeacherProfileEntryDto,
  type TeacherProfileSection,
} from '../../types'
import { ProfileContactsDialog } from './profile-contacts-dialog'
import { ProfileSectionDialog } from './profile-section-dialog'

const MAX_PHOTO_BYTES = 5 * 1024 * 1024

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

// ── Layout primitives ─────────────────────────────────────────────

function Section({
  title,
  action,
  children,
}: {
  title: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="border-border bg-card rounded-xl border p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-base font-medium">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function EditButton({ onClick, label = 'Редагувати' }: { onClick: () => void; label?: string }) {
  return (
    <Button variant="ghost" size="sm" onClick={onClick}>
      <Pencil size={14} />
      {label}
    </Button>
  )
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-muted-foreground text-sm">{children}</p>
}

function DefinitionRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[10rem_1fr] gap-3 py-1.5 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words">{value || '—'}</dd>
    </div>
  )
}

function Timeline({ entries }: { entries: TeacherProfileEntryDto[] }) {
  return (
    <ol className="space-y-3">
      {entries.map((e) => (
        <li key={e.id} className="grid grid-cols-[3.5rem_1fr] gap-3 text-sm">
          <span className="text-muted-foreground tabular-nums">{e.year ?? ''}</span>
          <span className="break-words whitespace-pre-line">{e.text}</span>
        </li>
      ))}
    </ol>
  )
}

// ── Sections ──────────────────────────────────────────────────────

function EducationDocument({ doc }: { doc: TeacherEducationDocumentDto }) {
  const isScience = !!doc.scienceDegree || !!doc.academicTitle
  return (
    <div className="border-border border-t pt-3 first:border-t-0 first:pt-0">
      <p className="text-sm font-medium">{doc.documentTypeName}</p>
      <dl>
        {isScience ? (
          <>
            {doc.scienceDegree && <DefinitionRow label="Науковий ступінь" value={doc.scienceDegree} />}
            {doc.scienceSpeciality && <DefinitionRow label="Спеціальність" value={doc.scienceSpeciality} />}
            {doc.dissertationTopic && <DefinitionRow label="Тема дисертації" value={doc.dissertationTopic} />}
            {doc.academicTitle && <DefinitionRow label="Вчене звання" value={doc.academicTitle} />}
          </>
        ) : (
          <>
            <DefinitionRow label="Закінчив(ла)" value={doc.issuedBy} />
            <DefinitionRow
              label="Дата закінчення"
              value={doc.documentDateGet ? formatDate(doc.documentDateGet) : doc.yearEnd}
            />
            <DefinitionRow
              label="Спеціальність"
              value={[doc.specialtyCode, doc.specialtyName].filter(Boolean).join(' ')}
            />
            <DefinitionRow label="Кваліфікація" value={doc.qualificationName} />
            {doc.awardTypeName && <DefinitionRow label="Відзнака" value={doc.awardTypeName} />}
          </>
        )}
      </dl>
    </div>
  )
}

function EducationSection({ profile }: { profile: TeacherProfileDto }) {
  const sync = useSyncTeacherEducation(profile.teacher.id)
  const docs = profile.educationDocuments
  const hasScienceDoc = docs.some((d) => d.scienceDegree || d.academicTitle)

  return (
    <Section
      title="Освіта"
      action={
        profile.canEdit && (
          <Button variant="ghost" size="sm" onClick={() => sync.mutate(undefined)} disabled={sync.isPending}>
            <RefreshCw size={14} className={sync.isPending ? 'animate-spin' : undefined} />
            Оновити з ЄДЕБО
          </Button>
        )
      }
    >
      <div className="space-y-3">
        {docs.length === 0 ? (
          <Empty>
            {profile.educationSyncedAt
              ? 'У ЄДЕБО немає документів про освіту для цієї особи.'
              : 'Дані ще не отримано з ЄДЕБО.'}
          </Empty>
        ) : (
          docs.map((doc) => <EducationDocument key={doc.id} doc={doc} />)
        )}

        <dl className="border-border border-t pt-3">
          <DefinitionRow label="Кваліфікаційна категорія" value={profile.teacher.skillName} />
          <DefinitionRow label="Педагогічне звання" value={profile.teacher.dignityNames} />
          {!hasScienceDoc && (
            <>
              <DefinitionRow label="Науковий ступінь" value={null} />
              <DefinitionRow label="Вчене звання" value={null} />
            </>
          )}
        </dl>

        <p className="text-muted-foreground text-xs">
          Документи — з ЄДЕБО
          {profile.educationSyncedAt && `, оновлено ${formatDate(profile.educationSyncedAt)}`}. Якщо щось
          неправильно, зверніться до відділу кадрів: виправлення вносять у ЄДЕБО.
        </p>
      </div>
    </Section>
  )
}

function ComponentsSection({ profile }: { profile: TeacherProfileDto }) {
  const { academicYear, items } = profile.components
  const mandatory = items.filter((c) => c.isMandatory)
  const elective = items.filter((c) => !c.isMandatory)

  return (
    <Section title={`Освітні компоненти, ${academicYear.replace('-', '–')} н. р.`}>
      {items.length === 0 ? (
        <Empty>Навантаження на цей навчальний рік ще не розподілено.</Empty>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2">
          {[
            { title: "Обов'язкові", list: mandatory },
            { title: 'Вибіркові', list: elective },
          ]
            .filter((g) => g.list.length > 0)
            .map((g) => (
              <div key={g.title}>
                <h3 className="text-muted-foreground mb-2 text-sm">{g.title}</h3>
                <ul className="space-y-1.5 text-sm">
                  {g.list.map((c) => (
                    <li key={c.name}>{c.name}</li>
                  ))}
                </ul>
              </div>
            ))}
        </div>
      )}
    </Section>
  )
}

function QualificationSection({ profile }: { profile: TeacherProfileDto }) {
  return (
    <Section title="Підвищення кваліфікації">
      {profile.qualificationUpgrades.length === 0 ? (
        <Empty>У ЄДЕБО ще немає відомостей про підвищення кваліфікації.</Empty>
      ) : (
        <ol className="space-y-3">
          {profile.qualificationUpgrades.map((u) => (
            <li key={u.id} className="grid grid-cols-[3.5rem_1fr] gap-3 text-sm">
              <span className="text-muted-foreground tabular-nums">{new Date(u.endDate).getFullYear()}</span>
              <div className="min-w-0">
                <p className="break-words">«{u.courseName}»</p>
                <p className="text-muted-foreground break-words">
                  {[
                    u.organizationName,
                    u.certificateNumber ? `${u.certificateNumber} від ${formatDate(u.endDate)}` : null,
                    `${u.hours} год.`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
      {profile.canEdit && (
        <p className="text-muted-foreground mt-4 text-xs">
          Дані з ЄДЕБО. Щоб додати чи виправити запис, зверніться до відділу кадрів.
        </p>
      )}
    </Section>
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

  // Порожні розділи бачить лише той, хто може їх заповнити.
  if (entries.length === 0 && !profile.canEdit) return null

  return (
    <Section title={config.title} action={profile.canEdit && <EditButton onClick={() => setOpen(true)} />}>
      {entries.length === 0 ? (
        <Empty>Ще не заповнено.</Empty>
      ) : config.withYear ? (
        <Timeline entries={entries} />
      ) : (
        <ul className="list-disc space-y-1.5 pl-5 text-sm">
          {entries.map((e) => (
            <li key={e.id} className="break-words">
              {e.text}
            </li>
          ))}
        </ul>
      )}
      <ProfileSectionDialog
        teacherId={profile.teacher.id}
        section={config.key as TeacherProfileSection}
        title={config.title}
        withYear={config.withYear}
        placeholder={config.placeholder}
        entries={entries}
        open={open}
        onOpenChange={setOpen}
      />
    </Section>
  )
}

// ── Aside: photo, name, contacts ──────────────────────────────────

function PhotoBlock({ profile }: { profile: TeacherProfileDto }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const upload = useUploadTeacherPhoto(profile.teacher.id)
  const remove = useDeleteTeacherPhoto(profile.teacher.id)
  const [sizeError, setSizeError] = useState(false)
  const busy = upload.isPending || remove.isPending

  const onFile = (file: File | undefined) => {
    if (!file) return
    setSizeError(file.size > MAX_PHOTO_BYTES)
    if (file.size <= MAX_PHOTO_BYTES) upload.mutate(file)
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className="space-y-2">
      <div className="bg-muted relative aspect-[3/4] w-full overflow-hidden rounded-lg">
        {profile.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- проксі бекенду, next/image тут нічого не дає
          <img
            src={profile.photoUrl}
            alt={`${profile.teacher.lastName} ${profile.teacher.firstName}`}
            className="size-full object-cover"
          />
        ) : (
          <div className="text-muted-foreground flex size-full items-center justify-center text-4xl font-medium select-none">
            {initials(profile.teacher)}
          </div>
        )}
      </div>
      {profile.canEdit && (
        <div className="flex gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
          <Button variant="outline" size="sm" className="flex-1" disabled={busy} onClick={() => inputRef.current?.click()}>
            <Camera size={14} />
            {upload.isPending ? 'Завантаження…' : profile.photoUrl ? 'Змінити фото' : 'Додати фото'}
          </Button>
          {profile.photoUrl && (
            <Button
              variant="ghost"
              size="sm"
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
      {sizeError && <p className="text-destructive text-xs">Фото має бути до 5 МБ.</p>}
    </div>
  )
}

function ContactsBlock({ profile }: { profile: TeacherProfileDto }) {
  const [open, setOpen] = useState(false)
  const hasAny = !!profile.phone || !!profile.publicEmail || profile.socialLinks.length > 0

  return (
    <div className="border-border space-y-3 border-t pt-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">Контакти</h2>
        {profile.canEdit && <EditButton onClick={() => setOpen(true)} />}
      </div>
      {!hasAny && <Empty>Не вказано.</Empty>}
      <ul className="space-y-2 text-sm">
        {profile.phone && (
          <li className="flex items-center gap-2">
            <Phone size={14} className="text-muted-foreground shrink-0" />
            <a href={`tel:${profile.phone.replace(/[^\d+]/g, '')}`} className="hover:underline">
              {profile.phone}
            </a>
          </li>
        )}
        {profile.publicEmail && (
          <li className="flex items-center gap-2">
            <Mail size={14} className="text-muted-foreground shrink-0" />
            <a href={`mailto:${profile.publicEmail}`} className="break-all hover:underline">
              {profile.publicEmail}
            </a>
          </li>
        )}
        {profile.socialLinks.map((url) => {
          const { label, isTelegram } = socialLabel(url)
          const Icon = isTelegram ? Send : Globe
          return (
            <li key={url} className="flex items-center gap-2">
              <Icon size={14} className="text-muted-foreground shrink-0" />
              <a href={url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                {label}
              </a>
            </li>
          )
        })}
      </ul>
      <ProfileContactsDialog
        teacherId={profile.teacher.id}
        phone={profile.phone}
        publicEmail={profile.publicEmail}
        socialLinks={profile.socialLinks}
        open={open}
        onOpenChange={setOpen}
      />
    </div>
  )
}

function ProfileAside({ profile }: { profile: TeacherProfileDto }) {
  const t = profile.teacher
  return (
    <aside className="border-border bg-card h-fit space-y-4 rounded-xl border p-6 lg:sticky lg:top-6">
      <PhotoBlock profile={profile} />
      <div className="space-y-1">
        <h1 className="text-xl leading-tight font-medium">
          {t.lastName}
          <span className="block font-normal">{[t.firstName, t.middleName].filter(Boolean).join(' ')}</span>
        </h1>
        {t.positionName && <p className="text-muted-foreground text-sm">{t.positionName}</p>}
        {!t.isActive && <p className="text-muted-foreground text-sm">Не працює в коледжі</p>}
      </div>
      {t.chairName && (
        <div className="border-border space-y-1 border-t pt-4">
          <h2 className="text-muted-foreground text-xs">Підрозділ</h2>
          <p className="text-sm">{t.chairName}</p>
        </div>
      )}
      <ContactsBlock profile={profile} />
    </aside>
  )
}

// ── Page ──────────────────────────────────────────────────────────

function ProfileSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
      <div className="border-border bg-card space-y-4 rounded-xl border p-6">
        <Skeleton className="aspect-[3/4] w-full rounded-lg" />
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

export function TeacherProfileClient() {
  const params = useParams()
  const router = useRouter()
  const teacherId = typeof params.id === 'string' ? params.id : ''
  const { data: profile, isLoading, error, refetch } = useTeacherProfile(teacherId)

  if (isLoading) {
    return (
      <div className="max-w-6xl p-4 sm:p-6">
        <ProfileSkeleton />
      </div>
    )
  }

  if (!profile) {
    const notFound = error instanceof ApiError && error.statusCode === 404
    return (
      <div className="flex flex-col items-center justify-center gap-4 px-4 py-24 text-center">
        <div className="max-w-xs space-y-1">
          <p className="text-base font-medium">{notFound ? 'Викладача не знайдено' : 'Помилка завантаження'}</p>
          <p className="text-muted-foreground text-sm">
            {notFound ? 'Можливо, посилання застаріло.' : error instanceof Error ? error.message : ''}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => (notFound ? router.back() : refetch())}>
          {notFound ? 'Назад' : 'Спробувати знову'}
        </Button>
      </div>
    )
  }

  const [first, ...restSections] = TEACHER_PROFILE_SECTIONS

  return (
    <div className="max-w-6xl p-4 sm:p-6">
      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        <ProfileAside profile={profile} />
        <div className="min-w-0 space-y-6">
          <ComponentsSection profile={profile} />
          <EducationSection profile={profile} />
          {first && <EntriesSection profile={profile} config={first} />}
          {restSections
            .filter((s) => s.key === 'PUBLICATION')
            .map((s) => (
              <EntriesSection key={s.key} profile={profile} config={s} />
            ))}
          <QualificationSection profile={profile} />
          {restSections
            .filter((s) => s.key !== 'PUBLICATION')
            .map((s) => (
              <EntriesSection key={s.key} profile={profile} config={s} />
            ))}
          {profile.canEdit && (
            <p className="text-muted-foreground text-xs">
              Посаду, підрозділ, категорію та звання оновлює синхронізація з ЄДЕБО.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
