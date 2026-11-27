"use client"

import Link from "next/link"
import Image from "next/image"
import { Bell, LogOut, Menu } from "lucide-react"
import { HeaderIconButton } from "@/components/dashboard/header-icon-button"
import { ThemeToggle } from "@/components/dashboard/theme-toggle"
import { UserMenu } from "@/components/dashboard/user-menu"
import { useLogout } from "@/features/auth/api"

interface HeaderProps {
  user: {
    name: string
    subtitle: string
  }
  onMenuClick: () => void
}

export function Header({ user, onMenuClick }: HeaderProps) {
  const logout = useLogout()

  const handleLogout = () => {
    logout.mutate()
  }

  return (
    <header className="flex h-16 shrink-0 items-center gap-2 border-b border-border bg-card px-4 md:px-6">
      {/* Hamburger — desktop only */}
      <HeaderIconButton
        onClick={onMenuClick}
        aria-label="Показати/приховати навігацію"
        className="hidden md:inline-flex"
      >
        <Menu className="size-5" />
      </HeaderIconButton>

      {/* Logo — mobile only */}
      <Link href="/dashboard" className="flex items-center gap-2.5 rounded-xl md:hidden">
        <Image
          src="/logo-dark.png"
          alt=""
          width={32}
          height={32}
          className="block dark:hidden"
        />
        <Image
          src="/logo-light.png"
          alt=""
          width={32}
          height={32}
          className="hidden dark:block"
        />
        <span className="font-heading text-sm font-semibold tracking-[-0.015em]">
          My<span className="text-primary">KPEFK</span>
        </span>
      </Link>

      <div className="flex-1" />

      <div className="flex items-center gap-1 rounded-2xl bg-muted/60 p-1">
        <ThemeToggle />
        <HeaderIconButton aria-label="Сповіщення" className="relative">
          <Bell className="size-5" />
          <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-gold-400 ring-2 ring-card" />
        </HeaderIconButton>
      </div>

      <div className="mx-1 hidden h-8 w-px bg-border sm:block" />

      <UserMenu name={user.name} subtitle={user.subtitle} />

      <HeaderIconButton
        onClick={handleLogout}
        aria-label="Вийти"
        className="hover:bg-destructive/10 hover:text-destructive"
      >
        <LogOut className="size-5" />
      </HeaderIconButton>
    </header>
  )
}