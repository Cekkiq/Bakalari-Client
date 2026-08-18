import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { addDays, isoDate } from '../lib/format'
import type {
  AbsenceData,
  Commissioner,
  EventsData,
  FinalMarksData,
  HomeworksData,
  MarksData,
  MessagesData,
  PaymentsInfo,
  PaymentsList,
  PaymentsSummary,
  SubjectInfo,
  TimetableData,
  UnreadCounts,
  WebModulesData
} from '../types'
import { useAuth } from './AuthContext'
import { useSettings } from './SettingsContext'

interface CacheEntry<T> {
  value: T
  at: number
}

class MemoryCache {
  private store = new Map<string, CacheEntry<unknown>>()

  get<T>(key: string, ttl: number): T | undefined {
    const entry = this.store.get(key)
    if (!entry) return undefined
    if (Number.isFinite(ttl) && Date.now() - entry.at > ttl) return undefined
    return entry.value as T
  }

  set<T>(key: string, value: T): T {
    this.store.set(key, { value, at: Date.now() })
    return value
  }

  delete(key: string): void {
    this.store.delete(key)
  }

  clear(): void {
    this.store.clear()
  }

  stats(): { entries: number; bytes: number } {
    let bytes = 0
    for (const [key, entry] of this.store) {
      bytes += key.length * 2
      try {
        bytes += JSON.stringify(entry.value).length * 2
      } catch {
        bytes += 64
      }
    }
    return { entries: this.store.size, bytes }
  }
}

interface DataContextValue {
  unreadTotal: number
  lastSyncedAt: number | null
  cacheStats: { entries: number; bytes: number }
  refreshUnread: (force?: boolean) => Promise<UnreadCounts | null>
  getTimetable: (date?: string, force?: boolean) => Promise<TimetableData>
  getMarks: (force?: boolean) => Promise<MarksData>
  getFinalMarks: (force?: boolean) => Promise<FinalMarksData>
  predictMarks: (marks: unknown) => Promise<unknown>
  getHomeworks: (force?: boolean) => Promise<HomeworksData>
  setHomeworkDone: (id: string, done: boolean) => Promise<void>
  getAbsence: (force?: boolean) => Promise<AbsenceData>
  getEvents: (force?: boolean) => Promise<EventsData>
  getPaymentsSummary: (force?: boolean) => Promise<PaymentsSummary>
  getPaymentsList: (force?: boolean) => Promise<PaymentsList>
  getPaymentsInfo: (force?: boolean) => Promise<PaymentsInfo>
  getKomens: (folder: 'received' | 'sent' | 'noticeboard', force?: boolean) => Promise<MessagesData>
  getUnread: (force?: boolean) => Promise<UnreadCounts>
  markRead: (id: string) => Promise<void>
  getGdpr: (force?: boolean) => Promise<{ Commissioners: Commissioner[] }>
  getWebModules: (force?: boolean) => Promise<WebModulesData>
  getSubjects: (force?: boolean) => Promise<{ Subjects: SubjectInfo[] }>
  getStudentAtSchool: (force?: boolean) => Promise<boolean | null>
  downloadAttachment: (id: string, name?: string) => Promise<{ saved: boolean; path?: string }>
  invalidate: (...keys: string[]) => void
  clearCache: () => void
}

const DataContext = createContext<DataContextValue | undefined>(undefined)

export function useData(): DataContextValue {
  const context = useContext(DataContext)
  if (!context) throw new Error('useData must be used within DataProvider')
  return context
}

async function cached<T>(
  cache: MemoryCache,
  key: string,
  loader: () => Promise<T>,
  force = false,
  ttl = 90_000,
  onFresh?: () => void
): Promise<T> {
  if (!force) {
    const hit = cache.get<T>(key, ttl)
    if (hit !== undefined) return hit
  }
  const value = await loader()
  onFresh?.()
  return cache.set(key, value)
}

export function DataProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const { session } = useAuth()
  const { settings } = useSettings()
  const cacheRef = useRef(new MemoryCache())
  const sessionKey = `${session?.username ?? ''}:${session?.schoolUrl ?? ''}`
  const ttl = settings.refreshIntervalMs > 0 ? settings.refreshIntervalMs : Number.POSITIVE_INFINITY
  const [unread, setUnread] = useState({ key: '', total: 0 })
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null)
  const [cacheStats, setCacheStats] = useState({ entries: 0, bytes: 0 })
  const unreadTotal = unread.key === sessionKey ? unread.total : 0

  const refreshCacheStats = useCallback(() => {
    setCacheStats(cacheRef.current.stats())
  }, [])

  const markFresh = useCallback(() => {
    setLastSyncedAt(Date.now())
    refreshCacheStats()
  }, [refreshCacheStats])

  const invalidate = useCallback(
    (...keys: string[]) => {
      if (keys.length === 0) cacheRef.current.clear()
      keys.forEach((key) => cacheRef.current.delete(key))
      refreshCacheStats()
    },
    [refreshCacheStats]
  )

  const clearCache = useCallback(() => {
    cacheRef.current.clear()
    setLastSyncedAt(null)
    refreshCacheStats()
  }, [refreshCacheStats])

  const getUnread = useCallback(
    async (force = false) => {
      const counts = await cached(
        cacheRef.current,
        `${sessionKey}:unread`,
        () => window.api.getKomensUnread(),
        force,
        ttl,
        markFresh
      )
      setUnread({ key: sessionKey, total: counts.total ?? 0 })
      return counts
    },
    [markFresh, sessionKey, ttl]
  )

  const refreshUnread = useCallback(
    async (force = false) => {
      try {
        return await getUnread(force)
      } catch {
        return null
      }
    },
    [getUnread]
  )

  useEffect(() => {
    if (!session || settings.refreshIntervalMs <= 0) return
    const timer = window.setInterval(() => {
      void refreshUnread(true)
    }, settings.refreshIntervalMs)
    return () => window.clearInterval(timer)
  }, [refreshUnread, session, settings.refreshIntervalMs])

  const value = useMemo<DataContextValue>(
    () => ({
      unreadTotal,
      lastSyncedAt,
      cacheStats,
      refreshUnread,
      getTimetable: (date, force) =>
        cached(
          cacheRef.current,
          `${sessionKey}:timetable:${date || 'now'}`,
          () => window.api.getTimetable(date),
          force,
          ttl,
          markFresh
        ),
      getMarks: (force) =>
        cached(
          cacheRef.current,
          `${sessionKey}:marks`,
          () => window.api.getMarks(),
          force,
          ttl,
          markFresh
        ),
      getFinalMarks: (force) =>
        cached(
          cacheRef.current,
          `${sessionKey}:marks-final`,
          () => window.api.getFinalMarks(),
          force,
          ttl,
          markFresh
        ),
      predictMarks: (marks) => window.api.predictMarks(marks),
      getHomeworks: (force) => {
        const from = isoDate(addDays(new Date(), -30))
        const to = isoDate(addDays(new Date(), 60))
        return cached(
          cacheRef.current,
          `${sessionKey}:homeworks:${from}:${to}`,
          () => window.api.getHomeworks(from, to),
          force,
          ttl,
          markFresh
        )
      },
      setHomeworkDone: async (id, done) => {
        await window.api.setHomeworkDone(id, done)
        cacheRef.current.clear()
        refreshCacheStats()
      },
      getAbsence: (force) =>
        cached(
          cacheRef.current,
          `${sessionKey}:absence`,
          () => window.api.getAbsence(),
          force,
          ttl,
          markFresh
        ),
      getEvents: (force) => {
        const from = isoDate(addDays(new Date(), -180))
        return cached(
          cacheRef.current,
          `${sessionKey}:events:${from}`,
          () => window.api.getEvents(from),
          force,
          ttl,
          markFresh
        )
      },
      getPaymentsSummary: (force) =>
        cached(
          cacheRef.current,
          `${sessionKey}:pay-sum`,
          () => window.api.getPaymentsSummary(),
          force,
          ttl,
          markFresh
        ),
      getPaymentsList: (force) =>
        cached(
          cacheRef.current,
          `${sessionKey}:pay-list`,
          () => window.api.getPaymentsList(),
          force,
          ttl,
          markFresh
        ),
      getPaymentsInfo: (force) =>
        cached(
          cacheRef.current,
          `${sessionKey}:pay-info`,
          () => window.api.getPaymentsInfo(),
          force,
          ttl,
          markFresh
        ),
      getKomens: (folder, force) => {
        const loaders = {
          received: () => window.api.getKomensReceived(),
          sent: () => window.api.getKomensSent(),
          noticeboard: () => window.api.getKomensNoticeboard()
        }
        return cached(
          cacheRef.current,
          `${sessionKey}:komens:${folder}`,
          loaders[folder],
          force,
          ttl,
          markFresh
        )
      },
      getUnread,
      markRead: async (id) => {
        await window.api.markKomensRead(id)
        cacheRef.current.delete(`${sessionKey}:unread`)
        cacheRef.current.delete(`${sessionKey}:komens:received`)
        cacheRef.current.delete(`${sessionKey}:komens:noticeboard`)
        await refreshUnread(true)
      },
      getGdpr: (force) =>
        cached(
          cacheRef.current,
          `${sessionKey}:gdpr`,
          () => window.api.getGdpr(),
          force,
          ttl,
          markFresh
        ),
      getWebModules: (force) =>
        cached(
          cacheRef.current,
          `${sessionKey}:web`,
          () => window.api.getWebModules(),
          force,
          ttl,
          markFresh
        ),
      getSubjects: (force) =>
        cached(
          cacheRef.current,
          `${sessionKey}:subjects`,
          () => window.api.getSubjects(),
          force,
          ttl,
          markFresh
        ),
      getStudentAtSchool: async (force = false) => {
        try {
          return await cached(
            cacheRef.current,
            `${sessionKey}:at-school`,
            () => window.api.getStudentAtSchool(),
            force,
            ttl,
            markFresh
          )
        } catch {
          return null
        }
      },
      downloadAttachment: (id, name) => window.api.downloadAttachment(id, name),
      invalidate,
      clearCache
    }),
    [
      cacheStats,
      clearCache,
      getUnread,
      invalidate,
      lastSyncedAt,
      markFresh,
      refreshCacheStats,
      refreshUnread,
      sessionKey,
      ttl,
      unreadTotal
    ]
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}
