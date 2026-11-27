export const USER_ROLES = {
  STUDENT: 'Студент',
  TEACHER: 'Викладач',
  SCHEDULE_DISPATCHER: 'Диспетчер розкладу',
  HEAD_OF_DEPARTMENT: 'Завідувач відділення',
  DEPUTY_DIRECTOR: 'Заступник директора',
  DIRECTOR: 'Директор',
  ADMINISTRATOR: 'Адміністратор',
} as const

export type UserRole = keyof typeof USER_ROLES

export const USER_ROLE_LABELS: Record<UserRole, string> = USER_ROLES
