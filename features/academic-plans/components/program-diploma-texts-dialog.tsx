'use client'

import { useState } from 'react'
import { Loader2, Save } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'

import { useUpdateEducationalProgram } from '../api'
import type { EducationalProgramDto, ProgramDiplomaTexts } from '../types'

interface TextSection {
  id: string
  title: string
  hint: string
  uk: keyof ProgramDiplomaTexts
  en: keyof ProgramDiplomaTexts
  placeholderUk: string
  placeholderEn: string
  maxLength: number
}

const SECTIONS: TextSection[] = [
  {
    id: 'outcomes',
    title: 'Результати навчання (п. 4.2)',
    hint: 'Перелік з ОПП, кожен результат з нового рядка разом із номером.',
    uk: 'learningOutcomes',
    en: 'learningOutcomesEn',
    placeholderUk: '1. Знати свої права…',
    placeholderEn: '1. Know own rights…',
    maxLength: 20_000,
  },
  {
    id: 'occupations',
    title: 'Професії (п. 5.2)',
    hint: 'Код і назва за Класифікатором професій ДК 003:2010, кожна з нового рядка. Беріть перелік зі стандарту спеціальності, а якщо там його немає, з розділу ОПП про працевлаштування.',
    uk: 'occupationsUk',
    en: 'occupationsEn',
    placeholderUk: '3436.1 Помічник керівника підприємства (установи, організації);',
    placeholderEn: '3436.1 Assistant manager of the enterprise (institution, organization);',
    maxLength: 10_000,
  },
]

interface ProgramDiplomaTextsDialogProps {
  program: EducationalProgramDto
  onClose: () => void
}

/** Тексти ОПП, спільні для додатків до дипломів усіх випускників програми. */
export function ProgramDiplomaTextsDialog({ program, onClose }: ProgramDiplomaTextsDialogProps) {
  const [texts, setTexts] = useState<ProgramDiplomaTexts>({
    learningOutcomes: program.learningOutcomes ?? '',
    learningOutcomesEn: program.learningOutcomesEn ?? '',
    occupationsUk: program.occupationsUk ?? '',
    occupationsEn: program.occupationsEn ?? '',
  })
  const updateMut = useUpdateEducationalProgram()

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Тексти для додатка до диплома</DialogTitle>
          <DialogDescription>
            {program.name}. Вносяться один раз і друкуються кожному випускникові програми.
          </DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="outcomes">
          <TabsList>
            {SECTIONS.map((s) => (
              <TabsTrigger key={s.id} value={s.id}>
                {s.title}
              </TabsTrigger>
            ))}
          </TabsList>
          {SECTIONS.map((s) => (
            <TabsContent key={s.id} value={s.id} className="flex flex-col gap-3 pt-2">
              <p className="text-sm text-muted-foreground">{s.hint}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { key: s.uk, label: 'Українською', placeholder: s.placeholderUk },
                  { key: s.en, label: 'Англійською', placeholder: s.placeholderEn },
                ].map((f) => (
                  <div key={f.key} className="space-y-1">
                    <Label htmlFor={f.key}>{f.label}</Label>
                    <Textarea
                      id={f.key}
                      value={texts[f.key]}
                      onChange={(e) => setTexts((prev) => ({ ...prev, [f.key]: e.target.value }))}
                      maxLength={s.maxLength}
                      placeholder={f.placeholder}
                      className="min-h-40 max-h-[45vh] sm:min-h-72"
                    />
                  </div>
                ))}
              </div>
            </TabsContent>
          ))}
        </Tabs>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={updateMut.isPending}>
            Скасувати
          </Button>
          <Button
            onClick={() => updateMut.mutate({ id: program.id, ...texts }, { onSuccess: onClose })}
            disabled={updateMut.isPending}
          >
            {updateMut.isPending ? (
              <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
            ) : (
              <Save className="w-4 h-4 mr-1.5" />
            )}
            Зберегти
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
