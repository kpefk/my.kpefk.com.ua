import Link from 'next/link'
import { LogIn } from 'lucide-react'

import { LogoProduct } from '@/components/brand/logo'
import { ThemeToggle } from '@/components/dashboard/theme-toggle'
import { Button } from '@/components/ui/button'

/** Оболонка публічних сторінок для гостя: лише логотип, тема й вхід. */
export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-background flex min-h-svh flex-col">
      <header className="border-border bg-background/95 supports-[backdrop-filter]:bg-background/80 sticky top-0 z-30 border-b backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" aria-label="MyKPEFK">
            <LogoProduct className="h-9" />
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild size="sm">
              <Link href="/sign-in">
                <LogIn size={16} />
                Увійти
              </Link>
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1">{children}</main>
      <footer className="border-border text-muted-foreground border-t py-6 text-center text-xs">
        Фаховий коледж ЛНТУ · <a className="hover:text-foreground underline-offset-4 hover:underline" href="https://kpefk.com.ua">kpefk.com.ua</a>
      </footer>
    </div>
  )
}
