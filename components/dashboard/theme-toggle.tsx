"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { HeaderIconButton } from "@/components/dashboard/header-icon-button"

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()

  // Обидві іконки рендеряться завжди, а видимість задає клас `dark:` — без стану mounted і гідраційного мерехтіння
  return (
    <HeaderIconButton
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      aria-label="Змінити тему"
    >
      <Moon className="size-5 dark:hidden" />
      <Sun className="hidden size-5 dark:block" />
    </HeaderIconButton>
  )
}
