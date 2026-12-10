import type { UserRole } from '@/lib/types/user-role.types'

export type TwoFactorMethod = 'NONE' | 'EMAIL' | 'TOTP'

export interface UserDto {
  id: string
  email: string
  role: UserRole
  isActive: boolean
  isTwoFactorEnabled: boolean
  twoFactorMethod: TwoFactorMethod
  student?: {
    personFIO: string | null
    groupName: string | null
  } | null
  teacher?: {
    id: string
    lastName: string | null
    firstName: string | null
    middleName: string | null
    positionName: string | null
    /** Фото з профілю викладача (GET /users/profile, /users/by-id/:id) */
    photoUrl?: string | null
  } | null
  createdAt: string
  updatedAt: string
}

export interface LoginPayload {
  email: string
  password: string
  code?: string
}

export interface RegisterStudentPayload {
  email: string
  password: string
  consent: boolean
  rnokpp?: string
  no_rnokpp?: boolean
  serial_ticket?: string
  number_ticket?: string
  no_student_ticket?: boolean
  serial_passport?: string
  number_passport?: string
}

export interface AuthResponse {
  user: UserDto
}

export interface TwoFactorResponse {
  message: string
}

export interface ResetPasswordPayload {
  email: string
}

export interface NewPasswordPayload {
  password: string
}
