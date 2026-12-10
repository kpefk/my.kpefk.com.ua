'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import { useCreateQualificationUpgrade, useUpdateQualificationUpgrade } from '../api'
import {
  formatQualificationUpgrade,
  HOURS_PER_ECTS_CREDIT,
  parseCredits,
  QUALIFICATION_DOCUMENT_TYPES,
  type QualificationUpgradeDto,
} from '../types'

interface QualificationUpgradeDialogProps {
  open: boolean
  onClose: () => void
  teacherId: string
  /** null = новий запис */
  upgrade: QualificationUpgradeDto | null
}

function creditsFromHours(hours: string): string {
  const h = Number(hours)
  if (!Number.isFinite(h) || h <= 0) return ''
  return String(Math.round((h / HOURS_PER_ECTS_CREDIT) * 100) / 100)
}

export function QualificationUpgradeDialog({ open, onClose, teacherId, upgrade }: QualificationUpgradeDialogProps) {
  const createMut = useCreateQualificationUpgrade()
  const updateMut = useUpdateQualificationUpgrade()

  const [organizationName, setOrganizationName] = useState('')
  const [documentType, setDocumentType] = useState('')
  const [certificateNumber, setCertificateNumber] = useState('')
  const [courseName, setCourseName] = useState('')
  const [issueDate, setIssueDate] = useState('')
  const [hours, setHours] = useState('')
  const [credits, setCredits] = useState('')
  const [creditsTouched, setCreditsTouched] = useState(false)

  // Скидання стану при відкритті — під час рендеру, а не в ефекті.
  const [prevOpen, setPrevOpen] = useState(false)
  const [prevUpgrade, setPrevUpgrade] = useState(upgrade)
  if (open !== prevOpen || upgrade !== prevUpgrade) {
    setPrevOpen(open)
    setPrevUpgrade(upgrade)
    if (open) {
      const c = upgrade ? parseCredits(upgrade.ectsCredits) : null
      setOrganizationName(upgrade?.organizationName ?? '')
      setDocumentType(upgrade?.documentType ?? QUALIFICATION_DOCUMENT_TYPES[0])
      setCertificateNumber(upgrade?.certificateNumber ?? '')
      setCourseName(upgrade?.courseName ?? '')
      setIssueDate(upgrade ? upgrade.endDate.slice(0, 10) : '')
      setHours(upgrade ? String(upgrade.hours) : '')
      setCredits(c !== null ? String(c) : '')
      setCreditsTouched(!!upgrade)
    }
  }

  const hoursNum = Number(hours)
  const creditsNum = credits.trim() === '' ? null : Number(credits.replace(',', '.'))
  const creditsValid = creditsNum === null || (Number.isFinite(creditsNum) && creditsNum > 0)
  const canSave =
    organizationName.trim() !== '' &&
    documentType.trim() !== '' &&
    courseName.trim() !== '' &&
    issueDate !== '' &&
    Number.isInteger(hoursNum) &&
    hoursNum > 0 &&
    creditsValid
  const pending = createMut.isPending || updateMut.isPending

  const payload = {
    organizationName: organizationName.trim(),
    documentType: documentType.trim(),
    certificateNumber: certificateNumber.trim() || null,
    courseName: courseName.trim(),
    issueDate,
    hours: hoursNum,
    ectsCredits: creditsNum,
  }

  // Попередній перегляд — той самий рядок, що піде в картку і в ЄДЕБО.
  const preview = canSave
    ? formatQualificationUpgrade({
        id: '',
        source: 'MANUAL',
        rawText: null,
        organizationName: payload.organizationName,
        documentType: payload.documentType,
        certificateNumber: payload.certificateNumber,
        courseName: payload.courseName,
        startDate: issueDate,
        endDate: issueDate,
        hours: hoursNum,
        ectsCredits: creditsNum,
        edboPushedAt: null,
        url: null,
        createdAt: '',
      })
    : null

  function handleSave() {
    const onSuccess = () => onClose()
    if (upgrade) {
      updateMut.mutate({ teacherId, id: upgrade.id, ...payload }, { onSuccess })
    } else {
      createMut.mutate({ teacherId, ...payload }, { onSuccess })
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{upgrade ? 'Редагувати підвищення кваліфікації' : 'Нове підвищення кваліфікації'}</DialogTitle>
          <DialogDescription>Поля в порядку відомостей про підвищення кваліфікації.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="qu-org">Найменування закладу *</Label>
            <Input
              id="qu-org"
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
              placeholder="ТОВ «Академія цифрового розвитку»"
              maxLength={500}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="qu-doc">Вид документа *</Label>
              <Input
                id="qu-doc"
                list="qu-doc-types"
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
                maxLength={100}
              />
              <datalist id="qu-doc-types">
                {QUALIFICATION_DOCUMENT_TYPES.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </div>
            <div className="space-y-2">
              <Label htmlFor="qu-num">Номер документа</Label>
              <Input
                id="qu-num"
                value={certificateNumber}
                onChange={(e) => setCertificateNumber(e.target.value)}
                placeholder="AIAFEC3-7406"
                maxLength={100}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="qu-topic">Тема *</Label>
            <Input
              id="qu-topic"
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              placeholder="Академія ШІ для освітян 3.0 від Google"
              maxLength={500}
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2">
              <Label htmlFor="qu-date">Дата видачі *</Label>
              <Input id="qu-date" type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="qu-hours">Годин *</Label>
              <Input
                id="qu-hours"
                type="number"
                min={1}
                step={1}
                value={hours}
                onChange={(e) => {
                  setHours(e.target.value)
                  // Кредити рахуємо з годин (30 год = 1 ЄКТС), поки їх не змінили вручну.
                  if (!creditsTouched) setCredits(creditsFromHours(e.target.value))
                }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="qu-credits">Кредитів ЄКТС</Label>
              <Input
                id="qu-credits"
                inputMode="decimal"
                value={credits}
                onChange={(e) => {
                  setCredits(e.target.value)
                  setCreditsTouched(true)
                }}
              />
            </div>
          </div>

          {preview && (
            <div className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm">
              <p className="text-xs text-muted-foreground mb-0.5">Як виглядатиме запис</p>
              <p className="leading-snug">{preview}</p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Скасувати
          </Button>
          <Button onClick={handleSave} disabled={!canSave || pending}>
            {pending ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : null}
            Зберегти
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
