import type { ViewId } from '../types'

export type WeekStart = 0 | 1

export interface AppSettings {
  landingView: ViewId
  refreshIntervalMs: number
  weekStartsOn: WeekStart
}

export const SETTINGS_KEY = 'bakalari.settings.v1'

export const LANDING_OPTIONS: Array<{ value: ViewId; label: string }> = [
  { value: 'today', label: 'Dnes' },
  { value: 'timetable', label: 'Rozvrh' },
  { value: 'marks', label: 'Známky' },
  { value: 'homeworks', label: 'Úkoly' },
  { value: 'messages', label: 'Zprávy' },
  { value: 'absence', label: 'Absence' }
]

export const REFRESH_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '30000', label: '30 sekund' },
  { value: '90000', label: '90 sekund' },
  { value: '300000', label: '5 minut' },
  { value: '0', label: 'Jen ručně' }
]

export const WEEK_START_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '1', label: 'Pondělí' },
  { value: '0', label: 'Neděle' }
]

export const DEFAULT_SETTINGS: AppSettings = {
  landingView: 'today',
  refreshIntervalMs: 90_000,
  weekStartsOn: 1
}

const VIEW_IDS = new Set(LANDING_OPTIONS.map((item) => item.value))

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    const parsed = JSON.parse(raw) as Partial<AppSettings>
    const landingView = VIEW_IDS.has(parsed.landingView as ViewId)
      ? (parsed.landingView as ViewId)
      : DEFAULT_SETTINGS.landingView
    const refreshIntervalMs =
      parsed.refreshIntervalMs === 0 ||
      parsed.refreshIntervalMs === 30_000 ||
      parsed.refreshIntervalMs === 90_000 ||
      parsed.refreshIntervalMs === 300_000
        ? parsed.refreshIntervalMs
        : DEFAULT_SETTINGS.refreshIntervalMs
    const weekStartsOn = parsed.weekStartsOn === 0 ? 0 : 1
    return { landingView, refreshIntervalMs, weekStartsOn }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

export function formatSyncedAt(value: number | null): string {
  if (!value) return 'Zatím ne'
  const seconds = Math.max(0, Math.round((Date.now() - value) / 1000))
  if (seconds < 10) return 'Právě teď'
  if (seconds < 60) return `Před ${seconds} s`
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `Před ${minutes} min`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `Před ${hours} h`
  return new Intl.DateTimeFormat('cs-CZ', {
    day: 'numeric',
    month: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value))
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} kB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
