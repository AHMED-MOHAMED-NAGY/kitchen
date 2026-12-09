import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number, currency: string = 'TRY', lang: string = 'tr'): string {
  if (currency === 'TRY') {
    return `${amount.toFixed(2)} ₺`
  }
  return new Intl.NumberFormat(lang, {
    style: 'currency',
    currency: currency,
  }).format(amount)
}
