import { createContext, useContext, useState, ReactNode, useCallback } from 'react'

interface DebugContextType {
  addLog: (message: string) => void
  logs: string[]
  isVisible: boolean
  toggleDebug: () => void
  clearLogs: () => void
}

const DebugContext = createContext<DebugContextType | undefined>(undefined)

export function useDebug(): DebugContextType {
  const context = useContext(DebugContext)
  if (!context) {
    throw new Error('useDebug must be used within a DebugProvider')
  }
  return context
}

export function DebugProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const [logs, setLogs] = useState<string[]>([])
  const [isVisible, setIsVisible] = useState(false)

  const addLog = useCallback((message: string) => {
    const timestamp = new Date().toLocaleTimeString()
    setLogs((prev) => [`[${timestamp}] ${message}`, ...prev])
  }, [])

  const toggleDebug = useCallback(() => {
    setIsVisible((prev) => !prev)
  }, [])

  const clearLogs = useCallback(() => {
    setLogs([])
  }, [])

  return (
    <DebugContext.Provider value={{ addLog, logs, isVisible, toggleDebug, clearLogs }}>
      {children}
    </DebugContext.Provider>
  )
}
