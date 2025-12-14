import { useEffect, useState } from 'react'
import { useDebug } from '../context/DebugContext'
import { useToast } from '../context/ToastContext'
import LoadingScreen from './LoadingScreen'
import './Events.css'

interface EventTime {
  WholeDay: boolean
  StartTime: string
  EndTime: string
}

interface EventType {
  Id: string
  Name: string
  Abbrev: string
}

interface Lookup {
  Id: string
  Name: string
  Abbrev: string
}

interface SchoolEvent {
  Id: string
  Title: string
  Description: string
  Times: EventTime[]
  EventType: EventType
  Classes: Lookup[]
  Teachers: Lookup[]
  Rooms: Lookup[]
  Students: Lookup[]
}

interface EventsData {
  Events: SchoolEvent[]
}

interface EventsProps {
  schoolUrl: string
  token: string
}

export default function Events({ schoolUrl, token }: EventsProps): React.JSX.Element {
  const { addLog } = useDebug()
  const { showToast } = useToast()
  
  const [data, setData] = useState<EventsData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchEvents = async (): Promise<void> => {
      setLoading(true)
      addLog('Fetching events...')
      try {
        const result = await window.api.getEvents({ schoolUrl, token })
        console.log('Events data:', result)
        setData(result)
        addLog(`Loaded ${result.Events?.length || 0} events`)
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.error(err)
        addLog(`Events fetch failed: ${msg}`)
        showToast('Failed to load events.', 'error')
      } finally {
        setLoading(false)
      }
    }

    fetchEvents()
  }, [])

  if (loading) return <LoadingScreen message="Loading events..." />
  if (!data || !data.Events || data.Events.length === 0) return <div className="events-empty">No upcoming events found.</div>

  // Sort events by date
  const sortedEvents = [...data.Events].sort((a, b) => {
      const timeA = a.Times[0]?.StartTime || ''
      const timeB = b.Times[0]?.StartTime || ''
      return timeA.localeCompare(timeB)
  })

  return (
    <div className="events-container">
      <h1 className="events-title">Events</h1>
      <div className="events-list">
        {sortedEvents.map(event => (
          <div key={event.Id} className="event-card">
            <div className="event-date-box">
                {event.Times[0] && (
                    <>
                        <span className="event-day">{new Date(event.Times[0].StartTime).getDate()}</span>
                        <span className="event-month">{new Date(event.Times[0].StartTime).toLocaleDateString('en-US', { month: 'short' })}</span>
                    </>
                )}
            </div>
            
            <div className="event-details">
                <div className="event-header">
                    <h2 className="event-name">{event.Title}</h2>
                    <span className="event-type">{event.EventType.Name}</span>
                </div>
                
                {event.Description && <p className="event-desc">{event.Description}</p>}
                
                <div className="event-meta">
                    {event.Times.map((time, idx) => (
                        <div key={idx} className="meta-time">
                            {time.WholeDay ? 'All Day' : `${new Date(time.StartTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} - ${new Date(time.EndTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`}
                        </div>
                    ))}
                    
                    {event.Rooms.length > 0 && (
                        <div className="meta-info">Room: {event.Rooms.map(r => r.Abbrev || r.Name).join(', ')}</div>
                    )}
                    {event.Teachers.length > 0 && (
                        <div className="meta-info">Teacher: {event.Teachers.map(t => t.Name).join(', ')}</div>
                    )}
                </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
