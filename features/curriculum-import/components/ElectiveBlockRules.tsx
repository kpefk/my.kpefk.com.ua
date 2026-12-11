'use client'

import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

import {
  ELECTIVE_CHOOSER_LABELS,
  type ElectiveChooser,
} from '@/features/academic-plans/types'

import type { ParsedCurriculum, ParsedElectiveBlockRule } from '../types'

/** Правило вибору блоку, як його вводять на сторінці перегляду. */
export interface BlockRuleInput {
  /** Скільки дисциплін обирає здобувач. */
  count: number
  /** Обсяг вибору в кредитах; порожньо — рахується за кількістю. */
  ects: string
  chosenBy: ElectiveChooser
}

export const DEFAULT_BLOCK_RULE: BlockRuleInput = { count: 1, ects: '', chosenBy: 'STUDENT' }

const ruleOf = (rules: Record<string, BlockRuleInput>, groupCode: string): BlockRuleInput =>
  rules[groupCode] ?? DEFAULT_BLOCK_RULE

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
  rules: Record<string, BlockRuleInput>,
): number {
  const mandatory = parsed.sections
    .filter((s) => s.part === 'PROFESSIONAL')
    .flatMap((s) => s.components)
    .filter((c) => !c.isElectivePlaceholder && !(c.isElective && c.electiveGroupCode))
    .reduce((acc, c) => acc + (c.ects ?? 0), 0)
  const elective = blocks.reduce((acc, b) => {
    if (b.optionEcts.length === 0) return acc
    const offered = b.optionEcts.reduce((s, e) => s + e, 0)
    const rule = ruleOf(rules, b.groupCode)
    const ects = Number(rule.ects)
    if (rule.ects !== '' && ects > 0) return acc + Math.min(ects, offered)
    const avg = offered / b.optionEcts.length
    return acc + avg * Math.min(rule.count, b.optionEcts.length)
  }, 0)
  return Math.round((mandatory + elective) * 100) / 100
}

/** Правила блоків у форматі тіла запиту commit. */
export function toBlockRules(
  blocks: ElectiveBlockSummary[],
  rules: Record<string, BlockRuleInput>,
): ParsedElectiveBlockRule[] {
  return blocks.map((b) => {
    const rule = ruleOf(rules, b.groupCode)
    const n = Math.min(Math.max(1, rule.count), b.optionEcts.length)
    const ects = Number(rule.ects)
    return {
      groupCode: b.groupCode,
      minSelections: n,
      maxSelections: n,
      selectionEcts: rule.ects !== '' && ects > 0 ? ects : null,
      chosenBy: rule.chosenBy,
    }
  })
}

interface ElectiveBlockRulesProps {
  blocks: ElectiveBlockSummary[]
  rules: Record<string, BlockRuleInput>
  onRuleChange: (groupCode: string, value: BlockRuleInput) => void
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
          Вкажіть, скільки дисциплін обирає здобувач у кожному блоці, або обсяг вибору в кредитах,
          якщо ОПП задає вибір кредитами з дисциплін різного обсягу. Обсяг плану рахується як
          обовʼязкові компоненти плюс обсяг вибору, а не сума всіх альтернатив. Блоки «за вибором
          закладу» не входять у 10 % вільного вибору.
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
                <TableHead className="w-28">Обрати, шт.</TableHead>
                <TableHead className="w-32">Або кредитів</TableHead>
                <TableHead className="w-56">Хто обирає</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {blocks.map((b) => {
                const rule = ruleOf(rules, b.groupCode)
                return (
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
                      value={rule.count}
                      onChange={(e) =>
                        onRuleChange(b.groupCode, { ...rule, count: Number(e.target.value) })
                      }
                      className="h-8 w-20"
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min={0}
                      step="0.5"
                      value={rule.ects}
                      placeholder="—"
                      onChange={(e) => onRuleChange(b.groupCode, { ...rule, ects: e.target.value })}
                      className="h-8 w-24"
                    />
                  </TableCell>
                  <TableCell>
                    <Select
                      value={rule.chosenBy}
                      onValueChange={(v) =>
                        onRuleChange(b.groupCode, { ...rule, chosenBy: v as ElectiveChooser })
                      }
                    >
                      <SelectTrigger className="h-8">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(Object.keys(ELECTIVE_CHOOSER_LABELS) as ElectiveChooser[]).map((k) => (
                          <SelectItem key={k} value={k}>
                            {ELECTIVE_CHOOSER_LABELS[k]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                </TableRow>
                )
              })}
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
