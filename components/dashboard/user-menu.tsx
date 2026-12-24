"use client"

import Link from "next/link"
import { ChevronDown, KeyRound, Settings, User, type LucideIcon } from "lucide-react"
import { useState, type ReactNode } from "react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

interface UserMenuProps {
  name: string
  subtitle: string
  /** Фото з профілю прив'язаного викладача; без нього — ініціали */
  photoUrl?: string | null
}

function UserAvatar({
  name,
  photoUrl,
  className,
}: {
  name: string
  photoUrl?: string | null
  className?: string
}) {
  // Фото, яке не завантажилось (видалене на Drive тощо) — показуємо ініціали.
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  const initials = name
    .split(/[\s@]/) // розбиваємо і по пробілу і по @ (для email)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase()

  if (photoUrl && failedUrl !== photoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- проксі бекенду, next/image тут нічого не дає
      <img
        src={photoUrl}
        alt=""
        onError={() => setFailedUrl(photoUrl)}
        className={cn("size-9 rounded-full object-cover shrink-0 bg-muted", className)}
      />
    )
  }

  return (
    <div
      className={cn(
        "size-9 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-heading text-xs font-semibold shrink-0 select-none",
        className,
      )}
    >
      {initials}
    </div>
  )
}

function UserMenuItem({
  href,
  icon: Icon,
  children,
}: {
  href: string
  icon: LucideIcon
  children: ReactNode
}) {
  return (
    <DropdownMenuItem asChild className="group gap-3 rounded-xl px-2 py-2 text-sm font-medium">
      <Link href={href}>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-light text-primary transition-colors group-focus:bg-primary group-focus:text-primary-foreground">
          <Icon className="size-4" />
        </span>
        {children}
      </Link>
    </DropdownMenuItem>
  )
}

export function UserMenu({ name, subtitle, photoUrl }: UserMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="group flex items-center gap-2.5 rounded-xl p-1 sm:pr-2.5 outline-none transition-colors hover:bg-accent data-[state=open]:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
          aria-label="Меню користувача"
        >
          <UserAvatar name={name} photoUrl={photoUrl} />
          <div className="hidden md:block min-w-0 text-left leading-tight">
            <p className="text-sm font-semibold text-foreground truncate max-w-[180px]">
              {name}
            </p>
            <p className="text-xs text-muted-foreground truncate max-w-[180px]">{subtitle}</p>
          </div>
          <ChevronDown className="hidden sm:block size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-72 rounded-2xl p-2 shadow-floating">
        <div className="flex items-center gap-3 rounded-xl bg-muted/60 p-3">
          <UserAvatar name={name} photoUrl={photoUrl} className="size-10" />
          <div className="min-w-0 space-y-1">
            <p className="truncate text-sm font-semibold text-foreground">{name}</p>
            <span className="inline-flex rounded-full bg-primary-light px-2 py-0.5 text-xs font-medium text-primary">
              {subtitle}
            </span>
          </div>
        </div>

        <DropdownMenuSeparator className="-mx-2 my-2" />

        <UserMenuItem href="/profile" icon={User}>
          Відкрити профіль
        </UserMenuItem>
        <UserMenuItem href="/profile/settings" icon={Settings}>
          Перейти до налаштувань
        </UserMenuItem>
        <UserMenuItem href="/api-keys" icon={KeyRound}>
          API-ключі
        </UserMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
