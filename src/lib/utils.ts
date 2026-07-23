import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function shortAddress(address: string, chars = 4): string {
  const cleaned = address.replace(/\s+/g, '')
  if (cleaned.length <= chars * 2 + 3) return address
  if (address.includes(' ')) {
    const parts = address.trim().split(/\s+/)
    if (parts.length >= 4) {
      return `${parts.slice(0, 2).join(' ')} … ${parts.slice(-2).join(' ')}`
    }
  }
  return `${cleaned.slice(0, chars + 2)}…${cleaned.slice(-chars)}`
}

export function formatAmount(amount: number, currency: 'NIM' | 'USDC'): string {
  const decimals = currency === 'NIM' ? 2 : 2
  return `${amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  })} ${currency}`
}

/** 1 NIM = 100_000 Luna */
export function nimToLuna(nim: number): number {
  return Math.round(nim * 100_000)
}

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
}

export function copyToClipboard(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text)
  }
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.style.position = 'fixed'
  textarea.style.left = '-9999px'
  document.body.appendChild(textarea)
  textarea.select()
  document.execCommand('copy')
  document.body.removeChild(textarea)
  return Promise.resolve()
}

export function getProviderErrorMessage(value: unknown): string | null {
  if (typeof value !== 'object' || value === null || !('error' in value)) return null
  const maybeError = (value as { error?: { message?: unknown } }).error
  if (maybeError && typeof maybeError.message === 'string') return maybeError.message
  return 'Provider request failed.'
}

export function isEvmAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address.trim())
}

export function isNimiqAddress(address: string): boolean {
  const cleaned = address.replace(/\s+/g, '').toUpperCase()
  // Accept standard Nimiq user-friendly addresses (and demo placeholders)
  return /^NQ\d{2}[A-Z0-9]{28,36}$/.test(cleaned)
}
