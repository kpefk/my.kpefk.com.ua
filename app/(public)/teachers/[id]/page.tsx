import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cache } from 'react'

import { TeacherProfileEditLink } from '@/features/teachers/components/profile/TeacherProfileEditLink'
import { TeacherProfileView } from '@/features/teachers/components/profile/TeacherProfileClient'
import type { TeacherProfileDto } from '@/features/teachers/types'
import { ENDPOINTS } from '@/lib/api/endpoints'
import { ServerApiError, serverGet } from '@/lib/api/server'
import { SITE_URL } from '@/lib/site'

/** Кеш сторінки й запиту — 5 хв: правка в кабінеті з'являється тут із цією затримкою. */
export const revalidate = 300

const COLLEGE_NAME = 'ВСП «Ковельський промислово-економічний фаховий коледж Луцького НТУ»'

interface PageProps {
  params: Promise<{ id: string }>
}

/** Профіль за UUID або slug; cache() — один запит на generateMetadata і сторінку. */
const getProfile = cache(async (idOrSlug: string): Promise<TeacherProfileDto | null> => {
  try {
    return await serverGet<TeacherProfileDto>(ENDPOINTS.STAFF.PROFILE(encodeURIComponent(idOrSlug)), {
      revalidate,
    })
  } catch (error) {
    // 400 — не UUID і не slug (сміття в адресі): для відвідувача це теж «не знайдено».
    if (error instanceof ServerApiError && (error.statusCode === 404 || error.statusCode === 400)) return null
    throw error
  }
})

function fullName(t: TeacherProfileDto['teacher']): string {
  return [t.lastName, t.firstName, t.middleName].filter(Boolean).join(' ')
}

function canonicalPath(profile: TeacherProfileDto): string {
  return `/teachers/${profile.teacher.slug ?? profile.teacher.id}`
}

/** Опис для пошуку/соцмереж: посада, підрозділ, кілька освітніх компонентів (≤ ~160 символів). */
function describe(profile: TeacherProfileDto): string {
  const t = profile.teacher
  const role = [t.positionName?.toLowerCase(), t.chairName].filter(Boolean).join(', ')
  const subjects = profile.components.items.slice(0, 3).map((c) => c.name)
  const parts = [
    `${fullName(t)} — ${role || 'викладач'} КПЕФК ЛНТУ.`,
    subjects.length > 0 ? `Викладає: ${subjects.join(', ')}.` : 'Освіта, кваліфікація, публікації та контакти.',
  ]
  const text = parts.join(' ')
  return text.length > 160 ? `${text.slice(0, 157).trimEnd()}…` : text
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  const profile = await getProfile(id)
  if (!profile) return { title: 'Викладача не знайдено', robots: { index: false } }

  const t = profile.teacher
  const name = fullName(t)
  const description = describe(profile)
  const url = canonicalPath(profile)

  return {
    title: name,
    description,
    alternates: { canonical: url },
    // Звільнених не індексуємо (і в sitemap їх немає), але сторінка відкривається.
    robots: t.isActive ? undefined : { index: false, follow: true },
    openGraph: {
      type: 'profile',
      url,
      title: `${name} — КПЕФК ЛНТУ`,
      description,
      firstName: t.firstName,
      lastName: t.lastName,
      ...(profile.photoUrl && {
        images: [{ url: profile.photoUrl, width: 800, height: 800, alt: name }],
      }),
    },
    twitter: { card: 'summary', title: name, description },
  }
}

/** schema.org/Person — розширений сніпет у пошуку. */
function personJsonLd(profile: TeacherProfileDto) {
  const t = profile.teacher
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: fullName(t),
    familyName: t.lastName,
    givenName: t.firstName,
    ...(t.middleName && { additionalName: t.middleName }),
    ...(t.positionName && { jobTitle: t.positionName }),
    ...(profile.photoUrl && { image: profile.photoUrl }),
    url: `${SITE_URL}${canonicalPath(profile)}`,
    ...(profile.publicEmail && { email: `mailto:${profile.publicEmail}` }),
    ...(profile.phone && { telephone: profile.phone }),
    ...(profile.socialLinks.length > 0 && { sameAs: profile.socialLinks }),
    ...(profile.components.items.length > 0 && {
      knowsAbout: profile.components.items.map((c) => c.name),
    }),
    ...(t.isActive && {
      worksFor: { '@type': 'CollegeOrUniversity', name: COLLEGE_NAME, url: 'https://kpefk.com.ua' },
    }),
  }
}

export default async function TeacherProfilePage({ params }: PageProps) {
  const { id } = await params
  const profile = await getProfile(id)
  if (!profile) notFound()

  return (
    <div className="max-w-6xl space-y-4 p-4 sm:p-6">
      <script
        type="application/ld+json"
        // JSON.stringify не екранує «<» — без заміни текст профілю міг би закрити тег.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd(profile)).replace(/</g, '\u003c') }}
      />
      <div className="flex justify-end empty:hidden">
        <TeacherProfileEditLink teacherId={profile.teacher.id} />
      </div>
      <TeacherProfileView profile={profile} editable={false} />
    </div>
  )
}
