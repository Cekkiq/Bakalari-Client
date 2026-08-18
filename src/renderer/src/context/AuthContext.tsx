import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { errorMessage } from '../lib/format'
import type { PublicSession, SavedAccount, UserInfo } from '../types'
import { useDebug } from './DebugContext'
import { useToast } from './ToastContext'

interface AuthContextValue {
  session: PublicSession | null
  user: UserInfo | null
  savedAccounts: SavedAccount[]
  booting: boolean
  login: (schoolUrl: string, username: string, password: string) => Promise<void>
  loginSaved: (username: string, schoolUrl?: string) => Promise<void>
  logout: () => Promise<void>
  removeAccount: (username: string, schoolUrl?: string) => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}

export function AuthProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const { showToast } = useToast()
  const { addLog } = useDebug()
  const [session, setSession] = useState<PublicSession | null>(null)
  const [user, setUser] = useState<UserInfo | null>(null)
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>([])
  const [booting, setBooting] = useState(true)

  const loadAccounts = useCallback(async () => {
    const accounts = await window.api.getSavedAccounts()
    setSavedAccounts(accounts)
  }, [])

  const refreshUser = useCallback(async () => {
    const info = await window.api.getUser()
    setUser(info)
  }, [])

  useEffect(() => {
    let cancelled = false

    const boot = async (): Promise<void> => {
      try {
        await loadAccounts()
        const restored = await window.api.restore()
        if (cancelled) return
        if (restored) {
          setSession(restored)
          addLog(`Obnovena relace: ${restored.username}`)
          try {
            await refreshUser()
          } catch (error) {
            showToast(errorMessage(error, 'Profil se nepodařilo načíst'), 'warning')
          }
        }
      } catch (error) {
        if (!cancelled) {
          showToast(errorMessage(error, 'Automatické přihlášení selhalo'), 'info')
        }
      } finally {
        if (!cancelled) setBooting(false)
      }
    }

    void boot()
    return () => {
      cancelled = true
    }
  }, [addLog, loadAccounts, refreshUser, showToast])

  const login = useCallback(
    async (schoolUrl: string, username: string, password: string) => {
      const next = await window.api.login({ schoolUrl, username, password })
      setSession(next)
      addLog(`Přihlášení: ${next.username}`)
      await loadAccounts()
      await refreshUser()
      showToast(`Přihlášen jako ${next.username}`, 'success')
    },
    [addLog, loadAccounts, refreshUser, showToast]
  )

  const loginSaved = useCallback(
    async (username: string, schoolUrl?: string) => {
      const next = await window.api.loginSaved(username, schoolUrl)
      setSession(next)
      addLog(`Přihlášení uloženého účtu: ${next.username}`)
      await loadAccounts()
      await refreshUser()
      showToast(`Přihlášen jako ${next.username}`, 'success')
    },
    [addLog, loadAccounts, refreshUser, showToast]
  )

  const logout = useCallback(async () => {
    await window.api.logout()
    setSession(null)
    setUser(null)
    addLog('Odhlášení')
    showToast('Odhlášeno', 'info')
  }, [addLog, showToast])

  const removeAccount = useCallback(
    async (username: string, schoolUrl?: string) => {
      const accounts = await window.api.removeAccount(username, schoolUrl)
      setSavedAccounts(accounts)
      if (session?.username === username && (!schoolUrl || session.schoolUrl === schoolUrl)) {
        await logout()
      }
    },
    [logout, session]
  )

  const value = useMemo(
    () => ({
      session,
      user,
      savedAccounts,
      booting,
      login,
      loginSaved,
      logout,
      removeAccount,
      refreshUser
    }),
    [session, user, savedAccounts, booting, login, loginSaved, logout, removeAccount, refreshUser]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
