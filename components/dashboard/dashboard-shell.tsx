"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { useAuthStore } from "@/store/auth.store"
import { Header } from "@/components/dashboard/header"
import { Sidebar } from "@/components/dashboard/sidebar"
import { BottomTabBar } from "@/components/dashboard/bottom-tab-bar"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { USER_ROLE_LABELS } from "@/lib/types/user-role.types"

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { user } = useAuthStore()
  const [collapsed, setCollapsed] = useState(false)
  const pathname = usePathname()
  // Шлях, на якому відкрили мобільну шторку: зміна маршруту (зокрема «назад»
  // у браузері) закриває її без setState в ефекті.
  const [mobileNavPath, setMobileNavPath] = useState<string | null>(null)
  const mobileNavOpen = mobileNavPath === pathname
  const setMobileNavOpen = (open: boolean) => setMobileNavPath(open ? pathname : null)

  // Якщо вікно розширили до десктопу з відкритою шторкою — закриваємо її.
  useEffect(() => {
    const mql = window.matchMedia("(min-width: 768px)")
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileNavPath(null)
    }
    mql.addEventListener("change", onChange)
    return () => mql.removeEventListener("change", onChange)
  }, [])

  // AuthGuard гарантує що user !== null, але TypeScript потребує type narrowing
  if (!user) return null

  // ── Дані для шапки залежно від ролі ──────────────────────────────
  const roleLabel = USER_ROLE_LABELS[user.role] ?? user.role
  const emailLogin = user.email.split("@")[0] ?? user.email
  // ПІБ прив'язаного викладача — для будь-якої ролі (керівництво, диспетчер,
  // адміністратор теж можуть мати профіль викладача).
  const teacherName = user.teacher
    ? [user.teacher.lastName, user.teacher.firstName, user.teacher.middleName]
        .filter(Boolean)
        .join(" ")
    : ""

  let headerUser: { name: string; subtitle: string; photoUrl?: string | null }

  if (user.role === "STUDENT") {
    // Студент — ПІБ та група
    headerUser = {
      name: user.student?.personFIO || emailLogin,
      subtitle: user.student?.groupName
        ? `Студент ${user.student.groupName}`
        : "Студент",
    }
  } else if (teacherName) {
    // Викладач — посада; інші ролі — системна роль (вона визначає доступ)
    headerUser = {
      name: teacherName,
      photoUrl: user.teacher?.photoUrl,
      subtitle:
        (user.role === "TEACHER" && user.teacher?.positionName) || roleLabel,
    }
  } else {
    // Без прив'язаного викладача: логін для TEACHER, email для решти
    headerUser = {
      name: user.role === "TEACHER" ? emailLogin : user.email,
      subtitle: roleLabel,
    }
  }

  return (
    <div className="flex h-svh overflow-hidden bg-background">
      {/* Sidebar — desktop only */}
      <div className="hidden md:block h-full shrink-0">
        <Sidebar collapsed={collapsed} />
      </div>

      {/* Main */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Header
          user={headerUser}
          onMenuClick={() => setCollapsed((c) => !c)}
        />
        <main className="flex-1 overflow-y-auto pb-16 md:pb-0">
          {children}
        </main>
      </div>

      {/* Sidebar — mobile drawer */}
      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent
          side="left"
          className="w-[min(18rem,85vw)] gap-0 p-0 md:hidden"
        >
          <SheetTitle className="sr-only">Навігація</SheetTitle>
          <Sidebar
            collapsed={false}
            className="w-full border-r-0"
            onNavigate={() => setMobileNavOpen(false)}
          />
        </SheetContent>
      </Sheet>

      {/* Bottom tab bar — mobile only */}
      <BottomTabBar
        menuOpen={mobileNavOpen}
        onMenuClick={() => setMobileNavOpen(true)}
      />
    </div>
  )
}