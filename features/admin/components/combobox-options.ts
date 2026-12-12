import type { ComboboxOption } from '@/components/ui/combobox'

import type { UnlinkedStudentDto, UnlinkedTeacherDto } from '../types'

/** Опції для пошуку здобувача під час створення акаунту. */
export function toStudentOptions(list: UnlinkedStudentDto[]): ComboboxOption[] {
  return list.map((s) => ({
    id: s.id,
    label: s.personFIO,
    sublabel: [s.courseName, s.groupName].filter(Boolean).join(', ') || undefined,
  }))
}

/** Опції для пошуку викладача під час створення акаунту та прив'язки. */
export function toTeacherOptions(list: UnlinkedTeacherDto[]): ComboboxOption[] {
  return list.map((t) => ({
    id: t.id,
    label: [t.lastName, t.firstName, t.middleName].filter(Boolean).join(' '),
    sublabel: t.positionName ?? undefined,
  }))
}
