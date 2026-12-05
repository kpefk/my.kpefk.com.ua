import type { Metadata } from 'next'
import { IBM_Plex_Mono, IBM_Plex_Sans, Source_Serif_4 } from 'next/font/google'
import { Providers } from './providers'
import { Preloader } from '@/components/preloader'
import { cn } from '@/lib/utils'
import './globals.css'

// Інтерфейс — IBM Plex Sans: стриманий гротеск із повною українською кирилицею
const plexSans = IBM_Plex_Sans({
	variable: '--font-plex-sans',
	subsets: ['latin', 'cyrillic', 'cyrillic-ext'],
	display: 'swap'
})

// Заголовки — Source Serif 4: академічна антиква з оптичними розмірами
const sourceSerif = Source_Serif_4({
	variable: '--font-source-serif',
	subsets: ['latin', 'cyrillic', 'cyrillic-ext'],
	axes: ['opsz'],
	display: 'swap'
})

const plexMono = IBM_Plex_Mono({
	variable: '--font-plex-mono',
	weight: ['400', '500'],
	subsets: ['latin', 'cyrillic', 'cyrillic-ext'],
	display: 'swap'
})

export const metadata: Metadata = {
	metadataBase: new URL('https://my.kpefk.com.ua'),
	title: {
		template: '%s | MyKPEFK',
		default: 'MyKPEFK — цифрова платформа КПЕФК ЛНТУ'
	},
	description:
		'MyKPEFK — цифрова платформа для студентів та викладачів КПЕФК ЛНТУ. Розклад занять, електронний кабінет, успішність та керування навчальним процесом онлайн.',
	keywords: [
		'КПЕФК',
		'КПЕФК ЛНТУ',
		'Ковельський коледж',
		'коледж Ковель',
		'студентський портал КПЕФК',
		'розклад занять КПЕФК',
		'електронний кабінет студента',
		'навчальний портал ЛНТУ',
		'особистий кабінет студента',
		'успішність студента онлайн'
	],
	category: 'education',
	// canonical задається на рівні сторінки: глобальний canonical на корінь
	// оголошував кожну сторінку дублем головної.
	authors: [
		{ name: 'MyKPEFK Dev Team', url: 'https://github.com/kpefk' },
		{ name: 'Tymchenko Serhii', url: 'https://github.com/ts03-coder' },
		{ name: 'Tymchenko Mariia', url: 'https://github.com/tm05-front' },
		{ name: 'mickey', url: 'https://github.com/mccormickk' }
	],
	creator: 'MyKPEFK Dev Team',
	publisher: 'ВСП "Ковельський промислово-економічний фаховий коледж Луцького НТУ"',
	robots: {
		index: true,
		follow: true,
		googleBot: {
			index: true,
			follow: true,
			'max-snippet': -1,
			'max-image-preview': 'large'
		}
	},
	openGraph: {
		type: 'website',
		locale: 'uk_UA',
		url: 'https://my.kpefk.com.ua',
		siteName: 'MyKPEFK',
		title: 'MyKPEFK — цифрова платформа КПЕФК ЛНТУ',
		description:
			'MyKPEFK — цифрова платформа для студентів та викладачів КПЕФК ЛНТУ. Розклад занять, електронний кабінет, успішність та керування навчальним процесом онлайн.',
		images: [
			{
				url: 'https://my.kpefk.com.ua/og-image.png',
				width: 1200,
				height: 630,
				alt: 'MyKPEFK — цифрова платформа КПЕФК ЛНТУ',
				type: 'image/png'
			}
		]
	},
	verification: {
		google: process.env.GOOGLE_SITE_VERIFICATION
	}
}

export default function RootLayout({
	children
}: Readonly<{
	children: React.ReactNode
}>) {
	return (
		<html
			lang='uk'
			suppressHydrationWarning
			className={cn('h-full', 'antialiased', plexSans.variable, sourceSerif.variable, plexMono.variable, 'font-sans')}
		>
			<body className='flex min-h-full flex-col'>
				<Providers>
					<Preloader />
					{children}
				</Providers>
			</body>
		</html>
	)
}
