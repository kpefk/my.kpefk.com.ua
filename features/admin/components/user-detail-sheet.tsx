'use client'

import { useState } from 'react'
import {
  KeyRound,
  Link as LinkIcon,
  Loader2,
  ShieldOff,
  Unlink,
  UserCheck,
  UserX,
} from 'lucide-react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { StatusMark } from '@/components/common/status-mark'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Combobox } from '@/components/ui/combobox'
import { USER_ROLE_LABELS, type UserRole } from '@/lib/types/user-role.types'

import { useAdminReset2FA } from '@/features/auth/api/security'
import {
  useDeactivateUser,
  useLinkTeacher,
  useResetPassword,
  useUnlinkedTeachers,
  useUpdateUser,
} from '../api'
import { canLinkTeacher, formatDate, getUserDisplayName, type AdminUserDto } from '../types'
import { toTeacherOptions } from './combobox-options'
import { SupervisedSpecialtiesSection } from './supervised-specialties-section'

function InfoSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium">{title}</h3>
      <div className="grid grid-cols-2 gap-x-4 gap-y-4">{children}</div>
    </div>
  )
}

function InfoField({ label, value, span }: { label: string; value: React.ReactNode; span?: boolean }) {
  return (
    <div className={span ? 'col-span-2 space-y-1' : 'space-y-1'}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="break-words text-sm">{value ?? '—'}</div>
    </div>
  )
}

const ALL_ROLES = Object.entries(USER_ROLE_LABELS) as [UserRole, string][]

const TWO_FACTOR_LABELS: Record<string, string> = {
  TOTP: 'Застосунок-автентифікатор',
  EMAIL: 'Код на пошту',
}

interface UserDetailSheetProps {
  user: AdminUserDto | null
  open: boolean
  onClose: () => void
}

export function UserDetailSheet({ user, open, onClose }: UserDetailSheetProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null)
  const [teacherId, setTeacherId] = useState('')
  const updateUser = useUpdateUser()
  const deactivateUser = useDeactivateUser()
  const resetPassword = useResetPassword()
  const reset2FA = useAdminReset2FA()
  const linkTeacher = useLinkTeacher()

  const teacherLinkAllowed = user !== null && canLinkTeacher(user.role)
  const { data: unlinkedTeachers = [], isFetching: teachersLoading } = useUnlinkedTeachers(
    open && teacherLinkAllowed
  )

  if (!user) return null

  const currentRole = selectedRole ?? user.role
  const roleChanged = currentRole !== user.role

  const handleRoleChange = (role: UserRole) => setSelectedRole(role)

  const handleSaveRole = () => {
    if (!roleChanged) return
    updateUser.mutate(
      { id: user.id, data: { role: currentRole } },
      { onSuccess: () => setSelectedRole(null) }
    )
  }

  const handleDeactivate = () => {
    deactivateUser.mutate(user.id, { onSuccess: onClose })
  }

  const handleActivate = () => {
    updateUser.mutate({ id: user.id, data: { isActive: true } }, { onSuccess: onClose })
  }

  const handleLinkTeacher = () => {
    if (!teacherId) return
    linkTeacher.mutate({ id: user.id, teacherId }, { onSuccess: () => setTeacherId('') })
  }

  const handleUnlinkTeacher = () => {
    linkTeacher.mutate({ id: user.id, teacherId: null }, { onSuccess: () => setTeacherId('') })
  }

  const teacherFullName = user.teacher
    ? [user.teacher.lastName, user.teacher.firstName, user.teacher.middleName]
        .filter(Boolean)
        .join(' ')
    : null

  const displayName = getUserDisplayName(user)

  return (
    <Sheet open={open} onOpenChange={(v) => { if (!v) { setSelectedRole(null); setTeacherId(''); onClose() } }}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:w-[520px] sm:max-w-[520px]">

        <SheetHeader className="px-6 pt-6 pb-4 border-b border-border">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <SheetTitle className="break-all text-lg font-medium leading-snug">{user.email}</SheetTitle>
              {displayName !== user.email && (
                <SheetDescription className="mt-0.5">{displayName}</SheetDescription>
              )}
            </div>
            {user.isActive ? (
              <StatusMark tone="solid" className="shrink-0 pt-1">Активний</StatusMark>
            ) : (
              <StatusMark tone="destructive" className="shrink-0 pt-1">Деактивований</StatusMark>
            )}
          </div>
        </SheetHeader>

        <div className="flex-1 px-6 py-5 space-y-6">

          <InfoSection title="Акаунт">
            <InfoField
              label="Роль"
              value={USER_ROLE_LABELS[user.role]}
            />
            <InfoField
              label="Двофакторна автентифікація"
              value={
                TWO_FACTOR_LABELS[user.twoFactorMethod] ? (
                  <StatusMark tone="solid">{TWO_FACTOR_LABELS[user.twoFactorMethod]}</StatusMark>
                ) : (
                  <StatusMark tone="hollow">Вимкнено</StatusMark>
                )
              }
            />
            <InfoField label="Перший вхід" value={user.isFirstLogin ? 'Ще не входив' : 'Вхід виконано'} />
            <InfoField label="Зареєстровано" value={formatDate(user.createdAt)} />
            <InfoField label="Останнє оновлення" value={formatDate(user.updatedAt)} />
          </InfoSection>

          {user.student && (
            <InfoSection title="Профіль студента">
              <InfoField label="ПІБ" value={user.student.personFIO} span />
              <InfoField label="Група" value={user.student.groupName} />
            </InfoSection>
          )}

          {/* Прив'язка картки викладача (ЄДЕБО) — для викладацьких і керівних ролей */}
          {teacherLinkAllowed ? (
            <div className="space-y-3">
              <h3 className="text-sm font-medium">Профіль викладача</h3>

              {user.teacher ? (
                <div className="flex items-start justify-between gap-3 rounded-lg border border-border p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium break-words">{teacherFullName}</p>
                    <p className="text-xs text-muted-foreground break-words">
                      {user.teacher.positionName ?? '—'}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0"
                    onClick={handleUnlinkTeacher}
                    disabled={linkTeacher.isPending}
                  >
                    {linkTeacher.isPending ? (
                      <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
                    ) : (
                      <Unlink size={16} strokeWidth={1.5} />
                    )}
                    Відв&apos;язати
                  </Button>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Картку викладача не прив&apos;язано. Оберіть викладача зі списку.
                </p>
              )}

              <div className="flex gap-2">
                <div className="flex-1 min-w-0">
                  <Combobox
                    options={toTeacherOptions(unlinkedTeachers)}
                    value={teacherId}
                    onChange={setTeacherId}
                    placeholder="Прізвище або посада"
                    emptyText="Всі викладачі вже мають акаунти"
                    loading={teachersLoading}
                    clearable
                  />
                </div>
                <Button
                  size="sm"
                  className="shrink-0"
                  onClick={handleLinkTeacher}
                  disabled={!teacherId || linkTeacher.isPending}
                >
                  {linkTeacher.isPending ? (
                    <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
                  ) : (
                    <LinkIcon size={16} strokeWidth={1.5} />
                  )}
                  {user.teacher ? 'Змінити' : "Прив'язати"}
                </Button>
              </div>
            </div>
          ) : (
            user.teacher && (
              <InfoSection title="Профіль викладача">
                <InfoField label="ПІБ" value={teacherFullName} span />
                <InfoField label="Посада" value={user.teacher.positionName} span />
              </InfoSection>
            )
          )}

          {/* Спеціальності відділення — лише для завідувача (ключ скидає чернетку при зміні користувача) */}
          {user.role === 'HEAD_OF_DEPARTMENT' && (
            <SupervisedSpecialtiesSection key={user.id} user={user} />
          )}

          {/* Зміна ролі */}
          <div className="space-y-3">
            <h3 className="text-sm font-medium">Змінити роль</h3>
            <div className="flex gap-2">
              <Select value={currentRole} onValueChange={(v) => handleRoleChange(v as UserRole)}>
                <SelectTrigger className="flex-1 bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ALL_ROLES.map(([value, label]) => (
                    <SelectItem key={value} value={value}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                size="sm"
                disabled={!roleChanged || updateUser.isPending}
                onClick={handleSaveRole}
              >
                {updateUser.isPending && <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />}
                Зберегти
              </Button>
            </div>
          </div>

        </div>

        <SheetFooter className="px-6 py-4 border-t border-border flex flex-col sm:flex-row gap-2 flex-wrap">
          {/* Скинути 2FA */}
          {user.twoFactorMethod !== 'NONE' && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" className="flex-1" disabled={reset2FA.isPending}>
                  {reset2FA.isPending ? <Loader2 size={16} strokeWidth={1.5} className="animate-spin" /> : <ShieldOff size={16} strokeWidth={1.5} />}
                  Скинути 2FA
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Скинути двофакторну автентифікацію?</AlertDialogTitle>
                  <AlertDialogDescription>
                    2FA для <span className="font-medium text-foreground">{user.email}</span> буде вимкнено.
                    Користувач зможе повторно налаштувати її самостійно.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Скасувати</AlertDialogCancel>
                  <AlertDialogAction onClick={() => reset2FA.mutate(user.id)}>
                    Скинути
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}

          {/* Скинути пароль */}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm" className="flex-1" disabled={resetPassword.isPending}>
                {resetPassword.isPending ? <Loader2 size={16} strokeWidth={1.5} className="animate-spin" /> : <KeyRound size={16} strokeWidth={1.5} />}
                Скинути пароль
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Скинути пароль?</AlertDialogTitle>
                <AlertDialogDescription>
                  Буде згенеровано новий тимчасовий пароль та надіслано на{' '}
                  <span className="font-medium text-foreground">{user.email}</span>.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Скасувати</AlertDialogCancel>
                <AlertDialogAction onClick={() => resetPassword.mutate(user.id)}>
                  Скинути
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          {/* Активувати / Деактивувати */}
          {user.isActive ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm" className="flex-1" disabled={deactivateUser.isPending}>
                  {deactivateUser.isPending ? <Loader2 size={16} strokeWidth={1.5} className="animate-spin" /> : <UserX size={16} strokeWidth={1.5} />}
                  Деактивувати
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Деактивувати акаунт?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Користувач <span className="font-medium text-foreground">{user.email}</span> втратить доступ до системи.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Скасувати</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDeactivate} className="bg-destructive hover:bg-destructive/90">
                    Деактивувати
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : (
            <Button
              size="sm"
              className="flex-1"
              onClick={handleActivate}
              disabled={updateUser.isPending}
            >
              {updateUser.isPending ? <Loader2 size={16} strokeWidth={1.5} className="animate-spin" /> : <UserCheck size={16} strokeWidth={1.5} />}
              Активувати
            </Button>
          )}

          <Button variant="ghost" size="sm" onClick={onClose}>Закрити</Button>
        </SheetFooter>

      </SheetContent>
    </Sheet>
  )
}
