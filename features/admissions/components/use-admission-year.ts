'use client'

import { useState } from 'react'

import { useAdmissionYears } from '../api'
import type { AdmissionYearDto } from '../types'

/** Спільний стан вибору року кампанії: список років + вибраний (типово — найновіший). */
export function useAdmissionYear(): {
  years: AdmissionYearDto[]
  yearsLoading: boolean
  year: number | null
  setYear: (y: number) => void
  selectedCampaign: AdmissionYearDto | undefined
} {
  const { data: years = [], isLoading: yearsLoading } = useAdmissionYears()
  const [pickedYear, setYear] = useState<number | null>(null)
  // Поки користувач нічого не обрав — типово найновіший рік (виводиться під час рендеру).
  const year = pickedYear ?? years[0]?.admissionYear ?? null

  const selectedCampaign = years.find((y) => y.admissionYear === year)
  return { years, yearsLoading, year, setYear, selectedCampaign }
}
