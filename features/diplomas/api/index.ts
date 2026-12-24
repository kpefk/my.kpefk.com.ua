'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from '@/lib/api/client'
import { apiErrorMessage } from '@/types/api'
import { ENDPOINTS } from '@/lib/api/endpoints'
import { downloadBlob } from '@/lib/download'

import type {
  AutofillResult,
  BatchReadiness,
  ComponentName,
  CreateDiplomaPayload,
  CreateTemplatePayload,
  DiplomaBatch,
  DiplomaDetail,
  DiplomaFormOptions,
  DiplomaSummary,
  EdboAccreditationRecord,
  GradeSheetData,
  ImportPreview,
  SetGradesPayload,
  SheetRowInput,
  SheetSource,
  TemplateComponent,
  TemplateDetail,
  TemplateSummary,
  UpdateDiplomaPayload,
  UpdateTemplatePayload,
} from '../types'

// ─── Query keys ────────────────────────────────────────────────────────────────

export const diplomaKeys = {
  all: ['diplomas'] as const,
  batches: () => [...diplomaKeys.all, 'batches'] as const,
  list: (batchId?: string) => [...diplomaKeys.all, 'list', batchId ?? ''] as const,
  gradeSheet: (batchId?: string) => [...diplomaKeys.all, 'grade-sheet', batchId ?? ''] as const,
  detail: (id: string) => [...diplomaKeys.all, 'detail', id] as const,
  formOptions: (batchId?: string) => [...diplomaKeys.all, 'form-options', batchId ?? ''] as const,
  sheetSources: (id: string) => [...diplomaKeys.all, 'sheet-sources', id] as const,
  readiness: (batchId: string) => [...diplomaKeys.all, 'readiness', batchId] as const,
  componentNames: (batchId: string) => [...diplomaKeys.all, 'component-names', batchId] as const,
  templates: () => ['diploma-templates'] as const,
  template: (id: string) => ['diploma-templates', id] as const,
}

// ─── Download helper ───────────────────────────────────────────────────────────

// ─── Batches + import ────────────────────────────────────────────────────────────

export function useBatches() {
  return useQuery({
    queryKey: diplomaKeys.batches(),
    queryFn: () => apiGet<DiplomaBatch[]>(ENDPOINTS.DIPLOMAS.BATCHES),
    staleTime: 30_000,
  })
}

export function useGradeSheet(batchId: string | undefined) {
  return useQuery({
    queryKey: diplomaKeys.gradeSheet(batchId),
    queryFn: () =>
      apiGet<GradeSheetData>(
        `${ENDPOINTS.DIPLOMAS.GRADE_SHEET}?batchId=${encodeURIComponent(batchId!)}`,
      ),
    enabled: !!batchId,
    staleTime: 10_000,
  })
}

export function useBatchApplyTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      batchId,
      templateId,
      groupName,
    }: {
      batchId: string
      templateId: string | null
      groupName?: string
    }) =>
      apiPost<{ count: number }>(ENDPOINTS.DIPLOMAS.BATCH_TEMPLATE(batchId), {
        templateId,
        groupName,
      }),
    onSuccess: (r, vars) => {
      void qc.invalidateQueries({ queryKey: [...diplomaKeys.all, 'grade-sheet', vars.batchId] })
      void qc.invalidateQueries({ queryKey: diplomaKeys.list(vars.batchId) })
      toast.success(`Шаблон застосовано до ${r.count} дипломів`)
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Помилка застосування шаблону')),
  })
}

export function useSyncEntryDocuments() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (batchId: string) => {
      // Паралельно: документи вступу (§6.2.2) + акредитація шаблонів
      const [entryRes, accredRes] = await Promise.all([
        apiPost<{ updated: number; skipped: number }>(
          ENDPOINTS.DIPLOMAS.BATCH_SYNC_ENTRY_DOCS(batchId),
        ),
        apiPost<{ updated: number; skipped: number; notFound: number }>(
          ENDPOINTS.DIPLOMAS.EDBO_ACCREDITATION_SYNC,
        ),
      ])
      return { entry: entryRes, accreditation: accredRes }
    },
    onSuccess: (r) => {
      void qc.invalidateQueries({ queryKey: diplomaKeys.all })
      const parts = [`документи: ${r.entry.updated}`]
      if (r.entry.skipped > 0) parts.push(`пропущено: ${r.entry.skipped}`)
      parts.push(`акредитація: ${r.accreditation.updated}`)
      if (r.accreditation.notFound > 0) parts.push(`не знайдено: ${r.accreditation.notFound}`)
      toast.success(`ЄДЕБО синхронізовано — ${parts.join(', ')}`)
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Помилка синхронізації з ЄДЕБО')),
  })
}

export function useBatchReadiness(batchId: string) {
  return useQuery({
    queryKey: diplomaKeys.readiness(batchId),
    queryFn: () => apiGet<BatchReadiness>(ENDPOINTS.DIPLOMAS.BATCH_READINESS(batchId)),
    enabled: !!batchId,
    // Готовність залежить і від даних поза модулем (ОПП, плани, оцінки).
    staleTime: 0,
  })
}

export function useComponentNames(batchId: string) {
  return useQuery({
    queryKey: diplomaKeys.componentNames(batchId),
    queryFn: () => apiGet<ComponentName[]>(ENDPOINTS.DIPLOMAS.BATCH_COMPONENT_NAMES(batchId)),
    staleTime: 0,
  })
}

export function useSetComponentNames() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      batchId,
      names,
    }: {
      batchId: string
      names: { nameUk: string; nameEn: string }[]
    }) =>
      apiPatch<{ updated: number }>(ENDPOINTS.DIPLOMAS.BATCH_COMPONENT_NAMES(batchId), { names }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: diplomaKeys.all })
      toast.success('Англійські назви збережено')
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Помилка збереження назв')),
  })
}

export function useAutofillBatch() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (batchId: string) => {
      const result = await apiPost<AutofillResult>(ENDPOINTS.DIPLOMAS.BATCH_AUTOFILL(batchId))
      // Документи про вступ — окремо: це запити до ЄДЕБО на кожного здобувача,
      // і їхня помилка не має приховати вже заповнені компоненти й оцінки.
      const documents = await apiPost<{ updated: number; skipped: number; failed: number }>(
        `${ENDPOINTS.DIPLOMAS.BATCH_SYNC_ENTRY_DOCS(batchId)}?onlyMissing=true`,
      ).catch(() => null)
      return { result, documents }
    },
    onSuccess: ({ result, documents }) => {
      toast.success(
        `Заповнено дипломів: ${result.updated}, оцінок: ${result.gradesFilled}` +
          (result.skippedReady > 0 ? `. Готові не змінено: ${result.skippedReady}` : '') +
          (result.notInSystem > 0 ? `. Немає серед здобувачів: ${result.notInSystem}` : ''),
      )
      if (
        !result.programsSynced ||
        result.cardsFailed > 0 ||
        documents === null ||
        documents.failed > 0
      ) {
        toast.warning(
          'ЄДЕБО віддав не все: акредитація, картки або документи про вступ могли не оновитися. Натисніть «Заповнити автоматично» пізніше.',
        )
      }
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Помилка автозаповнення')),
    onSettled: () => void qc.invalidateQueries({ queryKey: diplomaKeys.all }),
  })
}

export function useDeleteBatch() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (batchId: string) => apiDelete(ENDPOINTS.DIPLOMAS.BATCH_DELETE(batchId)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: diplomaKeys.batches() })
      void qc.invalidateQueries({ queryKey: diplomaKeys.all })
      toast.success('Партію видалено')
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Помилка видалення партії')),
  })
}

export function useEdboAccreditation(search: string) {
  return useQuery({
    queryKey: ['edbo-accreditation', search],
    queryFn: () =>
      apiGet<EdboAccreditationRecord[]>(
        `${ENDPOINTS.DIPLOMAS.EDBO_ACCREDITATION}?search=${encodeURIComponent(search)}`,
      ),
    enabled: search.length >= 2,
    staleTime: 120_000,
  })
}

export function useImportPreview() {
  return useMutation({
    mutationFn: (file: File) => {
      const fd = new FormData()
      fd.append('file', file)
      return apiPost<ImportPreview>(ENDPOINTS.DIPLOMAS.IMPORT_PREVIEW, fd, {
        headers: { 'Content-Type': undefined },
      })
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Помилка читання XML')),
  })
}

export function useImportCommit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ file, name, academicYear }: { file: File; name: string; academicYear?: string }) => {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('name', name)
      if (academicYear) fd.append('academicYear', academicYear)
      return apiPost<{ batchId: string; count: number }>(
        ENDPOINTS.DIPLOMAS.IMPORT_COMMIT,
        fd,
        { headers: { 'Content-Type': undefined } },
      )
    },
    onSuccess: (r) => {
      toast.success(`Імпортовано ${r.count} дипломів`)
      void qc.invalidateQueries({ queryKey: diplomaKeys.batches() })
      void qc.invalidateQueries({ queryKey: diplomaKeys.all })
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Помилка імпорту')),
  })
}

// ─── Diplomas ────────────────────────────────────────────────────────────────

export function useDiplomas(batchId?: string) {
  return useQuery({
    queryKey: diplomaKeys.list(batchId),
    queryFn: () =>
      apiGet<DiplomaSummary[]>(
        ENDPOINTS.DIPLOMAS.LIST + (batchId ? `?batchId=${encodeURIComponent(batchId)}` : ''),
      ),
    staleTime: 15_000,
    enabled: batchId !== undefined,
  })
}

export function useDiploma(id: string | null) {
  return useQuery({
    queryKey: diplomaKeys.detail(id ?? ''),
    queryFn: () => apiGet<DiplomaDetail>(ENDPOINTS.DIPLOMAS.BY_ID(id!)),
    enabled: !!id,
  })
}

export function useUpdateDiploma() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateDiplomaPayload }) =>
      apiPatch<DiplomaDetail>(ENDPOINTS.DIPLOMAS.BY_ID(id), data),
    onSuccess: (d) => {
      qc.setQueryData(diplomaKeys.detail(d.id), d)
      void qc.invalidateQueries({ queryKey: [...diplomaKeys.all, 'list'] })
      void qc.invalidateQueries({ queryKey: [...diplomaKeys.all, 'readiness'] })
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Помилка оновлення диплома')),
  })
}

// ─── Випускник, якого немає в системі ─────────────────────────────────────────

export function useDiplomaFormOptions(batchId?: string) {
  return useQuery({
    queryKey: diplomaKeys.formOptions(batchId),
    queryFn: () =>
      apiGet<DiplomaFormOptions>(
        ENDPOINTS.DIPLOMAS.FORM_OPTIONS +
          (batchId ? `?batchId=${encodeURIComponent(batchId)}` : ''),
      ),
  })
}

export function useCreateDiploma() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateDiplomaPayload) =>
      apiPost<{ id: string; batchId: string }>(ENDPOINTS.DIPLOMAS.LIST, data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: diplomaKeys.all })
      toast.success('Випускника додано. Тепер введіть відомість')
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Помилка додавання диплома')),
  })
}

export function useDeleteDiploma() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiDelete(ENDPOINTS.DIPLOMAS.BY_ID(id)),
    onSuccess: (_, id) => {
      qc.removeQueries({ queryKey: diplomaKeys.detail(id) })
      void qc.invalidateQueries({ queryKey: diplomaKeys.all })
      toast.success('Диплом видалено')
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Помилка видалення диплома')),
  })
}

export function useSheetSources(diplomaId: string) {
  return useQuery({
    queryKey: diplomaKeys.sheetSources(diplomaId),
    queryFn: () => apiGet<SheetSource[]>(ENDPOINTS.DIPLOMAS.SHEET_SOURCES(diplomaId)),
  })
}

export function useLoadSheetSource() {
  return useMutation({
    mutationFn: async ({ kind, id }: Pick<SheetSource, 'kind' | 'id'>) => {
      const rows = await apiGet<Omit<SheetRowInput, 'grade'>[]>(
        ENDPOINTS.DIPLOMAS.SHEET_SOURCE_ROWS(kind, id),
      )
      return rows.map((row): SheetRowInput => ({ ...row, grade: null }))
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Не вдалося взяти перелік компонентів')),
  })
}

export function useSaveSheet() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, components }: { id: string; components: SheetRowInput[] }) =>
      apiPut<DiplomaDetail>(ENDPOINTS.DIPLOMAS.SHEET(id), { components }),
    onSuccess: (d) => {
      void qc.invalidateQueries({ queryKey: diplomaKeys.all })
      qc.setQueryData(diplomaKeys.detail(d.id), d)
      toast.success('Відомість збережено')
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Помилка збереження відомості')),
  })
}

export function useAssignTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      templateId,
      applyToGroup,
    }: {
      id: string
      templateId: string | null
      applyToGroup: boolean
    }) =>
      apiPost<{ count: number }>(ENDPOINTS.DIPLOMAS.ASSIGN_TEMPLATE(id), {
        templateId,
        applyToGroup,
      }),
    onSuccess: (r, vars) => {
      void qc.invalidateQueries({ queryKey: diplomaKeys.detail(vars.id) })
      void qc.invalidateQueries({ queryKey: [...diplomaKeys.all, 'list'] })
      toast.success(
        r.count > 1 ? `Шаблон застосовано до групи (${r.count})` : 'Шаблон призначено',
      )
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Помилка призначення шаблону')),
  })
}

export function useSetGrades() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: SetGradesPayload }) =>
      apiPatch<DiplomaDetail>(ENDPOINTS.DIPLOMAS.GRADES(id), data),
    onSuccess: (d) => {
      qc.setQueryData(diplomaKeys.detail(d.id), d)
      void qc.invalidateQueries({ queryKey: [...diplomaKeys.all, 'list'] })
      toast.success('Оцінки збережено')
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Помилка збереження оцінок')),
  })
}

export async function downloadDiplomaDoc(
  id: string,
  doc: 'diploma' | 'addendum',
  filename: string,
): Promise<void> {
  const blob = await apiGet<Blob>(
    `${ENDPOINTS.DIPLOMAS.GENERATE(id)}?doc=${doc}`,
    { responseType: 'blob' },
  )
  downloadBlob(blob, filename)
}

export async function downloadBulk(
  batchId: string,
  doc: 'diploma' | 'addendum',
): Promise<void> {
  const blob = await apiPost<Blob>(
    `${ENDPOINTS.DIPLOMAS.GENERATE_BULK}?batchId=${encodeURIComponent(batchId)}&doc=${doc}`,
    undefined,
    { responseType: 'blob' },
  )
  downloadBlob(blob, doc === 'diploma' ? 'Дипломи.zip' : 'Додатки.zip')
}

export async function downloadOfficialTemplate(doc: 'diploma' | 'addendum'): Promise<void> {
  const blob = await apiGet<Blob>(ENDPOINTS.DIPLOMA_TEMPLATES.OFFICIAL(doc), {
    responseType: 'blob',
  })
  downloadBlob(blob, doc === 'diploma' ? 'Шаблон_диплом.docx' : 'Шаблон_додаток.docx')
}

// ─── Templates ────────────────────────────────────────────────────────────────

export function useTemplates() {
  return useQuery({
    queryKey: diplomaKeys.templates(),
    queryFn: () => apiGet<TemplateSummary[]>(ENDPOINTS.DIPLOMA_TEMPLATES.LIST),
    staleTime: 30_000,
  })
}

export function useTemplate(id: string | null) {
  return useQuery({
    queryKey: diplomaKeys.template(id ?? ''),
    queryFn: () => apiGet<TemplateDetail>(ENDPOINTS.DIPLOMA_TEMPLATES.BY_ID(id!)),
    enabled: !!id,
  })
}

export function useCreateTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateTemplatePayload) =>
      apiPost<TemplateDetail>(ENDPOINTS.DIPLOMA_TEMPLATES.LIST, data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: diplomaKeys.templates() })
      toast.success('Шаблон створено')
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Помилка створення шаблону')),
  })
}

export function useUpdateTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateTemplatePayload }) =>
      apiPatch<TemplateDetail>(ENDPOINTS.DIPLOMA_TEMPLATES.BY_ID(id), data),
    onSuccess: (t) => {
      qc.setQueryData(diplomaKeys.template(t.id), t)
      void qc.invalidateQueries({ queryKey: diplomaKeys.templates() })
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Помилка оновлення шаблону')),
  })
}

export function useDeleteTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiDelete(ENDPOINTS.DIPLOMA_TEMPLATES.BY_ID(id)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: diplomaKeys.templates() })
      toast.success('Шаблон видалено')
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Помилка видалення шаблону')),
  })
}

export function useSetTemplateComponents() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, components }: { id: string; components: TemplateComponent[] }) =>
      apiPut<TemplateDetail>(ENDPOINTS.DIPLOMA_TEMPLATES.COMPONENTS(id), { components }),
    onSuccess: (t) => {
      qc.setQueryData(diplomaKeys.template(t.id), t)
      void qc.invalidateQueries({ queryKey: diplomaKeys.templates() })
      toast.success('Структуру ОК збережено')
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Помилка збереження структури')),
  })
}

export function useUploadTemplateFile() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, kind, file }: { id: string; kind: 'diploma' | 'addendum'; file: File }) => {
      const fd = new FormData()
      fd.append('file', file)
      return apiPost<TemplateDetail>(ENDPOINTS.DIPLOMA_TEMPLATES.FILE(id, kind), fd, {
        headers: { 'Content-Type': undefined },
      })
    },
    onSuccess: (t) => {
      qc.setQueryData(diplomaKeys.template(t.id), t)
      void qc.invalidateQueries({ queryKey: diplomaKeys.templates() })
      toast.success('Файл шаблону завантажено')
    },
    onError: (e) => toast.error(apiErrorMessage(e, 'Помилка завантаження файлу')),
  })
}
