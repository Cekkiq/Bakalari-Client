import { useEffect, useState } from 'react'
import { useDebug } from '../context/DebugContext'
import { useToast } from '../context/ToastContext'
import LoadingScreen from './LoadingScreen'
import './Homeworks.css'

interface SubjectLookup {
  Id: string
  Abbrev: string
  Name: string
}

interface Homework {
  ID: string
  DateStart: string
  DateEnd: string
  Content: string
  Subject: SubjectLookup
  Finished: boolean
  Done?: boolean // For older API
}

interface HomeworksData {
  Homeworks: Homework[]
}

interface HomeworksProps {
  schoolUrl: string
  token: string
}

export default function Homeworks({ schoolUrl, token }: HomeworksProps): React.JSX.Element {
  const { addLog } = useDebug()
  const { showToast } = useToast()
  
  const [data, setData] = useState<HomeworksData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchHomeworks = async (): Promise<void> => {
      setLoading(true)
      addLog('Fetching homeworks...')
      try {
        // Calculate date range: -30 days to +60 days to see broad context
        const now = new Date()
        const fromDate = new Date()
        fromDate.setDate(now.getDate() - 30)
        const toDate = new Date()
        toDate.setDate(now.getDate() + 60)

        const from = fromDate.toISOString().split('T')[0]
        const to = toDate.toISOString().split('T')[0]

        const result = await window.api.getHomeworks({ schoolUrl, token, from, to })
        console.log('Homeworks data:', result)
        setData(result)
        addLog(`Loaded ${result.Homeworks?.length || 0} homeworks`)
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.error(err)
        addLog(`Homeworks fetch failed: ${msg}`)
        showToast('Failed to load homeworks.', 'error')
      } finally {
        setLoading(false)
      }
    }

    fetchHomeworks()
  }, [])

  if (loading) return <LoadingScreen message="Loading homeworks..." />
  if (!data || !data.Homeworks || data.Homeworks.length === 0) return <div className="homeworks-empty">No homework found.</div>

  // Sort by DateEnd desc
  const sorted = [...data.Homeworks].sort((a, b) => new Date(b.DateEnd).getTime() - new Date(a.DateEnd).getTime())

  return (
    <div className="homeworks-container">
      <h1 className="homeworks-title">Homework</h1>
      
      <div className="homeworks-list">
        {sorted.map(hw => {
            const isDone = hw.Finished !== undefined ? hw.Finished : hw.Done
            const dateEnd = new Date(hw.DateEnd)
            const isOverdue = !isDone && dateEnd < new Date()

            return (
                <div key={hw.ID} className={`homework-card ${isDone ? 'done' : ''} ${isOverdue ? 'overdue' : ''}`}>
                    <div className="homework-header">
                        <span className="homework-subject">{hw.Subject.Name}</span>
                        <span className="homework-date">Due: {dateEnd.toLocaleDateString('cs-CZ')}</span>
                    </div>
                    <div className="homework-content" dangerouslySetInnerHTML={{ __html: hw.Content.replace(/\n/g, '<br/>') }} />
                    <div className="homework-footer">
                        <span className={`status-badge ${isDone ? 'status-done' : (isOverdue ? 'status-overdue' : 'status-pending')}`}>
                            {isDone ? 'Finished' : (isOverdue ? 'Overdue' : 'Pending')}
                        </span>
                    </div>
                </div>
            )
        })}
      </div>
    </div>
  )
}
