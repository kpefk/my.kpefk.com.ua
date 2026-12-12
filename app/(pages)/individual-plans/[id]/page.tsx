import type { Metadata } from 'next'

import { IndividualPlanPrintClient } from '@/features/individual-plans/components/IndividualPlanPrintClient'

export const metadata: Metadata = {
  title: 'Індивідуальний навчальний план',
}

export default async function IndividualPlanPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <IndividualPlanPrintClient id={id} />
}
