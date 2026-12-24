# MyKPEFK — Frontend

> Клієнтський додаток інформаційної системи управління освітнім процесом Ковельського промислово-економічного фахового коледжу ЛНТУ (КПЕФК)

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

![Сторінка входу MyKPEFK](docs/screenshots/sign-in.png)

Copyright (C) 2026  Tymchenko Serhii

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed WITHOUT ANY WARRANTY; without even the implied
warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
See the GNU Affero General Public License for more details.

---

## Про систему

**MyKPEFK** — це інформаційна система управління освітнім процесом закладу фахової передвищої освіти (ФПО). Система побудована відповідно до вимог Закону України «Про фахову передвищу освіту» (№2745-VIII) та спрямована на автоматизацію адміністративних процесів коледжу: від синхронізації студентів і викладачів з ЄДЕБО до формування навчальних планів, розподілу навантаження та вибіркових дисциплін.

### Юридична основа

Система враховує вимоги таких нормативних актів:

| Документ | Що регулює в системі |
|----------|----------------------|
| **Закон №2745-VIII** «Про фахову передвищу освіту» | Рівень та ступінь ФПО (фаховий молодший бакалавр), освітньо-професійні програми, структура закладу, навчальні плани, навантаження (ст. 47-60) |
| **Закон №2145-VIII** «Про освіту» | Загальні засади освітньої діяльності, якість освіти, мова освітнього процесу |
| **Закон №1556-VII** «Про вищу освіту» | Стандарти освіти, кредитна система ЄКТС, академічна мобільність (застосовується субсидіарно) |
| **Наказ МОН №510** (02.05.2023) | Типове положення про організацію освітнього процесу в закладах ФПО: форми здобуття освіти, види занять, оцінювання, бюджет часу (1800 год/рік, 60 кредитів ЄКТС) |
| **Наказ МОН №686** (18.06.2021) | Норми часу для планування та обліку навчальної роботи педагогічних працівників: 720 год/ставку, академічна година 45 хв |
| **Наказ МОН №472** (24.05.2022) | Зміни до норм часу: уточнення поділу на підгрупи, норми для практик |

### Ключові поняття ФПО в системі

- **Фаховий молодший бакалавр** — освітньо-професійний ступінь, що здобувається на рівні ФПО
- **Освітньо-професійна програма (ОПП)** — єдиний комплекс освітніх компонентів для підготовки фахівця
- **Кредит ЄКТС** — одиниця вимірювання обсягу навчального навантаження (30 годин = 1 кредит)
- **Навчальний план** — основа для структури навчального процесу (семестри, компоненти, години)
- **Робочий навчальний план** — оперативний план на конкретний навчальний рік
- **Навчальне навантаження** — 720 годин на 1 ставку викладача на рік (до 1.5 ставки = 1080 год)

---

## Основні можливості

### Доступ і обліковий запис

- **Автентифікація** — вхід, реєстрація (студент), Google OAuth, двофакторна аутентифікація (TOTP та email), зокрема підтвердження Google-входу кодом 2FA (`/sign-in?two_factor=email|totp`), відновлення паролю, reCAPTCHA v3
- **Підключення застосунків** — `/device`: підтвердження запиту MCP-сервера чи скрипта на доступ від свого імені (код `XXXX-XXXX`, токен на 30 днів); список і відкликання підключених застосунків у «Безпеці» профілю (`/profile/settings`). Студентам недоступно
- **API-ключі** — `/api-keys`: персональні ключі для власних ботів і програм, доступні всім ролям, зокрема студентам. Користувач вибирає права з доступних його ролі та строк дії; на сторінці також приклади запитів, перелік методів і файл OpenAPI
- **Первинне налаштування** — `/setup`: створення першого адміністратора на порожній базі (доступне, поки в системі немає жодного користувача)
- **Профіль** — власна сторінка профілю, зміна паролю й email, налаштування безпеки (2FA); профіль користувача за ID (`/profile/[id]`); вкладка публічного профілю викладача (`/profile?tab=public`)
- **Сповіщення** — дзвіночок у шапці з лічильником непрочитаних, стрічка `/notifications`, налаштування категорій і тихих годин
- **Дашборд** — головна сторінка зі зведеними картками (окрема версія для адміністрації); користувач із карткою викладача за будь-якої ролі бачить ще й блок «Як викладач»: пари на сьогодні й навантаження; «Швидкі переходи» — єдиний блок, наповнення якого залежить від ролі й картки викладача

### Освітній процес

- **Розклад занять** — перегляд розкладу (група, викладач, аудиторія), **конструктор розкладу** (`/schedule/builder`) для диспетчера: генерація, копіювання тижнів, практики, публікація, скасування дій
- **Журнал і відвідуваність** — електронний журнал групи (`/journal`), облік відвідуваності (`/attendance`), імпорт оцінок із Google Classroom
- **Моя група** — робоче місце куратора: склад групи, контакти батьків, відвідуваність
- **Мій кабінет** — навчальний кабінет викладача
- **Опитування** — проходження опитувань і керування ними
- **Вибіркові дисципліни** — вибір студентами; адміністрування (`/electives/admin`): сезони, каталог пропозицій, автопризначення, статистика груп, кампанії
- **Рейтинг успішності**, **перезарахування кредитів**, **академічна мобільність**, **індивідуальні плани**

### Планування та управління

- **Навчальні плани** — спеціальності, освітні програми, навчальні плани з версіонуванням, секції, компоненти, семестри, бюджет часу, навчальний календар, призначення груп, робочі плани; імпорт планів із `.xls` (`/academic-plans/import`)
- **Педагогічне навантаження** — зведення за робочим планом і викладачем, генерація призначень, імпорт тарифікації, керування призначеннями занять, підтвердження наказом
- **Генерація дипломів** — імпорт XML ЄДЕБО з переліком тих, кого немає серед здобувачів, автозаповнення одразу після імпорту з навчального плану, оцінок і ЄДЕБО, перелік незаповнених полів, генерація дипломів і додатків у Word (вбудований двомовний шаблон коледжу або власний файл), зведені відомості; випускника не із системи додають вручну, а його відомість беруть із плану чи іншого диплома або вставляють з Excel чи Word
- **Вступна кампанія** — огляд, список заяв, налаштування (дані ЄДЕБО)
- **Довідники** — навчальні групи (куратор, синхронізація з ЄДЕБО), студенти, викладачі (підвищення кваліфікації — вносить адміністратор у картці й за потреби передає в ЄДЕБО, редагування профілю `/teachers/[id]/edit`), атестація викладачів, навчальні кабінети (фото drag-and-drop, паспорт PDF), список ОПП, відомості про заклад
- **Керування користувачами** (адмін) — створення, перегляд/редагування, прив'язка до профілів студента/викладача

### Публічні сторінки

- **Профіль викладача** — `/teachers/[id]` (за slug з транслітерації ПІБ): серверний рендеринг з ISR, SEO-метадані, лише перегляд
- **`sitemap.xml` і `robots.txt`** — генеруються з бекенду (`app/sitemap.ts`, `app/robots.ts`)

> Сторінки «Успішність» (`/grades`) і «Завдання» (`/assignments`) наразі показують тестові дані з `lib/mock-data.ts`.

Пункти бокового меню показуються за роллю користувача (`components/dashboard/sidebar.tsx`); остаточну перевірку доступу виконує бекенд.

---

## Технічний стек

| Технологія | Версія | Призначення |
|------------|--------|-------------|
| [Next.js](https://nextjs.org/) | ~16.4.6 | Фреймворк (App Router, `output: 'standalone'`) |
| [React](https://react.dev/) | 19.2.4 | Бібліотека UI |
| [TypeScript](https://typescriptlang.org/) | ^6 | Мова програмування |
| [Tailwind CSS](https://tailwindcss.com/) | ^4 | Стилізація |
| [shadcn](https://ui.shadcn.com/) + Radix UI | ^4.8.0 | Компоненти |
| [TanStack Query](https://tanstack.com/query) | ^5 | Серверний стан / отримання даних |
| [Zustand](https://zustand.docs.pmnd.rs/) | ^5 | Клієнтський стан (автентифікація) |
| [TanStack Form](https://tanstack.com/form) | ^1 | Управління станом форм |
| [Zod](https://zod.dev/) | ^4 | Валідація схем |
| [Axios](https://axios-http.com/) | ^1 | HTTP-клієнт |
| [sonner](https://sonner.emilkowal.ski/) | ^2 | Toast-сповіщення |
| [next-themes](https://github.com/pacocoursey/next-themes) | ^0.4 | Тема (темна/світла/системна) |
| [Recharts](https://recharts.org/) | ^3 | Графіки (вступна кампанія) |
| [vaul](https://vaul.emilkowal.ski/) | ^1 | Drawer (мобільні панелі фільтрів) |
| [@dnd-kit](https://dndkit.com/) | ^6/^10 | Drag-and-drop (перевпорядкування фото) |
| [lucide-react](https://lucide.dev/) | ^1 | Іконки |
| [xlsx-js-style](https://www.npmjs.com/package/xlsx-js-style) | ^1.2.0 | Експорт Excel зі стилями (динамічний імпорт) |

---

## Структура проєкту

```
app/
├── (auth)/                 # Публічні сторінки автентифікації
│   ├── sign-in/
│   ├── sign-up/
│   ├── forgot-password/
│   ├── reset-password/
│   └── setup/              # Перший адміністратор на порожній базі
├── (pages)/                # Захищені сторінки кабінету (~30 розділів)
│   ├── dashboard/
│   ├── schedule/           # + builder/ — конструктор розкладу
│   ├── journal/
│   ├── attendance/
│   ├── my-group/
│   ├── my-classroom/
│   ├── grades/
│   ├── assignments/
│   ├── surveys/
│   ├── notifications/
│   ├── electives/          # + admin/
│   ├── academic-plans/     # + [id]/, import/
│   ├── teacher-load/
│   ├── individual-plans/       # [id]/ — друкована копія ІНП
│   ├── diplomas/           # generate/, templates/, reports/
│   ├── admissions/         # applications/, settings/
│   ├── academic-groups/
│   ├── students/
│   ├── academic-certificates/  # [id]/ — друк академічної довідки
│   ├── teachers/           # + [id]/edit/
│   ├── attestation/
│   ├── classrooms/
│   ├── educational-programs/
│   ├── rating/
│   ├── credit-recognition/
│   ├── academic-mobility/
│   ├── institution/
│   ├── users/
│   ├── profile/            # + [id]/, settings/
│   ├── settings/
│   ├── api-keys/           # Персональні API-ключі
│   └── layout.tsx          # Клієнтський auth gate (useMe → /sign-in)
├── (public)/               # Відкриті сторінки з серверним рендерингом
│   └── teachers/[id]/      # Публічний профіль викладача (SEO, ISR)
├── healthz/route.ts        # Liveness-проба для Docker/Dokploy
├── sitemap.ts
├── robots.ts
├── layout.tsx
├── providers.tsx
└── globals.css

features/                   # Модулі функціональності: api/ (хуки) + components/ + types/
├── auth/  setup/  users/  admin/  notifications/  dashboard/
├── schedule/  attendance/  grades/  google-classroom/  group-leader/  subgroups/
├── surveys/  electives/  rating/  credit-recognition/  academic-mobility/
├── academic-plans/  curriculum-import/  individual-plans/  academic-certificates/  teacher-load/
├── diplomas/  admissions/  entrance/  institution/
└── students/  teachers/  groups/  classrooms/

components/
├── ui/                     # shadcn/ui примітиви
├── dashboard/              # Sidebar, Header, DashboardShell, AuthGuard, нижня панель вкладок
├── public/                 # Оболонка публічних сторінок
├── brand/  common/         # Логотип, спільні елементи (фільтри, статуси)
└── …                       # Старіші компоненти розділів (academic-plans, electives, schedule тощо)

lib/
├── api/
│   ├── client.ts           # Єдиний HTTP-клієнт: Axios + apiGet/apiPost/… + 401-обробка + reCAPTCHA
│   ├── endpoints.ts        # Константа ENDPOINTS — усі рядки API-шляхів
│   └── server.ts           # serverGet() — анонімні серверні запити для SEO-сторінок
├── academic-year.ts        # Поточний/наступний навчальний рік, рік початку навчального року
├── active-filter.ts        # Селект «усі / активні / неактивні» ↔ isActive фільтра
├── date.ts                 # toDateOnly (YYYY-MM-DD без зсуву поясу), addDays, mondayOf
├── download.ts             # downloadBlob() — збереження файлу з Blob
├── format.ts               # formatDate (ДД.ММ.РРРР), pluralUk (відмінювання за числом)
├── recaptcha.ts
├── site.ts                 # SITE_URL для canonical, Open Graph, sitemap
├── mock-data.ts            # Тестові дані для /grades і /assignments
└── utils.ts                # cn() — clsx + tailwind-merge

hooks/
├── use-dismissable.ts      # Закриття дропдауна кліком поза ним / Esc
├── use-mounted.ts
├── use-require-auth.ts
└── use-table-sort.ts       # Клієнтське сортування таблиць (разом із components/common/sort-icon)

store/
└── auth.store.ts           # Zustand store автентифікації (user → sessionStorage)

types/
├── api.ts                  # ApiError, apiErrorMessage(), PaginatedResponse, SortOrder
├── academic.ts             # Спільні енуми бекенду (NationalGrade, GradeScale, TermControlForm, PracticeType, RecognitionStatus, ClassroomType) + підписи
└── table.ts                # SortState<TColumn> — стан сортування таблиць
```

---

## Передумови

- **Node.js** >= 24 (runtime production-образу)
- **Bun** 1.3.10 — package manager проєкту (`bun.lock`); npm/`package-lock.json` не використовуються
- **MyKPEFK backend** — працюючий та доступний (без нього автентифікація та отримання даних неможливі)
- Змінна середовища `NEXT_PUBLIC_API_URL`

---

## Налаштування середовища

Скопіюйте `.env.example` у `.env.local`:

| Змінна | Опис |
|--------|------|
| `NEXT_PUBLIC_API_URL` | Базова URL-адреса API бекенду MyKPEFK (production: `https://backend.kpefk.com.ua`) |
| `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` | Публічний site key reCAPTCHA v3 |
| `GOOGLE_SITE_VERIFICATION` | Код Google Search Console (необов'язково) |
| `API_INTERNAL_URL` | Необов'язково, **runtime**. Адреса бекенду у внутрішній мережі Docker для серверних запитів `serverGet()`; без неї — `NEXT_PUBLIC_API_URL` |

Перші три читаються **під час збірки** й вбудовуються у бандл — у Docker/Dokploy
їх передають як build args (див. [DEPLOYMENT.md](DEPLOYMENT.md)).

Автентифікація базується на сесійній куці бекенду — токени не зберігаються у фронтенді.

---

## Встановлення та локальна розробка

```bash
# Встановлення залежностей
bun install

# Запуск сервера розробки
bun run dev
# → http://localhost:3000

# Продакшн-збірка (output: 'standalone')
bun run build

# Лінтер і перевірка типів
bun run lint
bun run typecheck
```

Бекенд повинен працювати за адресою `NEXT_PUBLIC_API_URL` для функціонування автентифікації та даних.

На порожній базі бекенду відкрийте `/setup` і створіть першого адміністратора.

---

## Маршрутизація та структура додатку

Додаток використовує **Next.js 16 App Router** з трьома групами маршрутів:

| Група | Маршрути | Захист |
|-------|----------|--------|
| `(auth)` | `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password`, `/setup` | Публічні |
| `(pages)` | `/dashboard`, `/schedule`, `/journal`, `/academic-plans`, `/teacher-load`, `/diplomas` та ін. | Захищені сесією |
| `(public)` | `/teachers/[id]` | Публічні, серверний рендеринг |

**Захист реалізовано на клієнті.** `middleware.ts` відсутній. `(pages)/layout.tsx` — клієнтський компонент, який при монтуванні викликає `useMe()`. Якщо API повертає помилку (немає сесії), відбувається редирект на `/sign-in?next=<поточний шлях>`; після входу форма повертає на `next` (лише внутрішній шлях, `lib/auth-redirect.ts`).

`page.tsx` у `(pages)` — серверні компоненти: експортують `metadata` і рендерять клієнтський `{Feature}Client.tsx` з `features/`.

Динамічні маршрути: `/profile/[id]` — профіль користувача за ID; `/teachers/[id]` — публічний профіль викладача (id або slug); `/teachers/[id]/edit` — редагування профілю викладача в кабінеті.

---

## Інтеграція з API

Усі HTTP-виклики з браузера проходять через **`lib/api/client.ts`**:

- Єдиний екземпляр `axios` (`lib/api/client.ts`; окремого legacy-клієнта й шару `lib/services` більше немає) з `baseURL = NEXT_PUBLIC_API_URL` та `withCredentials: true`
- Типізовані обгортки: `apiGet<T>`, `apiPost<T>`, `apiPatch<T>`, `apiDelete<T>`
- **reCAPTCHA:** request interceptor додає заголовок `recaptcha` до захищених маршрутів входу, реєстрації та відновлення паролю
- **Обробка 401:** сесія на бекенді не оновлюється (окремого refresh немає), тому 401 одразу очищує стан і редиректить на `/sign-in` (без редиректу для запитів із `skipAuthRedirect`). Для перевірок облікових даних (вхід, реєстрація, 2FA після Google, зміна паролю/email) 401 повертається у форму як помилка, без редиректу
- **Нормалізація помилок:** усі помилки стають екземплярами `ApiError` з `statusCode`, `message`, опціональним масивом `errors` і повним тілом відповіді

**Усі рядки ендпоінтів** зберігаються в `lib/api/endpoints.ts` як `ENDPOINTS`. Ніколи не хардкодити рядки шляхів у файлах функціональності.

**Отримання даних клієнтське.** Серверних дій немає. Функціональність використовує хуки TanStack Query (`useQuery`, `useMutation`) у `features/{feature}/api/index.ts`.

**Виняток для SEO.** Публічний профіль викладача та `sitemap.xml` отримують дані на сервері через `serverGet()` з `lib/api/server.ts` — анонімно, без кук, з ISR (`revalidate`: 300 с для профілю, 3600 с для sitemap). Це єдине місце серверного `fetch()`; усе авторизоване залишається на клієнті.

### Простори API-ендпоінтів

| Простір | Префікс шляху | Опис |
|---------|---------------|------|
| `SETUP` | `/setup/` | Статус і створення першого адміністратора |
| `AUTH` | `/auth/`, `/auth/oauth/` | Вхід, реєстрація, вихід, профіль, Google OAuth, 2FA після Google-входу |
| `PASSWORD_RECOVERY` | `/auth/password-recovery/` | Скидання та новий пароль |
| `TWO_FA` | `/auth/2fa/` | TOTP та email 2FA |
| `APP_ACCESS` | `/auth/device/requests/`, `/auth/api-tokens/` | Підтвердження доступу застосунку (MCP), список і відкликання токенів, персональні API-ключі (`scopes`, `openapi`) |
| `USERS` | `/users/` | Профіль, зміна паролю та email |
| `ADMIN` | `/admin/` | Адміністративне керування |
| `NOTIFICATIONS` | `/notifications/` | Стрічка, непрочитані, налаштування |
| `STUDENTS` | `/students/` | Список студентів, історія статусів ЄДЕБО (`/students/:id/status-history`) |
| `STAFF` | `/staff/`, `/attestations/` | Викладачі, підвищення кваліфікації, атестація, публічні профілі |
| `GROUPS` | `/groups/` | Групи, призначення куратора |
| `GROUP_LEADER` | `/group-leader/` | Робоче місце куратора |
| `SUBGROUPS` | `/subgroups/` | Підгрупи |
| `CLASSROOMS` | `/classrooms/` | CRUD, фото, паспорт |
| `SCHEDULE` | `/schedule/` | Розклад, конструктор, заміни, публікація |
| `ATTENDANCE` | `/attendance/` | Журнал, заняття, відвідуваність |
| `GRADES` | `/grades/` | Оцінки, відомості |
| `GOOGLE_CLASSROOM` | `/google-classroom/` | Курси, синхронізація, імпорт оцінок |
| `SURVEYS` | `/surveys/` | Опитування та результати |
| `RATING` | `/rating/` | Рейтинг |
| `ELECTIVES` | `/electives/` | Каталог, вибори, адміністративне керування, кампанії |
| `INDIVIDUAL_PLANS` | `/individual-plans/` | Індивідуальні плани (на кожен навчальний рік) |
| `ACADEMIC_CERTIFICATES` | `/academic-certificates/` | Академічні довідки (видача, друк) |
| `CREDIT_RECOGNITION` | `/credit-recognitions/` | Перезарахування кредитів |
| `ACADEMIC_MOBILITY` | `/academic-mobility/` | Академічна мобільність |
| `CURRICULUM` | `/curricula/`, `/curriculum-versions/`, `/curriculum-sections/`, `/curriculum-components/`, `/working-curricula/` тощо | Повний домен навчальних планів, імпорт |
| `TEACHER_LOAD` | `/teacher-load/` | Зведення навантаження, призначення, імпорт тарифікації, підтвердження |
| `DIPLOMAS` / `DIPLOMA_TEMPLATES` | `/diplomas/`, `/diploma-templates/` | Імпорт, ручне додавання, генерація, шаблони, відомості |
| `ADMISSIONS` | `/admissions/` | Звіти вступної кампанії, заяви, налаштування |
| `ENTRANCE` | `/entrance/` | API вступної кампанії ЄДЕБО |
| `EDBO` / `UNIVERSITY` | `/edbo/sync/`, `/university/` | Ручні запуски синхронізації, відомості про заклад |

---

## UI та стилізація

- **Tailwind CSS v4** — конфігурація через `@tailwindcss/postcss`; без `tailwind.config.js`
- **shadcn/ui** компоненти в `components/ui/` — джерело всіх примітивів UI
- **`cn()`** (`lib/utils.ts`) — `clsx` + `tailwind-merge` — використовувати для всієї умовної композиції класів
- **Тема** — `next-themes` зі стратегією `class`; `ThemeProvider` у `providers.tsx`
- **Toast-сповіщення** — `sonner`; `<Toaster>` у `providers.tsx`
- **Анімації** — CSS: утиліти `tw-animate-css` (`animate-in`, `fade-in`, `slide-in-from-*`) і власні `@keyframes`/`--animate-*` у `app/globals.css`; без JS-бібліотек
- **Іконки** — `lucide-react`

---

## Правила розробки

- **API-виклики — лише в `lib/api/client.ts`.** Не додавати сирих `axios.get()` або `fetch()` у компонентах.
- **ENDPOINTS для всіх шляхів.** Нові ендпоінти додавати до `lib/api/endpoints.ts`.
- **Колокація функціональності.** API-хуки, компоненти та типи функціональності знаходяться в `features/{feature}/`. Спільні UI-примітиви — в `components/ui/`.
- **Не дублювати `components/ui/` примітиви.** Використовувати наявні shadcn-компоненти.
- **Типи фронтенду повинні відповідати DTO бекенду.** Енум, який повертають кілька модулів бекенду, описується один раз у `types/academic.ts`, а фічі реекспортують його зі свого `types/index.ts` — без локальних копій.
- **Не перетворювати серверні компоненти на клієнтські** без необхідності. `page.tsx` — без `'use client'`; інтерактив — у `features/{feature}/components/{Feature}Client.tsx`.
- **`metadata.title` — коротка назва без `| MyKPEFK`**: суфікс додає шаблон кореневого `layout.tsx`.
- **Серверний `fetch()` — лише через `serverGet()`** і лише для анонімних публічних сторінок.

Повні правила для розробки — у [CLAUDE.md](CLAUDE.md).

---

## Корисні команди

```bash
bun run dev          # Сервер розробки (http://localhost:3000)
bun run build        # Продакшн-збірка (.next/standalone)
bun run lint         # ESLint
bun run typecheck    # Перевірка типів
docker build --build-arg NEXT_PUBLIC_API_URL=https://backend.kpefk.com.ua -t my-kpefk .
```

---

## CI та розгортання

Кожен pull request і push у `main` запускає [`.github/workflows/ci.yml`](.github/workflows/ci.yml):
**typecheck**, **lint**, **build** (з перевірками, що в клієнтський бандл не потрапили секрети
чи внутрішні адреси та не опубліковані source maps) і **docker** (збірка образу, запуск,
очікування `healthy` через `/healthz`, коректна зупинка).

Production розгортається на **Dokploy** з `Dockerfile` (Node 24, standalone-збірка) —
покрокова інструкція: [DEPLOYMENT.md](DEPLOYMENT.md).

---

## API-документація

Swagger UI бекенду доступний за адресою `http://localhost:4000/docs` при працюючому бекенді (лише в тірах development і test).

---

## Контакти

- **Email**: [s.tymchenko@kpefk.com.ua](mailto:s.tymchenko@kpefk.com.ua)
- **Організація**: [КПЕФК ЛНТУ](https://kpefk.com.ua)

---

> Цей README відображає поточний стан репозиторію. Тримайте його узгодженим з фактичним кодом — якщо змінюється маршрутизація, API-структура або залежності, оновлюйте відповідні розділи.
