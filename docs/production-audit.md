# Production audit — my.kpefk.com.ua

> Фаза 1 (read-only), 2026-11-27, гілка `chore/production-dokploy` від `main@4140f5b`
> + snapshot WIP `8893374`.

## 1. Стек і версії

| Компонент | Версія | Джерело |
|---|---|---|
| Framework | Next.js 16.2.9, App Router | `package.json` |
| React | 19.2.4 | `package.json` |
| TypeScript | 6.0.3 (`strict`, `noUncheckedIndexedAccess`) | `package.json`, `tsconfig.json` |
| Стилі | Tailwind CSS 4 (`@tailwindcss/postcss`) | `package.json` |
| Дані | axios + TanStack Query 5, zustand 5 | `package.json` |
| Package manager | Bun (`bun.lock`); `package-lock.json` застарілий (немає `recharts`, старі версії) | корінь |

Скрипти: `dev`, `build` (`next build`), `start` (`next start`), `lint` (`eslint`). Немає `typecheck` і тестів.

## 2. Режим рендерингу

- Немає `route.ts`, `middleware`/`proxy`, `'use server'`, `next/headers`, серверних `fetch`.
- `page.tsx` — серверні компоненти лише з `metadata` + `*Client` компоненти; всі дані — у браузері.
- `next/image` з оптимізацією (14 використань) і динамічні маршрути без `generateStaticParams` → потрібен Node-сервер (`next start`). Статичний export **не** застосовується.

## 3. Frontend ↔ backend

- `lib/api/client.ts:21-25`: axios `baseURL = NEXT_PUBLIC_API_URL ?? 'http://localhost:4000'`, `withCredentials: true`; на 401 → `POST /auth/refresh`, далі редирект `/sign-in`.
- `lib/api/axios.ts`, `config/index.ts:4`, `sign-in-form.tsx:26` — той самий URL.
- Запити cross-origin напряму на backend (без rewrites) → backend має дозволити `https://my.kpefk.com.ua` у CORS з credentials.
- Auth: httpOnly cookie бекенду; на фронті лише `user` у sessionStorage (`store/auth.store.ts:67-70`). Токенів у localStorage немає.
- WebSocket/SSE: немає.

## 4. Env variables

| Змінна | Де | Коли читається | Секрет |
|---|---|---|---|
| NEXT_PUBLIC_API_URL | `lib/api/client.ts:22`, `lib/api/axios.ts:6`, `config/index.ts:4`, `sign-in-form.tsx:26` | build-time (інлайниться в bundle) | ні |
| NEXT_PUBLIC_RECAPTCHA_SITE_KEY | `lib/recaptcha.ts:11` | build-time | ні (публічний site key) |
| GOOGLE_SITE_VERIFICATION | `app/layout.tsx:92` | server, metadata (статично пререндериться на build) | ні |

`.env.example` відсутній.

## 5. Безпека

- `next.config.ts` headers: X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy, CSP `frame-ancestors/object-src/base-uri/form-action`. Немає HSTS; `X-Powered-By` не вимкнено.
- `dangerouslySetInnerHTML`: не знайдено.
- Секретів у коді не знайдено.

## 6. Проблеми, що блокують збірку/реліз

| # | Пріоритет | Знахідка | Місце |
|---|---|---|---|
| 1 | P0 | `xlsx-js-style` імпортується, але відсутній у `package.json`/`bun.lock` | `features/schedule/lib/standing-grid.ts:172` |
| 2 | P0 | Два lockfile, `package-lock.json` неузгоджений | корінь |
| 3 | P0 | Немає Dockerfile/.dockerignore, немає `output: 'standalone'` | корінь, `next.config.ts` |
| 4 | P0 | Немає healthcheck endpoint | — |
| 5 | P0 | `/google.svg` vs `public/Google.svg` — 404 на Linux | `features/auth/components/sign-in-form.tsx:206` |
| 6 | P1 | `.idea/` у git | `.gitignore` |
| 7 | P1 | Немає CI, немає `typecheck` | — |
| 8 | P1 | Немає HSTS, `X-Powered-By` | `next.config.ts` |
| 9 | P2 | `public/college.png` 3 MB, логотипи ~400 KB | `public/` |
| 10 | P2 | `recharts` імпортується статично | `features/admissions/components/AdmissionsOverviewClient.tsx:17` |
| 11 | P2 | `next/font/google` потребує мережі під час build | `app/layout.tsx:2-24` |

## 7. Карта залежностей

```mermaid
graph LR
  B[Browser] -->|HTTPS| FE[my.kpefk.com.ua<br/>Next.js server :3000]
  B -->|XHR withCredentials| BE[backend.kpefk.com.ua]
  B --> RC[google.com/recaptcha]
  FE -. build-time .-> GF[Google Fonts]
```
