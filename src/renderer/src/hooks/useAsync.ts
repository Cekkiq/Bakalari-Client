import { useCallback, useEffect, useRef, useState } from 'react'

interface AsyncState<T> {
  data: T | null
  error: string | null
  loading: boolean
  reload: (force?: boolean) => Promise<void>
}

export function useAsync<T>(
  loader: (force?: boolean) => Promise<T>,
  key: unknown = 'default'
): AsyncState<T> {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeKey, setActiveKey] = useState(key)
  const loaderRef = useRef(loader)

  useEffect(() => {
    loaderRef.current = loader
  }, [loader])

  if (activeKey !== key) {
    setActiveKey(key)
    setLoading(true)
    setError(null)
  }

  useEffect(() => {
    let cancelled = false

    const run = async (): Promise<void> => {
      try {
        const result = await loaderRef.current(false)
        if (cancelled) return
        setData(result)
        setError(null)
        setLoading(false)
      } catch (err) {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'Něco se pokazilo')
        setLoading(false)
      }
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [key])

  const reload = useCallback(async (force = false) => {
    setLoading(true)
    setError(null)
    try {
      const result = await loaderRef.current(force)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Něco se pokazilo')
    } finally {
      setLoading(false)
    }
  }, [])

  return { data, error, loading, reload }
}
