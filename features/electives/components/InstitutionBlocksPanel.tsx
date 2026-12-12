'use client'

import { useState } from 'react'
import { Building2, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Combobox } from '@/components/ui/combobox'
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
import { useGroups } from '@/features/groups/api'
import { DEFAULT_GROUP_FILTERS } from '@/features/groups/types'

import { useAssignInstitutionBlock, useInstitutionBlocks } from '../api'
import type { InstitutionBlockDto } from '../types'
import { WC_PROPAGATION_LABELS } from '../types'

/**
 * Блоки «за вибором закладу»: здобувачі їх не обирають, ОК групі
 * призначається наказом директора і вноситься до РНП.
 */
export function InstitutionBlocksPanel() {
  const [groupId, setGroupId] = useState('')
  const { data: groups = [], isLoading: groupsLoading } = useGroups(DEFAULT_GROUP_FILTERS)
  const { data, isLoading } = useInstitutionBlocks(groupId)
  const [editing, setEditing] = useState<InstitutionBlockDto | null>(null)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-64 space-y-1.5">
          <Label className="text-xs">Група</Label>
          <Combobox
            options={groups.map(g => ({ id: g.id, label: g.name }))}
            value={groupId}
            onChange={setGroupId}
            placeholder="Оберіть групу"
            loading={groupsLoading}
          />
        </div>
        <p className="max-w-xl text-xs text-muted-foreground">
          Вибіркові блоки, які за навчальним планом обирає заклад. ОК для групи призначається
          наказом директора і вноситься до робочого навчального плану відповідного року.
        </p>
      </div>

      {!groupId ? null : isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : !data || data.blocks.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          У навчальному плані групи немає блоків за вибором закладу.
        </p>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Блок</TableHead>
                <TableHead className="w-24">Семестр</TableHead>
                <TableHead className="w-28">Рік</TableHead>
                <TableHead>Освітній компонент</TableHead>
                <TableHead className="w-36" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.blocks.map(block => {
                const chosen = block.options.find(o => o.id === block.selection?.componentId)
                return (
                  <TableRow key={block.id}>
                    <TableCell className="font-medium">{block.name}</TableCell>
                    <TableCell>{block.semesterNumber}</TableCell>
                    <TableCell>{block.academicYear}</TableCell>
                    <TableCell>
                      {chosen ? (
                        <span>
                          {chosen.name}
                          <Badge variant="secondary" className="ml-2 text-[10px]">
                            наказ №{block.selection?.orderNumber ?? '—'}
                          </Badge>
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Не призначено</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" onClick={() => setEditing(block)}>
                        <Building2 size={14} className="mr-1.5" />
                        {chosen ? 'Змінити' : 'Призначити'}
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {editing && data && (
        <AssignInstitutionBlockDialog
          block={editing}
          groupId={data.group.id}
          groupName={data.group.name}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}

function AssignInstitutionBlockDialog({
  block,
  groupId,
  groupName,
  onClose,
}: {
  block: InstitutionBlockDto
  groupId: string
  groupName: string
  onClose: () => void
}) {
  const assign = useAssignInstitutionBlock()
  const [componentId, setComponentId] = useState(block.selection?.componentId ?? block.options[0]?.id ?? '')
  const [orderNumber, setOrderNumber] = useState('')
  const [orderDate, setOrderDate] = useState('')

  const submit = () => {
    assign.mutate(
      {
        blockId: block.id,
        groupId,
        data: {
          componentId,
          orderNumber: orderNumber.trim(),
          ...(orderDate && { orderDate }),
        },
      },
      {
        onSuccess: result => {
          toast.success(
            `«${result.componentName}» призначено групі ${groupName} · РНП ${result.academicYear}: ` +
              WC_PROPAGATION_LABELS[result.workingCurriculum.status],
          )
          onClose()
        },
      },
    )
  }

  return (
    <Dialog open onOpenChange={v => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {block.name} · {groupName}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm">
          <div className="space-y-1.5">
            <Label className="text-xs">Освітній компонент</Label>
            <Select value={componentId} onValueChange={setComponentId}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="Оберіть ОК" />
              </SelectTrigger>
              <SelectContent>
                {block.options.map(o => (
                  <SelectItem key={o.id} value={o.id} className="text-xs">
                    {o.code ? `${o.code} · ` : ''}
                    {o.name} ({Number(o.totalEcts)} кр.)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Input value={orderNumber} onChange={e => setOrderNumber(e.target.value)} placeholder="№ наказу" />
            <Input type="date" value={orderDate} onChange={e => setOrderDate(e.target.value)} />
          </div>
          <p className="text-xs text-muted-foreground">
            ОК стає обов’язковим для групи у {block.semesterNumber} семестрі ({block.academicYear}) і
            вноситься до робочого навчального плану.
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Скасувати
          </Button>
          <Button onClick={submit} disabled={assign.isPending || !componentId || !orderNumber.trim()}>
            {assign.isPending && <Loader2 size={14} className="mr-1.5 animate-spin" />}
            Призначити наказом
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
