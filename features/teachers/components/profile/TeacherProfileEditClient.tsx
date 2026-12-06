import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

import { Button } from '@/components/ui/button'

import { TeacherProfileEditor } from './TeacherProfileClient'

/** Сторінка кабінету /teachers/[id]/edit: керівництво редагує профіль викладача. */
export function TeacherProfileEditClient({ teacherId }: { teacherId: string }) {
  return (
    <div className="max-w-6xl space-y-4 p-4 sm:p-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/teachers">
            <ArrowLeft size={16} />
            Список викладачів
          </Link>
        </Button>
        <h1 className="text-lg font-semibold">Редагування профілю викладача</h1>
      </div>
      <TeacherProfileEditor teacherId={teacherId} />
    </div>
  )
}
