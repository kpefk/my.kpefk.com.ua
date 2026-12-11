'use client'

import { useMemo, useState } from 'react'
import { Copy, ExternalLink, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { EmptyState } from '@/components/common/empty-state'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

import { useSpecialties } from '@/features/academic-plans/api'

import {
  useAdminCatalog,
  useCloneElectiveCatalog,
  useCreateElective,
  useDeleteElective,
  useUpdateCatalogStatus,
  useUpdateElective,
} from '../api'
import {
  CATALOG_STATUS_LABELS,
  type CatalogStatus,
  type ElectiveComponentDto,
} from '../types'

const STATUSES: CatalogStatus[] = ['DRAFT', 'OPEN', 'LATE', 'CLOSED']

interface FormState {
  name: string
  semester: string
  ectsCredits: string
  syllabusUrl: string
}

const EMPTY_FORM: FormState = {
  name: '',
  semester: '4',
  ectsCredits: '4',
  syllabusUrl: '',
}

export function ElectiveCatalogAdminPanel({ academicYear }: { academicYear: string }) {
  const { data: specialties = [], isLoading: specsLoading } = useSpecialties()
  const { data: catalog = [], isLoading: catalogLoading } = useAdminCatalog(academicYear)

  const createMut = useCreateElective()
  const updateMut = useUpdateElective()
  const deleteMut = useDeleteElective()
  const statusMut = useUpdateCatalogStatus()
  const cloneMut = useCloneElectiveCatalog()

  const [specialtyId, setSpecialtyId] = useState('')
  const specialty = specialties.find(s => s.id === specialtyId)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)

  const items = useMemo(
    () =>
      specialty
        ? catalog
            .filter(c => c.oppCode === specialty.code)
            .sort((a, b) => a.semester - b.semester || a.name.localeCompare(b.name, 'uk'))
        : [],
    [catalog, specialty],
  )

  function openCreate() {
    setEditId(null)
    setForm(EMPTY_FORM)
    setDialogOpen(true)
  }
  function openEdit(c: ElectiveComponentDto) {
    setEditId(c.id)
    setForm({
      name: c.name,
      semester: String(c.semester),
      ectsCredits: String(c.ectsCredits),
      syllabusUrl: c.syllabusUrl ?? '',
    })
    setDialogOpen(true)
  }

  function save() {
    if (!specialty) return
    const name = form.name.trim()
    const semester = Number(form.semester)
    const ectsCredits = Number(form.ectsCredits)
    if (!name || !semester || !ectsCredits) {
      toast.error('Заповніть назву, семестр та кредити')
      return
    }
    const syllabusUrl = form.syllabusUrl.trim() || undefined

    if (editId) {
      updateMut.mutate(
        { id: editId, data: { name, semester, ectsCredits, syllabusUrl: syllabusUrl ?? null } },
        {
          onSuccess: () => {
            toast.success('ВК оновлено')
            setDialogOpen(false)
          },
        },
      )
    } else {
      createMut.mutate(
        {
          name,
          oppCode: specialty.code,
          oppName: specialty.name,
          semester,
          ectsCredits,
          cyclicComm: '',
          syllabusUrl,
          academicYear,
        },
        {
          onSuccess: () => {
            toast.success('ВК додано до каталогу')
            setDialogOpen(false)
          },
        },
      )
    }
  }

  function remove(c: ElectiveComponentDto) {
    if (!window.confirm(`Видалити «${c.name}» з каталогу?`)) return
    deleteMut.mutate(c.id, { onSuccess: () => toast.success('ВК видалено') })
  }

  function cloneFromPrevYear() {
    const sourceYear = window.prompt(
      'Клонувати каталог ВК із якого року? (формат 2024-2025)',
    )?.trim()
    if (!sourceYear) return
    cloneMut.mutate(
      { sourceYear, targetYear: academicYear },
      { onSuccess: r => toast.success(`Скопійовано ${r.cloned} ВК у ${r.targetYear}`) },
    )
  }

  const saving = createMut.isPending || updateMut.isPending

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">Спеціальність</Label>
          {specsLoading ? (
            <Skeleton className="h-8 w-80" />
          ) : (
            <Select value={specialtyId || undefined} onValueChange={setSpecialtyId}>
              <SelectTrigger className="min-w-80 bg-background">
                <SelectValue placeholder="Оберіть спеціальність" />
              </SelectTrigger>
              <SelectContent>
                {specialties.map(s => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.code} · {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="outline" onClick={cloneFromPrevYear} disabled={cloneMut.isPending}>
            {cloneMut.isPending ? <Loader2 size={16} strokeWidth={1.5} className="animate-spin" /> : <Copy size={16} strokeWidth={1.5} />}
            Клонувати з року
          </Button>
          <Button onClick={openCreate} disabled={!specialty}>
            <Plus size={16} strokeWidth={1.5} />
            Додати ВК
          </Button>
        </div>
      </div>

      {!specialty ? (
        <div className="rounded-xl border border-dashed border-border">
          <EmptyState
            title="Оберіть спеціальність"
            text={`Тут буде каталог ВК спеціальності на ${academicYear} навчальний рік`}
          />
        </div>
      ) : catalogLoading ? (
        <Skeleton className="h-72 w-full rounded-xl" />
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border">
          <EmptyState
            title="Каталог порожній"
            text={`У каталозі ${specialty.code} ще немає ВК на ${academicYear}. Натисніть «Додати ВК»`}
          />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="w-20 text-right">Семестр</TableHead>
                <TableHead>Назва ВК</TableHead>
                <TableHead className="w-20 text-right">ЄКТС</TableHead>
                <TableHead className="w-44">Статус</TableHead>
                <TableHead className="w-24">
                  <span className="sr-only">Дії</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map(c => (
                <TableRow key={c.id}>
                  <TableCell className="text-right text-sm tabular-nums text-muted-foreground">{c.semester}</TableCell>
                  <TableCell>
                    <span className="font-medium">{c.name}</span>
                    {c.syllabusUrl && (
                      <a href={c.syllabusUrl} target="_blank" rel="noopener noreferrer"
                        aria-label="Силабус"
                        title="Силабус"
                        className="ml-2 inline-flex align-middle text-muted-foreground hover:text-primary">
                        <ExternalLink size={14} strokeWidth={1.5} />
                      </a>
                    )}
                  </TableCell>
                  <TableCell className="text-right text-sm tabular-nums">{c.ectsCredits}</TableCell>
                  <TableCell>
                    <Select
                      value={c.catalogStatus}
                      onValueChange={v =>
                        statusMut.mutate(
                          { id: c.id, catalogStatus: v },
                          { onSuccess: () => toast.success('Статус оновлено') },
                        )
                      }
                    >
                      <SelectTrigger size="sm" className="w-40 bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUSES.map(s => (
                          <SelectItem key={s} value={s}>{CATALOG_STATUS_LABELS[s]}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" className="size-8 text-muted-foreground"
                        aria-label="Редагувати" title="Редагувати" onClick={() => openEdit(c)}>
                        <Pencil size={16} strokeWidth={1.5} />
                      </Button>
                      <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive"
                        aria-label="Видалити" title="Видалити"
                        onClick={() => remove(c)} disabled={deleteMut.isPending}>
                        <Trash2 size={16} strokeWidth={1.5} />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Create / edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editId ? 'Редагувати ВК' : 'Додати ВК'}{specialty ? ` · ${specialty.code}` : ''}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Назва</Label>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="Напр. Вступ до кібербезпеки" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Семестр</Label>
                <Select value={form.semester} onValueChange={v => setForm(f => ({ ...f, semester: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="4">4</SelectItem>
                    <SelectItem value="5">5</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Кредити ЄКТС</Label>
                <Input type="number" min={1} value={form.ectsCredits}
                  onChange={e => setForm(f => ({ ...f, ectsCredits: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Силабус (URL, опц.)</Label>
              <Input value={form.syllabusUrl} onChange={e => setForm(f => ({ ...f, syllabusUrl: e.target.value }))}
                placeholder="https://" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Скасувати</Button>
            <Button onClick={save} disabled={saving}>
              {saving && <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />}
              {editId ? 'Зберегти' : 'Додати'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
