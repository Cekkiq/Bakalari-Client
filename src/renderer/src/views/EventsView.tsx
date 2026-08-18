import { EmptyState, ErrorState, PageHeader, SkeletonGrid } from '../components/ui/State'
import { useData } from '../context/DataContext'
import { useAsync } from '../hooks/useAsync'
import { formatDate, formatMonthShort, formatTime } from '../lib/format'

export default function EventsView(): React.JSX.Element {
  const api = useData()
  const query = useAsync((force) => api.getEvents(force), 'events')
  const events = [...(query.data?.Events ?? [])].sort((a, b) =>
    (a.Times[0]?.StartTime || '').localeCompare(b.Times[0]?.StartTime || '')
  )

  return (
    <div>
      <PageHeader kicker="Kalendář" title="Akce" />
      {query.loading && !query.data && <SkeletonGrid cards={3} />}
      {query.error && <ErrorState message={query.error} onRetry={() => void query.reload(true)} />}
      {!query.loading && events.length === 0 && <EmptyState title="Žádné nadcházející akce" />}
      <div className="stack">
        {events.map((event) => {
          const start = event.Times[0]
          return (
            <article key={event.Id} className="card">
              <div className="row">
                <div style={{ width: 54 }}>
                  <strong>{start ? new Date(start.StartTime).getDate() : '—'}</strong>
                  <div className="muted">{start ? formatMonthShort(start.StartTime) : ''}</div>
                </div>
                <div style={{ flex: 1 }}>
                  <div className="muted">{event.EventType?.Name}</div>
                  <strong>{event.Title}</strong>
                  {event.Description && <p className="muted">{event.Description}</p>}
                  <div className="muted" style={{ marginTop: 8 }}>
                    {event.Times.map((time, index) => (
                      <div key={index}>
                        {time.WholeDay
                          ? 'Celý den'
                          : `${formatTime(time.StartTime)}–${formatTime(time.EndTime)}`}
                      </div>
                    ))}
                    {event.Rooms.length > 0 && (
                      <div>
                        Místnost: {event.Rooms.map((room) => room.Abbrev || room.Name).join(', ')}
                      </div>
                    )}
                    {event.Teachers.length > 0 && (
                      <div>Učitel: {event.Teachers.map((teacher) => teacher.Name).join(', ')}</div>
                    )}
                  </div>
                </div>
                <span className="muted">{start ? formatDate(start.StartTime) : ''}</span>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
