# DEPLOYMENT — my.kpefk.com.ua (frontend)

Повний посібник для всієї системи (PostgreSQL, Redis, backend, edbo-proxy, DNS,
бекапи, rollback, troubleshooting) — у репозиторії backend:
**`backend.kpefk.com.ua/DEPLOYMENT.md`**. Тут — лише те, що стосується frontend.

## Що це

- Next.js 16 (App Router), `output: 'standalone'`, Node-сервер `server.js` на порту **3000**.
- Усі дані завантажуються в браузері напряму з `https://backend.kpefk.com.ua`
  (axios `withCredentials`, сесійна кука бекенду). Frontend не має секретів, БД і файлів на диску.
- Не статичний export: використовується оптимізація `next/image` і динамічні маршрути.

## Dokploy → Application

| Поле | Значення |
|---|---|
| Provider | GitHub → `my.kpefk.com.ua`, branch `main` |
| Build Type | **Dockerfile**, path `Dockerfile`, context `.` |
| **Build Args** | `NEXT_PUBLIC_API_URL=https://backend.kpefk.com.ua`<br/>`NEXT_PUBLIC_RECAPTCHA_SITE_KEY=<site key reCAPTCHA v3>`<br/>`GOOGLE_SITE_VERIFICATION=<необов'язково>` |
| Environment | не потрібні |
| Domain | `my.kpefk.com.ua`, Container Port **3000**, HTTPS + Let's Encrypt |
| Replicas | 1+ (stateless) |
| Health Check | вбудований `HEALTHCHECK` → `GET /healthz` |
| Volumes / Ports | не потрібні / не публікувати |
| Auto Deploy | увімкнено (push у `main`) |

> ⚠️ Усі три змінні читаються **під час збірки** і вбудовуються в JS/HTML. Зміна
> значення = **Rebuild**. Без `NEXT_PUBLIC_API_URL` збірка завершується помилкою навмисно.
> Секретів серед них немає й бути не може — усе публічне.

## Узгодженість з backend

| Frontend | Backend |
|---|---|
| `NEXT_PUBLIC_API_URL=https://backend.kpefk.com.ua` | `APPLICATION_URL=https://backend.kpefk.com.ua` |
| origin `https://my.kpefk.com.ua` | `ALLOWED_ORIGIN=https://my.kpefk.com.ua` |
| — | `SESSION_DOMAIN=.kpefk.com.ua`, `SESSION_SECURE=true`, `TRUST_PROXY=1` |
| reCAPTCHA site key | `GOOGLE_RECAPTCHA_SECRET_KEY` (та сама пара ключів) |

## Порядок першого запуску

Backend має бути розгорнутий і healthy (`https://backend.kpefk.com.ua/health/ready`)
**до** frontend. Потім Deploy frontend → `https://my.kpefk.com.ua/healthz` → `/setup`.

## Локальна перевірка образу

```bash
docker build --build-arg NEXT_PUBLIC_API_URL=https://backend.kpefk.com.ua -t my-kpefk .
docker run --rm -p 127.0.0.1:3000:3000 my-kpefk
curl http://127.0.0.1:3000/healthz      # {"status":"ok"}
```

## Оновлення і rollback

- Push у `main` → Auto Deploy. Після зміни Build Args — **Rebuild**.
- Rollback: Dokploy → Deployments → попередній → Rollback. Frontend stateless, обмежень немає,
  але версія має бути сумісною з API поточного backend.

## Troubleshooting

| Симптом | Що перевірити |
|---|---|
| Запити йдуть на `localhost:4000` | Не задано Build Arg `NEXT_PUBLIC_API_URL` → задати, Rebuild. |
| CORS-помилки | `ALLOWED_ORIGIN` бекенду = точний origin фронтенду. |
| Після входу знову `/sign-in` | Кука сесії не встановлюється — див. backend DEPLOYMENT.md §13. |
| 502 від Traefik | Container Port домену має бути 3000; контейнер healthy. |
| Збірка падає на шрифтах | `next/font/google` потребує доступу до fonts.googleapis.com під час збірки. |
