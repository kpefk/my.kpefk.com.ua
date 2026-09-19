'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  BookMarked,
  BookOpenCheck,
  Building2,
  CalendarRange,
  Check,
  ChevronDown,
  ClipboardPen,
  GraduationCap,
  Info,
  Library,
  School,
  UserSearch,
  Users,
  type LucideIcon,
} from 'lucide-react'

import { cn } from '@/lib/utils'

import type { AdminDashboardStats } from '../types'

interface SetupTask {
  key: string
  icon: LucideIcon
  title: string
  description: string
  /** Шлях у застосунку так, як його бачить користувач у меню. */
  path: string
  href: string
  done: boolean
  /** Уточнення, яке видно лише поки крок не виконано. */
  note?: string
}

interface SetupStep {
  key: string
  title: string
  tasks: SetupTask[]
}

/**
 * Кроки відтворюють реальний ланцюжок залежностей системи, а не довільний
 * перелік: без даних ЄДЕБО немає груп і викладачів, без опублікованого
 * навчального плану не створити робочий план, без робочого плану — навантаження,
 * без підтвердженого навантаження — розклад.
 */
function buildSteps(stats: AdminDashboardStats): SetupStep[] {
  const { setup, students, teachers, groups, users } = stats

  return [
    {
      key: 'edbo',
      title: 'Крок 1. Дані закладу з ЄДЕБО',
      tasks: [
        {
          key: 'university',
          icon: Building2,
          title: 'Підтягніть картку закладу',
          description:
            'Назва, ЄДРПОУ та реквізити керівника — використовуються в дипломах і звітах.',
          path: 'Про заклад → Синхронізувати з ЄДЕБО',
          href: '/institution',
          done: setup.university > 0,
        },
        {
          key: 'contingent',
          icon: GraduationCap,
          title: 'Синхронізуйте студентів і викладачів',
          description:
            'Контингент не вводиться вручну — він приходить з ЄДЕБО. Навчальні групи створюються автоматично з даних студентів.',
          path: 'Список студентів → Синхронізувати з ЄДЕБО',
          href: '/students',
          done: students.total > 0 && teachers.total > 0,
          note: 'Повний прохід робить один запит на кожного студента — виконуйте його поза піковими годинами. Далі синхронізація йде автоматично щодня о 02:00.',
        },
        {
          key: 'classrooms',
          icon: School,
          title: 'Додайте навчальні кабінети',
          description:
            'Потрібні конструктору розкладу: без них заняття нікуди ставити.',
          path: 'Навчальні кабінети → Додати',
          href: '/classrooms',
          done: setup.classrooms > 0,
        },
      ],
    },
    {
      key: 'academic',
      title: 'Крок 2. Академічна структура',
      tasks: [
        {
          key: 'programs',
          icon: BookMarked,
          title: 'Внесіть спеціальності та освітні програми',
          description:
            'ОПП — основа навчального плану. Для спеціальності вкажіть нормативний обсяг ЄКТС зі стандарту ФПО.',
          path: 'Список ОПП → Додати',
          href: '/educational-programs',
          done: setup.educationalPrograms > 0,
          note: 'Без нормативного обсягу перевірка плану пропустить звірку зі стандартом і лише попередить.',
        },
        {
          key: 'curriculum',
          icon: Library,
          title: 'Створіть і опублікуйте навчальний план',
          description:
            'План складається окремо для кожної ОПП, форми навчання, основи вступу та року вступу.',
          path: 'Навчальні плани → Створити → Версія → Опублікувати',
          href: '/academic-plans',
          done: setup.publishedCurriculumVersions > 0,
          note: 'Публікація вимагає реквізитів наказу про затвердження і проходження нормативних перевірок (Наказ МОН № 510). Після публікації версія незмінна — правки вносяться новою версією.',
        },
        {
          key: 'assignments',
          icon: Users,
          title: "Прив'яжіть групи до версій планів",
          description:
            'Саме ця прив’язка визначає, за яким планом навчається кожна група.',
          path: 'Навчальні плани → Версія → Групи',
          href: '/academic-plans',
          done: setup.groupCurriculumAssignments > 0,
        },
        {
          key: 'working',
          icon: ClipboardPen,
          title: 'Сформуйте робочі навчальні плани',
          description:
            'РНП розподіляє години плану по видах занять на конкретний навчальний рік.',
          path: 'Навчальні плани → Робочі плани → Створити',
          href: '/academic-plans',
          done: setup.workingCurricula > 0,
        },
      ],
    },
    {
      key: 'process',
      title: 'Крок 3. Навантаження та розклад',
      tasks: [
        {
          key: 'load',
          icon: BookOpenCheck,
          title: 'Розподіліть і затвердіть педагогічне навантаження',
          description:
            'Навантаження генерується з робочого плану за нормами часу, далі підтверджується наказом.',
          path: 'Педагогічне навантаження → Згенерувати → Підтвердити наказом',
          href: '/teacher-load',
          done: setup.confirmedTeacherLoad > 0,
          note: 'Наказ підписує директор (ст. 60 Закону № 2745-VIII). Перед підтвердженням система покаже нормативні зауваження — перегляньте їх.',
        },
        {
          key: 'schedule',
          icon: CalendarRange,
          title: 'Складіть і опублікуйте розклад',
          description:
            'Доки розклад у чернетці, студенти та викладачі його не бачать.',
          path: 'Конструктор розкладу → Згенерувати → Опублікувати',
          href: '/schedule/builder',
          done: setup.publishedSchedules > 0,
          note: 'Потрібен користувач із роллю «Диспетчер розкладу» або права адміністратора.',
        },
      ],
    },
    {
      key: 'access',
      title: 'Крок 4. Доступи та відповідальні',
      tasks: [
        {
          key: 'users',
          icon: UserSearch,
          title: 'Створіть облікові записи співробітників',
          description:
            'Заступник директора, диспетчер розкладу, завідувачі відділень — кожен бачить лише свій розділ.',
          path: 'Список користувачів → Додати',
          href: '/users',
          done: users.total > 1,
          note: 'Зараз у системі лише ваш обліковий запис.',
        },
        {
          key: 'curators',
          icon: Users,
          title: 'Призначте кураторів групам',
          description:
            'Куратор веде контакти батьків і журнал своєї групи.',
          path: 'Навчальні групи → Група → Куратор',
          href: '/academic-groups',
          done: groups.active > 0 && groups.withoutCurator === 0,
          note:
            groups.active > 0
              ? `Без куратора: ${groups.withoutCurator} з ${groups.active} активних груп.`
              : 'Групи з’являться після синхронізації студентів.',
        },
      ],
    },
  ]
}

function TaskRow({ task }: { task: SetupTask }) {
  const Icon = task.icon

  return (
    <div
      className={cn(
        'rounded-xl border p-4 transition-colors',
        task.done ? 'border-border bg-muted/30' : 'border-border bg-card',
      )}
    >
      <div className="flex items-start gap-3">
        <Icon
          size={18}
          className={cn('mt-0.5 shrink-0', task.done ? 'text-muted-foreground' : 'text-primary')}
        />

        <div className="min-w-0 flex-1">
          <h3
            className={cn(
              'text-sm font-semibold',
              task.done && 'text-muted-foreground',
            )}
          >
            {task.title}
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">{task.description}</p>

          <Link
            href={task.href}
            className="mt-2 inline-block text-xs text-primary hover:underline"
          >
            {task.path}
          </Link>

          {!task.done && task.note && (
            <div className="mt-3 flex items-start gap-2 rounded-lg border-l-2 border-primary/50 bg-primary/5 px-3 py-2">
              <Info size={13} className="mt-0.5 shrink-0 text-primary" />
              <p className="text-xs text-muted-foreground">{task.note}</p>
            </div>
          )}
        </div>

        <span
          className={cn(
            'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border',
            task.done
              ? 'border-transparent bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
              : 'border-dashed border-muted-foreground/40',
          )}
          aria-label={task.done ? 'Виконано' : 'Не виконано'}
        >
          {task.done && <Check size={12} strokeWidth={3} />}
        </span>
      </div>
    </div>
  )
}

function StepBlock({ step, defaultOpen }: { step: SetupStep; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  const done = step.tasks.filter((t) => t.done).length

  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 bg-muted/40 px-4 py-3 text-left transition-colors hover:bg-muted/60"
        aria-expanded={open}
      >
        <ChevronDown
          size={16}
          className={cn('shrink-0 text-muted-foreground transition-transform', !open && '-rotate-90')}
        />
        <span className="text-sm font-semibold">{step.title}</span>
        <span className="ml-auto shrink-0 text-xs text-muted-foreground">
          {done} / {step.tasks.length}
        </span>
      </button>

      {open && (
        <div className="space-y-3 p-3">
          {step.tasks.map((task) => (
            <TaskRow key={task.key} task={task} />
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * Чек-лист первинного налаштування системи.
 *
 * Статус кожного кроку визначається реальними даними (`stats.setup`), а не
 * збереженим прапорцем: якщо дані видалять, крок знову стане невиконаним.
 */
export function SetupGuide({ stats }: { stats: AdminDashboardStats }) {
  const steps = buildSteps(stats)
  const tasks = steps.flatMap((s) => s.tasks)
  const done = tasks.filter((t) => t.done).length
  const total = tasks.length
  const allDone = done === total

  // Розгортаємо перший крок, у якому щось лишилось; решту тримаємо згорнутими,
  // щоб чек-лист не займав увесь екран.
  const firstIncomplete = steps.find((s) => s.tasks.some((t) => !t.done))

  const [dismissed, setDismissed] = useState(false)
  if (allDone && dismissed) return null

  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold">Налаштування системи</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {allDone
              ? 'Усі кроки виконано — система готова до роботи.'
              : 'Пройдіть кроки послідовно: кожен наступний спирається на дані попереднього.'}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <span className="text-xs font-medium tabular-nums text-muted-foreground">
            {done} / {total}
          </span>
          {allDone && (
            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="text-xs text-primary hover:underline"
            >
              Приховати
            </button>
          )}
        </div>
      </div>

      <div
        className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuenow={done}
        aria-valuemin={0}
        aria-valuemax={total}
      >
        <div
          className={cn(
            'h-full rounded-full transition-all',
            allDone ? 'bg-emerald-500' : 'bg-primary',
          )}
          style={{ width: `${total > 0 ? (done / total) * 100 : 0}%` }}
        />
      </div>

      <div className="space-y-3">
        {steps.map((step) => (
          <StepBlock
            key={step.key}
            step={step}
            defaultOpen={firstIncomplete ? step.key === firstIncomplete.key : false}
          />
        ))}
      </div>
    </section>
  )
}
