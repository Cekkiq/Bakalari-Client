import { useEffect, useState } from 'react'
import { useDebug } from '../context/DebugContext'
import { useToast } from '../context/ToastContext'
import LessonModal from './LessonModal'
import LoadingScreen from './LoadingScreen'
import './Rozvrh.css'

interface RozvrhProps {
  username: string
  schoolUrl: string
  token: string
  onLogout: () => void
}

// Interfaces based on API response
interface Hour {
  Id: number
  Caption: string
  BeginTime: string
  EndTime: string
}

interface Atom {
  HourId: number
  GroupIds: string[]
  SubjectId: string
  TeacherId: string
  RoomId: string
  CycleIds: string[]
  Change: any 
  HomeworkIds: string[]
  Theme: string
}

interface Day {
  Atoms: Atom[]
  DayOfWeek: number
  Date: string
  DayDescription: string
  DayType: string 
}

interface LookupItem {
  Id: string
  Abbrev: string
  Name: string
}

interface TimetableData {
  Hours: Hour[]
  Days: Day[]
  Subjects: LookupItem[]
  Teachers: LookupItem[]
  Rooms: LookupItem[]
  Groups: LookupItem[]
  Classes: LookupItem[]
}

export default function Rozvrh({ username, schoolUrl, token, onLogout }: RozvrhProps): React.JSX.Element {
  const { addLog } = useDebug()
  const { showToast } = useToast()
  
  const [data, setData] = useState<TimetableData | null>(null)
  const [loading, setLoading] = useState(true)
  const [currentDate, setCurrentDate] = useState<Date>(new Date())
  const [selectedAtom, setSelectedAtom] = useState<Atom | null>(null)

  const fetchTimetable = async (date?: string): Promise<void> => {
    setLoading(true)
    addLog(`Fetching timetable for date: ${date || 'current week'}`)
    try {
      // Pass credentials explicitly
      const result = await window.api.getTimetable({ date, schoolUrl, token })
      console.log('Timetable data:', result)
      setData(result)
      addLog(`Loaded timetable with ${result.Days?.length || 0} days`)
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error(err)
      addLog(`Timetable fetch failed: ${msg}`)
      showToast('Failed to load timetable.', 'error')
    } finally {
      setLoading(false)
    }
  }

  // Helpers
  const getMonday = (d: Date): Date => {
    const day = d.getDay()
    const diff = d.getDate() - day + (day === 0 ? -6 : 1) // adjust when day is sunday
    return new Date(d.setDate(diff))
  }

  useEffect(() => {
    const monday = getMonday(new Date(currentDate))
    const dateStr = monday.toISOString().split('T')[0]
    fetchTimetable(dateStr)
  }, [currentDate])

  const handleWeekChange = (offset: number): void => {
    const newDate = new Date(currentDate)
    newDate.setDate(newDate.getDate() + (offset * 7))
    setCurrentDate(newDate)
  }

  // Helpers to lookup names
  const getSubject = (id: string): string => data?.Subjects.find(s => s.Id === id)?.Abbrev || '?'
  const getRoom = (id: string): string => data?.Rooms.find(r => r.Id === id)?.Abbrev || ''
  const getTeacher = (id: string): string => data?.Teachers.find(t => t.Id === id)?.Abbrev || ''
  
  // Format header date range
  const getWeekRange = (): string => {
    const monday = getMonday(new Date(currentDate))
    const sunday = new Date(monday)
    sunday.setDate(monday.getDate() + 4) 
    
    return `${monday.getDate()}. ${monday.getMonth() + 1}. – ${sunday.getDate()}. ${sunday.getMonth() + 1}.`
  }

  if (loading && !data) return (
    <div className="rozvrh-container">
        <div className="rozvrh-header">
            <div className="header-left">
                <h1>Timetable</h1>
                <span className="user-badge">{username}</span>
            </div>
             <div className="week-controls">
                <button className="nav-btn" onClick={() => handleWeekChange(-1)}>←</button>
                <span className="week-label">{getWeekRange()}</span>
                <button className="nav-btn" onClick={() => handleWeekChange(1)}>→</button>
            </div>
             <button className="logout-btn-small" onClick={onLogout}>Logout</button>
        </div>
        <LoadingScreen message="Loading timetable..." />
    </div>
  )

  return (
    <div className="rozvrh-container">
      <div className="rozvrh-header">
        <div className="header-left">
          <h1>Timetable</h1>
          <span className="user-badge">{username}</span>
        </div>
        
        <div className="week-controls">
          <button className="nav-btn" onClick={() => handleWeekChange(-1)}>←</button>
          <span className="week-label">{getWeekRange()}</span>
          <button className="nav-btn" onClick={() => handleWeekChange(1)}>→</button>
        </div>

        <button className="logout-btn-small" onClick={onLogout}>Logout</button>
      </div>

      <div className="timetable-wrapper">
        <div className="timetable-grid">
          {/* Header Row: Hours */}
          <div className="grid-header-row">
            <div className="grid-corner"></div>
            {data?.Hours?.map(hour => (
              <div key={hour.Id} className="grid-header-cell">
                <span className="hour-num">{hour.Caption}</span>
                <span className="hour-time">{hour.BeginTime}</span>
              </div>
            ))}
          </div>

          {/* Days Rows */}
          {data?.Days?.map(day => {
            const date = new Date(day.Date)
            const dayName = date.toLocaleDateString('cs-CZ', { weekday: 'short' })
            const isToday = new Date().toDateString() === date.toDateString()

            return (
              <div key={day.Date} className={`grid-day-row ${isToday ? 'today' : ''}`}>
                <div className="day-header">
                   <span className="day-name">{dayName}</span>
                   <span className="day-date">{date.getDate()}.</span>
                </div>
                
                {data.Hours.map(hour => {
                   const atoms = day.Atoms.filter(a => a.HourId === hour.Id)
                   
                   return (
                     <div key={hour.Id} className="grid-cell">
                        {atoms.length === 0 ? (
                           <div className="empty-cell"></div>
                        ) : (
                           <div className={`lesson-container ${atoms.length > 1 ? 'split' : ''}`}>
                              {atoms.map((atom, idx) => {
                                 const isCancelled = atom.Change && atom.Change.ChangeType === 'Canceled'
                                 const isAdded = atom.Change && atom.Change.ChangeType === 'Added'
                                 const isSubstitution = atom.Change && atom.Change.ChangeType === 'Substitution'
                                 
                                 let className = 'lesson-card'
                                 if (isCancelled) className += ' cancelled'
                                 if (isAdded) className += ' added'
                                 if (isSubstitution) className += ' substitution'

                                 return (
                                   <div 
                                      key={idx} 
                                      className={className} 
                                      title={atom.Theme}
                                      onClick={() => setSelectedAtom(atom)}
                                   >
                                      <div className="lesson-subject">{getSubject(atom.SubjectId)}</div>
                                      <div className="lesson-details">
                                         <span className="lesson-room">{getRoom(atom.RoomId)}</span>
                                         <span className="lesson-teacher">{getTeacher(atom.TeacherId)}</span>
                                      </div>
                                      {atom.Change && <div className="change-indicator">!</div>}
                                   </div>
                                 )
                              })}
                           </div>
                        )}
                     </div>
                   )
                })}
              </div>
            )
          })}
        </div>
      </div>

      {selectedAtom && data && (
        <LessonModal 
          atom={selectedAtom} 
          subjects={data.Subjects}
          teachers={data.Teachers}
          rooms={data.Rooms}
          groups={data.Groups}
          onClose={() => setSelectedAtom(null)}
        />
      )}
    </div>
  )
}