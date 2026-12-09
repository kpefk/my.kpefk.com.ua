// Дзеркало backend `src/notifications/dto/notifications.dto.ts` і
// `notification-categories.ts`.

export const NOTIFICATION_CATEGORIES = [
  'schedule',
  'grades',
  'attendance',
  'surveys',
  'electives',
  'journal',
  'security',
] as const
export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number]

export type NotificationType =
  | 'SCHEDULE_CANCELLED'
  | 'SCHEDULE_TEACHER_CHANGE'
  | 'SCHEDULE_ROOM_CHANGE'
  | 'SCHEDULE_MOVED'
  | 'SCHEDULE_SUBSTITUTION_REMOVED'
  | 'SCHEDULE_PUBLISHED'
  | 'SUBSTITUTION_ASSIGNED'
  | 'JOURNAL_REMINDER'
  | 'ATTENDANCE_RISK'
  | 'SURVEY_NEW'
  | 'SECURITY'

export interface NotificationDto {
  id: string
  type: NotificationType
  category: NotificationCategory
  title: string
  body: string
  /** Deep-link мобільного застосунку: `route` + ідентифікатори (усі значення — рядки). */
  data: Record<string, string>
  readAt: string | null
  createdAt: string
  updatedAt: string
}

export interface NotificationPageDto {
  items: NotificationDto[]
  nextCursor: string | null
  unreadCount: number
}

export interface UnreadCountDto {
  unreadCount: number
}

export interface MarkAllReadResultDto {
  updated: number
}

export interface NotificationPreferencesDto {
  schedule: boolean
  grades: boolean
  /** Показувати значення оцінки в push. */
  showGradeValue: boolean
  attendance: boolean
  surveys: boolean
  electives: boolean
  journalReminder: boolean
  curatorAttendance: boolean
  curatorGroupSchedule: boolean
  quietHoursEnabled: boolean
  /** `HH:MM` */
  quietFrom: string
  /** `HH:MM` */
  quietTo: string
  /** `HH:MM` */
  journalReminderTime: string
}

export type UpdateNotificationPreferencesPayload = Partial<NotificationPreferencesDto>
