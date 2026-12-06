"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Calendar, ClipboardList, LayoutDashboard, Menu } from "lucide-react";

import type { UserRole } from "@/lib/types/user-role.types";
import { cn } from "@/lib/utils";
import { useUser } from "@/store/auth.store";

interface Tab {
  href: string;
  icon: React.ElementType;
  label: string;
  /** Ролі, яким видно таб; без поля — усім. Узгоджено з ролями пунктів сайдбару. */
  roles?: readonly UserRole[];
}

const PRIVILEGED_ROLES: readonly UserRole[] = [
  "HEAD_OF_DEPARTMENT",
  "DEPUTY_DIRECTOR",
  "DIRECTOR",
  "ADMINISTRATOR",
];

const TABS: Tab[] = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Головна" },
  {
    href: "/schedule",
    icon: Calendar,
    label: "Розклад",
    roles: ["STUDENT", "TEACHER", "SCHEDULE_DISPATCHER", ...PRIVILEGED_ROLES],
  },
  { href: "/grades", icon: BarChart3, label: "Оцінки", roles: ["STUDENT", "TEACHER"] },
  {
    href: "/assignments",
    icon: ClipboardList,
    label: "Завдання",
    roles: ["STUDENT", "TEACHER", ...PRIVILEGED_ROLES],
  },
];

interface BottomTabBarProps {
  menuOpen: boolean;
  /** Відкриває шторку з повною навігацією (сайдбар). */
  onMenuClick: () => void;
}

export function BottomTabBar({ menuOpen, onMenuClick }: BottomTabBarProps) {
  const pathname = usePathname();
  const user = useUser();

  if (!user) return null;

  const tabs = TABS.filter((tab) => !tab.roles || tab.roles.includes(user.role));
  const itemClass = (active: boolean) =>
    cn(
      "flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors",
      active ? "text-primary" : "text-muted-foreground"
    );

  return (
    <nav
      aria-label="Швидка навігація"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-card border-t border-border flex h-16 safe-bottom"
    >
      {tabs.map(({ href, icon: Icon, label }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={itemClass(active)}
          >
            <Icon className="w-5 h-5 shrink-0" />
            <span className="text-[10px] font-medium leading-none">{label}</span>
          </Link>
        );
      })}

      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Відкрити меню навігації"
        aria-expanded={menuOpen}
        className={itemClass(menuOpen)}
      >
        <Menu className="w-5 h-5 shrink-0" />
        <span className="text-[10px] font-medium leading-none">Меню</span>
      </button>
    </nav>
  );
}
