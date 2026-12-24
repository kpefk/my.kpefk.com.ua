import type { DiplomaGrade } from '../types'

export const GRADE_CELL_STYLE: Record<DiplomaGrade, string> = {
  EXCELLENT: 'bg-success-soft text-success',
  GOOD: 'bg-info-soft text-info',
  SATISFACTORY: 'bg-warning-soft text-warning',
  PASSED: 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300',
}

// Диференційована шкала: 5 → Відмінно, 4 → Добре, 3 → Задовільно.
export const DIFF_KEY_TO_GRADE: Record<string, DiplomaGrade> = {
  '5': 'EXCELLENT',
  '4': 'GOOD',
  '3': 'SATISFACTORY',
}
// Зараховано: клавіші «з»/«z»/«+».
export const CREDIT_KEYS = new Set(['з', 'З', 'z', 'Z', '+'])
export const CLEAR_KEYS = new Set(['0', 'Backspace', 'Delete'])
