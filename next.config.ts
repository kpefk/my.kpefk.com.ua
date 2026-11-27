import type { NextConfig } from 'next'

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  // HTTPS забезпечує Traefik (Dokploy, Let's Encrypt). HSTS фіксує HTTPS у браузері
  // на 2 роки; без `preload` — щоб можна було відкотити без внесення в preload-список.
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  {
    // Мінімальний CSP без script-src: Next.js вимагає inline-скриптів для гідратації,
    // тож обмежуємо лише вектори, які точно не використовуються (embedding, плагіни,
    // form-action на чужі домени). Повний script-src з nonce — окрема задача.
    key: 'Content-Security-Policy',
    value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'",
  },
]

const nextConfig: NextConfig = {
  // Мінімальний Node-сервер (.next/standalone/server.js) для Docker-образу:
  // лише трасовані залежності замість повного node_modules.
  output: 'standalone',
  // Не розкриваємо стек у заголовку X-Powered-By.
  poweredByHeader: false,

  allowedDevOrigins: ['172.16.95.106'],

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ]
  },
}

export default nextConfig