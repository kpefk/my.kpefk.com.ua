'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Archive, Copy, SendHorizonal, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useUser } from '@/store/auth.store'

import {
  useCurriculumVersion,
  useDeleteVersion,
  useDeprecateVersion,
  useDuplicateVersion,
  usePublishVersion,
} from '../api'
import { CurriculumStructureTable } from './curriculum-structure-table'

const MANAGER_ROLES = ['HEAD_OF_DEPARTMENT', 'DEPUTY_DIRECTOR', 'DIRECTOR', 'ADMINISTRATOR']

export function VersionStructureClient() {
  const { id, versionId } = useParams<{ id: string; versionId: string }>()
  const router = useRouter()
  const user = useUser()
  const canManage = !!user && MANAGER_ROLES.includes(user.role)

  const [publishConfirm, setPublishConfirm] = useState(false)
  const [deprecateConfirm, setDeprecateConfirm] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState(false)

  const { data: version, isLoading } = useCurriculumVersion(versionId)
  const publishVersion = usePublishVersion()
  const deprecateVersion = useDeprecateVersion()
  const duplicateVersion = useDuplicateVersion()
  const deleteVersion = useDeleteVersion()

  const isDraft = version && !version.isPublished
  const isPublished = version?.isPublished && !version?.deprecatedAt

  return (
    <div className="flex flex-col gap-0">
      {/* Action bar */}
      {canManage && !isLoading && version && (
        <div className="flex flex-wrap items-center justify-end gap-2 border-b border-border px-4 py-3 sm:px-6">
          {/* Draft → Publish */}
          {isDraft && (
            <Button size="sm" onClick={() => setPublishConfirm(true)}>
              <SendHorizonal size={16} strokeWidth={1.5} />
              Опублікувати версію
            </Button>
          )}

          {/* Published → Deprecate */}
          {isPublished && (
            <Button size="sm" variant="outline" onClick={() => setDeprecateConfirm(true)}>
              <Archive size={16} strokeWidth={1.5} />
              Позначити як застарілу
            </Button>
          )}

          {/* Duplicate */}
          <Button
            size="sm"
            variant="ghost"
            disabled={duplicateVersion.isPending}
            onClick={() =>
              duplicateVersion.mutate({
                sourceVersionId: versionId,
                targetCurriculumId: id,
              })
            }
          >
            <Copy size={16} strokeWidth={1.5} />
            Дублювати як чернетку
          </Button>

          {/* Delete draft — only for unpublished, non-deprecated versions */}
          {isDraft && (
            <Button
              size="sm"
              variant="ghost"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              disabled={deleteVersion.isPending}
              onClick={() => setDeleteConfirm(true)}
            >
              <Trash2 size={16} strokeWidth={1.5} />
              Видалити чернетку
            </Button>
          )}

        </div>
      )}

      {/* Structure table */}
      <CurriculumStructureTable version={version} isLoading={isLoading} canEdit={!!isDraft && canManage} />

      {/* Publish confirm */}
      <Dialog open={publishConfirm} onOpenChange={setPublishConfirm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Опублікувати версію?</DialogTitle>
            <DialogDescription>
              Після публікації версія стає актуальною для прив&#39;язаних груп. Зміна структури буде
              неможлива. Ви можете дублювати її для подальшого редагування.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPublishConfirm(false)}>
              Скасувати
            </Button>
            <Button
              disabled={publishVersion.isPending}
              onClick={() => {
                publishVersion.mutate(versionId, { onSuccess: () => setPublishConfirm(false) })
              }}
            >
              Опублікувати
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deprecate confirm */}
      <Dialog open={deprecateConfirm} onOpenChange={setDeprecateConfirm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Позначити версію як застарілу?</DialogTitle>
            <DialogDescription>
              Версія залишиться в системі, але більше не вважатиметься актуальною. Прив&#39;язані
              групи потрібно буде переприв&#39;язати до іншої версії.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeprecateConfirm(false)}>
              Скасувати
            </Button>
            <Button
              variant="destructive"
              disabled={deprecateVersion.isPending}
              onClick={() => {
                deprecateVersion.mutate(versionId, {
                  onSuccess: () => setDeprecateConfirm(false),
                })
              }}
            >
              Позначити як застарілу
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete draft confirm */}
      <Dialog open={deleteConfirm} onOpenChange={setDeleteConfirm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Видалити чернеткову версію?</DialogTitle>
            <DialogDescription>
              Версію навчального плану{version ? ` № ${version.versionNumber}` : ''} та всю її
              структуру (розділи, компоненти, семестри, бюджет часу, календар) буде безповоротно видалено. Цю дію
              неможливо скасувати.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(false)}>
              Скасувати
            </Button>
            <Button
              variant="destructive"
              disabled={deleteVersion.isPending}
              onClick={() => {
                deleteVersion.mutate(
                  { versionId, curriculumId: id },
                  {
                    onSuccess: () => {
                      setDeleteConfirm(false)
                      router.push(`/academic-plans/${id}`)
                    },
                  },
                )
              }}
            >
              {deleteVersion.isPending ? 'Видалення…' : 'Видалити назавжди'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
