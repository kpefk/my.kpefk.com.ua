import type { MetadataRoute } from 'next'

const SITE_URL = 'https://my.kpefk.com.ua'

// Публічна точка входу — /sign-in; решта сторінок за авторизацією і для бота
// перенаправляють на вхід, тож закривати їх тут не потрібно.
export default function robots(): MetadataRoute.Robots {
	return {
		rules: { userAgent: '*', allow: '/' },
		sitemap: `${SITE_URL}/sitemap.xml`,
		host: SITE_URL
	}
}
