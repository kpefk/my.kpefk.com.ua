// ─── Subgroup DTOs (mirror backend src/subgroups/dto/subgroups.dto.ts) ───────

import type { UserRole } from '@/lib/types/user-role.types'

export interface SubgroupStudentDto {
  studentId: string
  fullName: string
  /** 0 = не призначено; 1..N — номер підгрупи. */
  subgroupNumber: number
}

export interface SubgroupSplitDto {
  componentTermId: string
  componentName: string
  /** Скільки підгруп передбачає РНП. */
  subgroupCount: number
  groupId: string
  students: SubgroupStudentDto[]
}

// ─── Request payloads ─────────────────────────────────────────────────────────

export interface SubgroupAssignmentInput {
  studentId: string
  /** 1..N; непризначених студентів у payload не передаємо. */
  subgroupNumber: number
}

export interface SetSubgroupsPayload {
  groupId: string
  academicYear: string
  assignments: SubgroupAssignmentInput[]
}

export interface AutoSplitPayload {
  groupId: string
  academicYear: string
  subgroupCount: number
}

// ─── Access ───────────────────────────────────────────────────────────────────

/** Ролі, яким бекенд дозволяє `/subgroups` (SUBGROUP_MANAGER_ROLES). */
export const SUBGROUP_MANAGER_ROLES: readonly UserRole[] = [
  'SCHEDULE_DISPATCHER',
  'DEPUTY_DIRECTOR',
  'DIRECTOR',
  'ADMINISTRATOR',
]

export function canManageSubgroups(role: UserRole | undefined): boolean {
  return role !== undefined && SUBGROUP_MANAGER_ROLES.includes(role)
}
