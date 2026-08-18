import { createContext, useCallback, useContext, useState } from 'react'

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
  if (!context) throw new Error('useDebug must be used within a DebugProvider')
  return context
}

export function DebugProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [logs, setLogs] = useState<string[]>([])
  const [isVisible, setIsVisible] = useState(false)

  const addLog = useCallback((message: string) => {
    const timestamp = new Date().toLocaleTimeString('cs-CZ')
    setLogs((prev) => [`[${timestamp}] ${message}`, ...prev].slice(0, 200))
  }, [])

  return (
    <DebugContext.Provider
      value={{
        addLog,
        logs,
        isVisible,
        toggleDebug: () => setIsVisible((value) => !value),
        clearLogs: () => setLogs([])
      }}
    >
      {children}
    </DebugContext.Provider>
  )
}
