'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Award,
  Download,
  FileText,
  ListChecks,
  Loader2,
  Pencil,
  Save,
  TableProperties,
  Trash2,
} from 'lucide-react'

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Combobox, type ComboboxOption } from '@/components/ui/combobox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import {
  downloadDiplomaDoc,
  useAssignTemplate,
  useDeleteDiploma,
  useDiploma,
  useTemplates,
  useUpdateDiploma,
} from '../api'
import {
  COMPONENT_TYPE_LABELS,
  GRADE_LABELS,
  VARIANT_LABELS,
  diplomaFullName,
  formatEcts,
  type DiplomaStatus,
} from '../types'
import { DiplomaDataDialog } from './DiplomaDataDialog'
import { DiplomaSheetDialog } from './DiplomaSheetDialog'

interface Props {
  diplomaId: string | null
  onOpenChange: (open: boolean) => void
}

export function DiplomaEditorSheet({ diplomaId, onOpenChange }: Props) {
  const { data: diploma, isLoading } = useDiploma(diplomaId)
  const { data: templates = [] } = useTemplates()
  const updateMut = useUpdateDiploma()
  const assignMut = useAssignTemplate()
  const deleteMut = useDeleteDiploma()

  const [titleUk, setTitleUk] = useState('')
  const [titleEn, setTitleEn] = useState('')
  const [honors, setHonors] = useState(false)
  const [status, setStatus] = useState<DiplomaStatus>('DRAFT')
  const [dialog, setDialog] = useState<'data' | 'sheet' | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [downloading, setDownloading] = useState<string | null>(null)

  // Засів локального стану форми з завантаженого диплома — під час рендеру
  // (а не в ефекті), при відкритті іншого диплома. React-патерн «adjust state during render».
  const [seedId, setSeedId] = useState<string | null>(null)
  if (diploma && diploma.id !== seedId) {
    setSeedId(diploma.id)
    setTitleUk(diploma.qualificationWorkTitleUk ?? '')
    setTitleEn(diploma.qualificationWorkTitleEn ?? '')
    setHonors(diploma.isHonors)
    setStatus(diploma.status)
    setConfirmDelete(false)
  }

  // Випускник не із групи: шаблон і перелік компонентів стосуються лише його.
  const isStandalone = !!diploma && (diploma.isManual || diploma.hasOwnSheet)

  const templateOptions: ComboboxOption[] = templates.map((t) => ({
    id: t.id,
    label: t.name,
    sublabel: VARIANT_LABELS[t.variant],
  }))

  function assignTemplate(templateId: string) {
    if (!diploma || templateId === (diploma.template?.id ?? '')) return
    // Шаблон — на всю групу (студенти однієї групи мають один план), крім
    // випускників з окремою відомістю.
    assignMut.mutate({
      id: diploma.id,
      templateId: templateId || null,
      applyToGroup: !isStandalone,
    })
  }

  async function handleSave() {
    if (!diploma) return
    await updateMut.mutateAsync({
      id: diploma.id,
      data: {
        qualificationWorkTitleUk: titleUk || null,
        qualificationWorkTitleEn: titleEn || null,
        isHonors: honors,
        status,
      },
    })
  }

  async function handleDownload(doc: 'diploma' | 'addendum') {
    if (!diploma) return
    const label = doc === 'diploma' ? 'Диплом' : 'Додаток'
    setDownloading(doc)
    try {
      await downloadDiplomaDoc(diploma.id, doc, `${label}_${diplomaFullName(diploma)}.docx`)
    } finally {
      setDownloading(null)
    }
  }

  return (
    <Sheet open={!!diplomaId} onOpenChange={onOpenChange}>
      <SheetContent className="w-full data-[side=right]:sm:max-w-2xl overflow-y-auto">
        <SheetHeader className="p-5 pt-11 pb-0">
          <SheetTitle className="flex items-center gap-2">
            {isLoading || !diploma
              ? <span className="inline-block h-5 w-52 animate-pulse rounded-md bg-muted align-middle" />
              : <>
                  {diplomaFullName(diploma)}
                  {diploma.isHonors && (
                    <Badge variant="secondary" className="gap-1">
                      <Award className="w-3 h-3" /> з відзнакою
                    </Badge>
                  )}
                </>}
          </SheetTitle>
          <SheetDescription>
            {isLoading || !diploma
              ? <span className="inline-block h-4 w-64 animate-pulse rounded-md bg-muted align-middle" />
              : [
                  diploma.documentNumber && `${diploma.documentSeries ?? ''} № ${diploma.documentNumber}`,
                  diploma.specialityName,
                  diploma.studyGroupName,
                ]
                  .filter(Boolean)
                  .join(' • ')}
          </SheetDescription>
        </SheetHeader>

        {isLoading || !diploma ? (
          <div className="p-5">
            <Skeleton className="h-[400px] w-full" />
          </div>
        ) : (
          <div className="flex flex-col gap-5 p-5">

            <Button
              variant="outline"
              size="sm"
              className="w-fit"
              onClick={() => setDialog('data')}
            >
              <Pencil className="w-4 h-4 mr-1.5" />
              Дані для диплома
            </Button>

            {/* Шаблон */}
            <div className="space-y-1">
              <Label>Шаблон (спеціальність × варіант)</Label>
              <Combobox
                options={templateOptions}
                value={diploma.template?.id ?? ''}
                onChange={assignTemplate}
                placeholder="Оберіть шаблон…"
                emptyText="Немає шаблонів — створіть у розділі «Шаблони»"
              />
              <p className="text-xs text-muted-foreground">
                {assignMut.isPending
                  ? 'Застосування…'
                  : diploma.hasOwnSheet
                    ? 'Шаблон визначає лише файли Word, введена відомість не зміниться.'
                    : diploma.isManual
                      ? 'Застосовується лише до цього випускника.'
                      : `Застосовується до всієї групи${diploma.studyGroupName ? ` ${diploma.studyGroupName}` : ''}.`}
              </p>
              {!diploma.template && (
                <p className="text-xs text-muted-foreground">
                  Без шаблону документи формуються за вбудованим шаблоном коледжу.
                  {!isStandalone &&
                    ' Відомість заповнює кнопка «Заповнити автоматично» на сторінці партії.'}
                </p>
              )}
            </div>

            {diploma.components.length === 0 && (
              <div className="flex flex-col items-start gap-2 rounded-lg border border-dashed border-border p-4">
                <p className="text-sm text-muted-foreground">
                  Відомості ще немає. Перелік можна взяти з навчального плану чи іншого диплома або
                  вставити з Excel чи Word.
                </p>
                <Button size="sm" onClick={() => setDialog('sheet')}>
                  <TableProperties className="w-4 h-4 mr-1.5" />
                  Ввести відомість
                </Button>
              </div>
            )}

            {/* Зведена відомість (перегляд; оцінки групи виставляються на /diplomas/reports) */}
            {diploma.components.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Зведена відомість</Label>
                  <span className="text-xs text-muted-foreground">
                    Разом: {formatEcts(diploma.totalEcts)} кред.
                  </span>
                </div>
                <div className="rounded-lg border border-border overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/40 text-xs text-muted-foreground">
                      <tr>
                        <th className="text-left px-2 py-1.5 w-16">Код</th>
                        <th className="text-left px-2 py-1.5">Освітній компонент</th>
                        <th className="text-center px-2 py-1.5 w-14">Кред.</th>
                        <th className="text-left px-2 py-1.5 w-28">Оцінка</th>
                      </tr>
                    </thead>
                    <tbody>
                      {diploma.components.map((c) => (
                        <tr key={c.id} className="border-t border-border/60">
                          <td className="px-2 py-1.5 text-xs text-muted-foreground align-top">
                            {c.code ?? COMPONENT_TYPE_LABELS[c.type]}
                          </td>
                          <td className="px-2 py-1.5 align-top">
                            <div>{c.nameUk}</div>
                            {c.nameEn && (
                              <div className="text-xs text-muted-foreground">{c.nameEn}</div>
                            )}
                          </td>
                          <td className="px-2 py-1.5 text-center tabular-nums align-top">
                            {formatEcts(c.ects)}
                          </td>
                          <td className="px-2 py-1.5 align-top text-xs">
                            {c.grade ? (
                              GRADE_LABELS[c.grade]
                            ) : (
                              <span className="text-muted-foreground/50">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!isStandalone && (
                    <Button variant="outline" size="sm" asChild>
                      <Link href="/diplomas/reports">
                        <ListChecks className="w-4 h-4 mr-1.5" />
                        Виставити оцінки у зведеній відомості
                      </Link>
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={() => setDialog('sheet')}>
                    <TableProperties className="w-4 h-4 mr-1.5" />
                    {isStandalone ? 'Змінити відомість' : 'Ввести окрему відомість'}
                  </Button>
                </div>
              </div>
            )}

            {/* Тема кваліфікаційної роботи */}
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Тема кваліфікаційної роботи (укр.)</Label>
                <Input value={titleUk} onChange={(e) => setTitleUk(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Тема (англ.)</Label>
                <Input value={titleEn} onChange={(e) => setTitleEn(e.target.value)} />
              </div>
            </div>

            {/* Відзнака + статус */}
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <Checkbox checked={honors} onCheckedChange={(v) => setHonors(v === true)} />
                Диплом з відзнакою
                {diploma.honorsSuggested !== honors && (
                  <span className="text-xs text-muted-foreground">
                    (рекомендовано: {diploma.honorsSuggested ? 'так' : 'ні'})
                  </span>
                )}
              </label>
              <div className="flex items-center gap-2">
                <Label className="text-sm">Статус</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as DiplomaStatus)}>
                  <SelectTrigger className="h-8 w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DRAFT">Чернетка</SelectItem>
                    <SelectItem value="READY">Готовий</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Дії */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
              <Button
                size="sm"
                onClick={handleSave}
                disabled={updateMut.isPending}
              >
                {updateMut.isPending ? (
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-1.5" />
                )}
                Зберегти
              </Button>
              <div className="flex-1" />
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDownload('diploma')}
                disabled={downloading !== null}
              >
                {downloading === 'diploma' ? (
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                ) : (
                  <FileText className="w-4 h-4 mr-1.5" />
                )}
                Диплом
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDownload('addendum')}
                disabled={downloading !== null}
              >
                {downloading === 'addendum' ? (
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                ) : (
                  <Download className="w-4 h-4 mr-1.5" />
                )}
                Додаток
              </Button>
            </div>

            {diploma.isManual && (
              <div className="flex flex-wrap items-center gap-2">
                {confirmDelete ? (
                  <>
                    <span className="text-sm text-destructive">
                      Видалити диплом разом із відомістю? Відновити його не можна.
                    </span>
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={deleteMut.isPending}
                      onClick={() =>
                        deleteMut.mutate(diploma.id, { onSuccess: () => onOpenChange(false) })
                      }
                    >
                      Так, видалити
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setConfirmDelete(false)}>
                      Скасувати
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 className="w-4 h-4 mr-1.5" />
                    Видалити доданий вручну диплом
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
        {diploma && dialog === 'data' && (
          <DiplomaDataDialog diploma={diploma} onClose={() => setDialog(null)} />
        )}
        {diploma && dialog === 'sheet' && (
          <DiplomaSheetDialog
            diploma={diploma}
            onClose={() => setDialog(null)}
            onSaved={(saved) => setHonors(saved.isHonors)}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}
