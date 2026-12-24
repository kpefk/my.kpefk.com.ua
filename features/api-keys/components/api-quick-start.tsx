'use client'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { api } from '@/lib/api/client'

import { CopyButton } from './copy-button'

const BASE_URL = api.defaults.baseURL ?? ''

const EXAMPLES = [
  {
    id: 'python',
    label: 'Python',
    code: `import os
import requests

response = requests.get(
    "${BASE_URL}/classrooms",
    headers={"Authorization": f"Bearer {os.environ['MYKPEFK_API_KEY']}"},
    timeout=10,
)
response.raise_for_status()

for room in response.json():
    print(room["number"], room["name"])`,
  },
  {
    id: 'javascript',
    label: 'JavaScript',
    code: `const response = await fetch("${BASE_URL}/classrooms", {
  headers: { Authorization: \`Bearer \${process.env.MYKPEFK_API_KEY}\` },
});
if (!response.ok) throw new Error(\`HTTP \${response.status}\`);

for (const room of await response.json()) {
  console.log(room.number, room.name);
}`,
  },
  {
    id: 'curl',
    label: 'curl',
    code: `curl "${BASE_URL}/classrooms" \\
  -H "Authorization: Bearer $MYKPEFK_API_KEY"`,
  },
] as const

export function ApiQuickStart() {
  return (
    <section
      aria-labelledby="quick-start-heading"
      className="flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-card p-6"
    >
      <div className="space-y-1">
        <h2 id="quick-start-heading" className="text-base font-medium">
          Перший запит
        </h2>
        <p className="text-sm text-muted-foreground">
          Список кабінетів коледжу. Ключу потрібне право «Кабінети: перегляд», а сам ключ зберігайте у змінній
          середовища <code className="font-mono text-foreground">MYKPEFK_API_KEY</code>.
        </p>
      </div>

      <Tabs defaultValue="python">
        <TabsList>
          {EXAMPLES.map(({ id, label }) => (
            <TabsTrigger key={id} value={id} className="px-3">
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        {EXAMPLES.map(({ id, code }) => (
          <TabsContent key={id} value={id} className="flex flex-col items-start gap-3">
            <pre className="w-full overflow-x-auto rounded-lg bg-muted p-4 font-mono text-sm leading-relaxed">{code}</pre>
            <CopyButton text={code} label="Скопіювати приклад" />
          </TabsContent>
        ))}
      </Tabs>

      <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        <li>До 60 запитів за хвилину на кожен метод з однієї IP-адреси, далі відповідь 429.</li>
        <li>401 означає, що ключ недійсний або відкликаний, 403 — що йому бракує права.</li>
        <li>Запити надсилайте з програми або сервера: у коді вебсторінки ключ побачить кожен відвідувач.</li>
        <li>
          Свій <code className="font-mono">studentId</code> чи <code className="font-mono">teacherId</code> беріть з полів{' '}
          <code className="font-mono">student.id</code> і <code className="font-mono">teacher.id</code> у відповіді{' '}
          <code className="font-mono">GET /users/profile</code> (право «Мій профіль»).
        </li>
      </ul>
    </section>
  )
}
