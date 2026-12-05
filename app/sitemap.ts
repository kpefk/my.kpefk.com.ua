import type { MetadataRoute } from 'next'

const SITE_URL = 'https://my.kpefk.com.ua'

// Індексуємо лише публічну сторінку входу — решта платформи доступна після авторизації.
export default function sitemap(): MetadataRoute.Sitemap {
	return [
		{
			url: `${SITE_URL}/sign-in`,
			changeFrequency: 'monthly',
			priority: 1
		}
	]
}
