import { useEffect, useState } from 'react'
import { useDebug } from '../context/DebugContext'
import { useToast } from '../context/ToastContext'
import LoadingScreen from './LoadingScreen'
import './Absence.css'

interface DailyAbsence {
  Date: string
  Unsolved: number
  Ok: number
  Missed: number
  Late: number
  Soon: number
  School: number
  DistanceTeaching: number
}

interface SubjectAbsence {
  SubjectName: string
  LessonsCount: number
  Base: number
  Late: number
  Soon: number
  School: number
  DistanceTeaching: number
}

interface AbsenceData {
  PercentageThreshold: number
  Absences: DailyAbsence[]
  AbsencesPerSubject: SubjectAbsence[]
}

interface AbsenceProps {
  schoolUrl: string
  token: string
}

export default function Absence({ schoolUrl, token }: AbsenceProps): React.JSX.Element {
  const { addLog } = useDebug()
  const { showToast } = useToast()
  
  const [data, setData] = useState<AbsenceData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchAbsence = async (): Promise<void> => {
      setLoading(true)
      addLog('Fetching absence...')
      try {
        const result = await window.api.getAbsence({ schoolUrl, token })
        console.log('Absence data:', result)
        setData(result)
        addLog('Absence loaded.')
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.error(err)
        addLog(`Absence fetch failed: ${msg}`)
        showToast('Failed to load absence data.', 'error')
      } finally {
        setLoading(false)
      }
    }

    fetchAbsence()
  }, [])

  if (loading) return <LoadingScreen message="Loading absence data..." />
  if (!data) return <div className="absence-error">No absence data available.</div>

  // Sort daily absences by date desc
  const sortedDaily = [...data.Absences].sort((a, b) => new Date(b.Date).getTime() - new Date(a.Date).getTime())

  return (
    <div className="absence-container">
      <h1 className="absence-title">Absence</h1>
      
      {data.AbsencesPerSubject.length > 0 && (
        <div className="absence-section">
            <h2 className="section-title">Subject Overview</h2>
            <div className="subject-grid">
                {data.AbsencesPerSubject.map((subj, idx) => {
                    const totalAbsent = subj.Base + subj.Late + subj.Soon
                    const percentage = subj.LessonsCount > 0 ? (totalAbsent / subj.LessonsCount) * 100 : 0
                    
                    return (
                        <div key={idx} className="subject-absence-card">
                            <div className="subject-abs-header">
                                <span className="subject-abs-name">{subj.SubjectName}</span>
                                <span className="subject-abs-percent">{percentage.toFixed(1)}%</span>
                            </div>
                            <div className="progress-bar-bg">
                                <div 
                                    className="progress-bar-fill" 
                                    style={{ 
                                        width: `${Math.min(percentage, 100)}%`,
                                        backgroundColor: percentage > (data.PercentageThreshold * 100) ? '#ff3b30' : '#34c759'
                                    }}
                                ></div>
                            </div>
                            <div className="subject-abs-stats">
                                <span>Absent: {totalAbsent}</span>
                                <span>Total: {subj.LessonsCount}</span>
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
      )}

      <div className="absence-section">
        <h2 className="section-title">Daily History</h2>
        <div className="daily-list">
            {sortedDaily.map((day, idx) => {
                const totalHours = day.Unsolved + day.Ok + day.Missed + day.Late + day.Soon + day.School
                if (totalHours === 0) return null // Skip days with 0 absence recorded if API returns all days

                return (
                    <div key={idx} className="daily-card">
                        <div className="daily-date">
                            <span className="daily-day">{new Date(day.Date).getDate()}</span>
                            <span className="daily-month">{new Date(day.Date).toLocaleDateString('en-US', { month: 'short' })}</span>
                        </div>
                        <div className="daily-details">
                            {day.Unsolved > 0 && <span className="badge unsolved">Unsolved: {day.Unsolved}</span>}
                            {day.Missed > 0 && <span className="badge missed">Missed: {day.Missed}</span>}
                            {day.Ok > 0 && <span className="badge ok">Excused: {day.Ok}</span>}
                            {day.Late > 0 && <span className="badge late">Late: {day.Late}</span>}
                            {day.School > 0 && <span className="badge school">School Activity: {day.School}</span>}
                        </div>
                    </div>
                )
            })}
        </div>
      </div>
    </div>
  )
}
