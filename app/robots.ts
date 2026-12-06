import type { MetadataRoute } from 'next'

import { SITE_URL } from '@/lib/site'

// Публічні сторінки — /sign-in і профілі викладачів /teachers/<slug>; решта за
// авторизацією і для бота перенаправляє на вхід, тож закривати її тут не потрібно.
export default function robots(): MetadataRoute.Robots {
	return {
		rules: { userAgent: '*', allow: '/' },
		sitemap: `${SITE_URL}/sitemap.xml`,
		host: SITE_URL
	}
}
