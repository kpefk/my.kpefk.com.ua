import type { Metadata } from 'next'

import { AcademicCertificatePrintClient } from '@/features/academic-certificates/components/AcademicCertificatePrintClient'

export const metadata: Metadata = {
  title: 'Академічна довідка',
}

export default async function AcademicCertificatePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <AcademicCertificatePrintClient id={id} />
}
