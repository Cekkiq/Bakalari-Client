const dateFmt = new Intl.DateTimeFormat('cs-CZ', {
  day: 'numeric',
  month: 'numeric',
  year: 'numeric'
})

const shortDateFmt = new Intl.DateTimeFormat('cs-CZ', {
  day: 'numeric',
  month: 'numeric'
})

const weekdayFmt = new Intl.DateTimeFormat('cs-CZ', { weekday: 'long' })
const weekdayShortFmt = new Intl.DateTimeFormat('cs-CZ', { weekday: 'short' })
const monthFmt = new Intl.DateTimeFormat('cs-CZ', { month: 'long', year: 'numeric' })
const monthShortFmt = new Intl.DateTimeFormat('cs-CZ', { month: 'short' })
const timeFmt = new Intl.DateTimeFormat('cs-CZ', { hour: '2-digit', minute: '2-digit' })
const currencyFmt = new Intl.NumberFormat('cs-CZ', {
  style: 'currency',
  currency: 'CZK',
  maximumFractionDigits: 2
})

export function parseApiDate(value: string | undefined | null): Date | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDate(value: string | Date | null | undefined): string {
  const date = value instanceof Date ? value : parseApiDate(value ?? null)
  return date ? dateFmt.format(date) : ''
}

export function formatShortDate(value: string | Date | null | undefined): string {
  const date = value instanceof Date ? value : parseApiDate(value ?? null)
  return date ? shortDateFmt.format(date) : ''
}

export function formatWeekday(value: string | Date): string {
  const date = value instanceof Date ? value : parseApiDate(value)
  return date ? weekdayFmt.format(date) : ''
}

export function formatWeekdayShort(value: string | Date): string {
  const date = value instanceof Date ? value : parseApiDate(value)
  return date ? weekdayShortFmt.format(date).replace('.', '') : ''
}

export function formatMonth(value: string | Date): string {
  const date = value instanceof Date ? value : parseApiDate(value)
  return date ? monthFmt.format(date) : ''
}

export function formatMonthShort(value: string | Date): string {
  const date = value instanceof Date ? value : parseApiDate(value)
  return date ? monthShortFmt.format(date) : ''
}

export function formatTime(value: string | Date): string {
  if (typeof value === 'string' && /^\d{1,2}:\d{2}$/.test(value)) {
    return value
  }
  const date = value instanceof Date ? value : parseApiDate(value)
  return date ? timeFmt.format(date) : ''
}

export function formatMoney(value: number): string {
  return currencyFmt.format(value)
}

export function isoDate(date: Date): string {
  const copy = new Date(date)
  const offset = copy.getTimezoneOffset()
  copy.setMinutes(copy.getMinutes() - offset)
  return copy.toISOString().slice(0, 10)
}

export function startOfWeek(date: Date, weekStartsOn: 0 | 1 = 1): Date {
  const copy = new Date(date)
  const day = copy.getDay()
  const diff =
    weekStartsOn === 1 ? copy.getDate() - day + (day === 0 ? -6 : 1) : copy.getDate() - day
  copy.setDate(diff)
  copy.setHours(0, 0, 0, 0)
  return copy
}

export function personName(fullName: string | null | undefined): string {
  if (!fullName) return ''
  return fullName.split(',')[0].trim() || fullName.trim()
}

export function classLabel(
  user:
    | {
        FullName?: string
        Class?: { Abbrev?: string; Name?: string } | null
      }
    | null
    | undefined
): string {
  const fromClass = user?.Class?.Name?.trim() || user?.Class?.Abbrev?.trim()
  if (fromClass) return fromClass
  return user?.FullName?.split(',')[1]?.trim() || ''
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date)
  copy.setDate(copy.getDate() + days)
  return copy
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function initials(name: string): string {
  return name
    .split(/[\s,]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function hostFromUrl(url: string): string {
  try {
    return new URL(url).hostname
  } catch {
    return url
  }
}

export function errorMessage(error: unknown, fallback = 'Něco se pokazilo'): string {
  if (error instanceof Error && error.message) return error.message
  return fallback
}

export function parseClock(value: string): number {
  const [hours, minutes] = value.split(':').map(Number)
  return (hours || 0) * 60 + (minutes || 0)
}

export function nowMinutes(): number {
  const now = new Date()
  return now.getHours() * 60 + now.getMinutes()
}
