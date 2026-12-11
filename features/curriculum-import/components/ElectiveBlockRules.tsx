'use client'

import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

import type { ParsedCurriculum, ParsedElectiveBlockRule } from '../types'

export interface ElectiveBlockSummary {
  groupCode: string
  optionEcts: number[]
}

/** Вибіркові блоки ОПП з реальними (не «Дисципліна 2/3») альтернативами. */
export function summarizeElectiveBlocks(parsed: ParsedCurriculum): ElectiveBlockSummary[] {
  const byGroup = new Map<string, number[]>()
  for (const c of parsed.sections
    .filter((s) => s.part === 'PROFESSIONAL')
    .flatMap((s) => s.components)) {
    if (!c.isElective || c.isElectivePlaceholder || !c.electiveGroupCode) continue
    const list = byGroup.get(c.electiveGroupCode) ?? []
    list.push(c.ects ?? 0)
    byGroup.set(c.electiveGroupCode, list)
  }
  return [...byGroup].map(([groupCode, optionEcts]) => ({ groupCode, optionEcts }))
}

/**
 * Обсяг ОПП так, як його рахує бекенд: обовʼязкові компоненти + для кожного
 * блоку «обрати N» × середній обсяг альтернативи.
 */
export function computeOppVolume(
  parsed: ParsedCurriculum,
  blocks: ElectiveBlockSummary[],
  rules: Record<string, number>,
): number {
  const mandatory = parsed.sections
    .filter((s) => s.part === 'PROFESSIONAL')
    .flatMap((s) => s.components)
    .filter((c) => !c.isElectivePlaceholder && !(c.isElective && c.electiveGroupCode))
    .reduce((acc, c) => acc + (c.ects ?? 0), 0)
  const elective = blocks.reduce((acc, b) => {
    if (b.optionEcts.length === 0) return acc
    const avg = b.optionEcts.reduce((s, e) => s + e, 0) / b.optionEcts.length
    return acc + avg * Math.min(rules[b.groupCode] ?? 1, b.optionEcts.length)
  }, 0)
  return Math.round((mandatory + elective) * 100) / 100
}

/** Правила блоків у форматі тіла запиту commit. */
export function toBlockRules(
  blocks: ElectiveBlockSummary[],
  rules: Record<string, number>,
): ParsedElectiveBlockRule[] {
  return blocks.map((b) => {
    const n = Math.min(Math.max(1, rules[b.groupCode] ?? 1), b.optionEcts.length)
    return { groupCode: b.groupCode, minSelections: n, maxSelections: n }
  })
}

interface ElectiveBlockRulesProps {
  blocks: ElectiveBlockSummary[]
  rules: Record<string, number>
  onRuleChange: (groupCode: string, value: number) => void
  computedVolume: number
  declaredVolume: string
  onDeclaredVolumeChange: (value: string) => void
}

/**
 * Обсяг ОПП і правила вибору у вибіркових блоках. У плані КПЕФК кожен блок —
 * «обрати 1»; в інших закладах здобувач часто обирає кілька дисциплін з
 * відкритого переліку («5 з 10»), і без цього обсяг плану рахується хибно.
 */
export function ElectiveBlockRules({
  blocks,
  rules,
  onRuleChange,
  computedVolume,
  declaredVolume,
  onDeclaredVolumeChange,
}: ElectiveBlockRulesProps) {
  return (
    <Card className="p-6 space-y-4">
      <div>
        <h2 className="font-semibold">Обсяг ОПП і вибіркові блоки</h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Вкажіть, скільки дисциплін здобувач обирає в кожному блоці. Обсяг плану рахується як
          обовʼязкові компоненти плюс обсяг вибору, а не сума всіх альтернатив.
        </p>
      </div>

      {blocks.length > 0 && (
        <div className="rounded-lg border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Блок</TableHead>
                <TableHead className="w-28 text-right">Альтернатив</TableHead>
                <TableHead className="w-36 text-right">Пропозиція, ЄКТС</TableHead>
                <TableHead className="w-32">Обрати</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {blocks.map((b) => (
                <TableRow key={b.groupCode}>
                  <TableCell className="font-mono text-xs">{b.groupCode}</TableCell>
                  <TableCell className="text-right">{b.optionEcts.length}</TableCell>
                  <TableCell className="text-right">
                    {Math.round(b.optionEcts.reduce((s, e) => s + e, 0) * 10) / 10}
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min={1}
                      max={b.optionEcts.length}
                      value={rules[b.groupCode] ?? 1}
                      onChange={(e) => onRuleChange(b.groupCode, Number(e.target.value))}
                      className="h-8 w-20"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>Обсяг за розрахунком, ЄКТС</Label>
          <Input value={computedVolume} readOnly disabled />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Обсяг за текстом ОПП, ЄКТС</Label>
          <Input
            type="number"
            min={1}
            step="0.01"
            value={declaredVolume}
            onChange={(e) => onDeclaredVolumeChange(e.target.value)}
            placeholder="Необовʼязково, напр. 120"
          />
        </div>
      </div>
    </Card>
  )
}
