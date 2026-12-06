import type { MetadataRoute } from 'next'

import { ENDPOINTS } from '@/lib/api/endpoints'
import { serverGet } from '@/lib/api/server'
import { SITE_URL } from '@/lib/site'

/** Перебудова раз на годину: нові викладачі й правки профілів. */
export const revalidate = 3600

interface TeacherSitemapEntry {
	slug: string
	updatedAt: string | null
}

/** Публічні профілі викладачів; бекенд недоступний — sitemap без них, а не 500. */
async function teacherEntries(): Promise<MetadataRoute.Sitemap> {
	try {
		const teachers = await serverGet<TeacherSitemapEntry[]>(ENDPOINTS.STAFF.PROFILES_SITEMAP, {
			revalidate
		})
		return teachers.map(t => ({
			url: `${SITE_URL}/teachers/${t.slug}`,
			...(t.updatedAt && { lastModified: new Date(t.updatedAt) }),
			changeFrequency: 'monthly' as const,
			priority: 0.7
		}))
	} catch (error) {
		console.error('sitemap: не вдалося отримати профілі викладачів', error)
		return []
	}
}

// Індексуємо сторінку входу й публічні профілі викладачів — решта платформи за авторизацією.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
	return [
		{
			url: `${SITE_URL}/sign-in`,
			changeFrequency: 'monthly',
			priority: 1
		},
		...(await teacherEntries())
	]
}
