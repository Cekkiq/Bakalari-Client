import { useMemo, useState } from 'react'
import Button from '../components/ui/Button'
import { EmptyState, ErrorState, PageHeader, SkeletonGrid } from '../components/ui/State'
import { useData } from '../context/DataContext'
import { useSettings } from '../context/SettingsContext'
import { useAsync } from '../hooks/useAsync'
import {
  addDays,
  formatShortDate,
  formatWeekdayShort,
  isSameDay,
  isoDate,
  parseApiDate,
  startOfWeek
} from '../lib/format'
import { changeLabel, lookupAbbrev, lookupName, nextLesson } from '../lib/school'
import type { Atom, Hour, LookupItem, TimetableData } from '../types'

function LessonModal({
  atom,
  hour,
  data,
  onClose
}: {
  atom: Atom
  hour?: Hour
  data: TimetableData
  onClose: () => void
}): React.JSX.Element {
  const subject = lookupName(data.Subjects, atom.SubjectId)
  const teacher = lookupName(data.Teachers, atom.TeacherId)
  const room = data.Rooms.find((item) => item.Id === atom.RoomId)
  const groups = atom.GroupIds.map((id) => lookupName(data.Groups, id))
    .filter(Boolean)
    .join(', ')

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(event) => event.stopPropagation()}>
        <div className="row">
          <div>
            {hour && (
              <div className="page-kicker">
                {hour.Caption}. hodina · {hour.BeginTime}–{hour.EndTime}
              </div>
            )}
            <h2>{subject || 'Hodina'}</h2>
          </div>
          <Button variant="icon" onClick={onClose}>
            ×
          </Button>
        </div>
        <div className="info-grid">
          <div>
            <span>Učitel</span>
            <strong>{teacher || '—'}</strong>
          </div>
          <div>
            <span>Učebna</span>
            <strong>{room?.Abbrev || room?.Name || '—'}</strong>
          </div>
          {groups && (
            <div>
              <span>Skupina</span>
              <strong>{groups}</strong>
            </div>
          )}
          <div>
            <span>Téma</span>
            <strong>{atom.Theme || 'Bez zadaného tématu'}</strong>
          </div>
          {atom.Change && (
            <div>
              <span>Změna</span>
              <strong>
                {changeLabel(atom.Change.ChangeType)} — {atom.Change.Description}
              </strong>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function atomsForHour(dayAtoms: Atom[], hourId: number): Atom[] {
  return dayAtoms.filter((atom) => atom.HourId === hourId)
}

export default function TimetableView(): React.JSX.Element {
  const api = useData()
  const { settings } = useSettings()
  const [weekOffset, setWeekOffset] = useState(0)
  const [selected, setSelected] = useState<Atom | null>(null)
  const weekStart = startOfWeek(addDays(new Date(), weekOffset * 7), settings.weekStartsOn)
  const dateKey = isoDate(weekStart)
  const query = useAsync((force) => api.getTimetable(dateKey, force), dateKey)
  const current = nextLesson(query.data)

  const hours = useMemo(() => {
    if (!query.data) return []
    const used = new Set(query.data.Days.flatMap((day) => day.Atoms.map((atom) => atom.HourId)))
    const filtered = query.data.Hours.filter((hour) => used.has(hour.Id))
    return filtered.length > 0 ? filtered : query.data.Hours
  }, [query.data])

  const range = `${formatShortDate(weekStart)} – ${formatShortDate(addDays(weekStart, 6))}`
  const selectedHour = query.data?.Hours.find((hour) => hour.Id === selected?.HourId)

  return (
    <div>
      <PageHeader
        kicker="Týdenní přehled"
        title="Rozvrh"
        actions={
          <div className="week-nav">
            <Button variant="icon" onClick={() => setWeekOffset((value) => value - 1)}>
              ←
            </Button>
            <span className="week-range">{range}</span>
            <Button variant="icon" onClick={() => setWeekOffset((value) => value + 1)}>
              →
            </Button>
            <Button onClick={() => setWeekOffset(0)}>Dnes</Button>
          </div>
        }
      />

      {query.loading && !query.data && <SkeletonGrid cards={2} />}
      {query.error && <ErrorState message={query.error} onRetry={() => void query.reload(true)} />}
      {query.data && query.data.Days.length === 0 && <EmptyState title="Tento týden je prázdný" />}

      {query.data && query.data.Days.length > 0 && (
        <div className="timetable-wrapper">
          <div className="timetable">
            <div
              className="timetable-head"
              style={{ gridTemplateColumns: `64px repeat(${hours.length}, minmax(92px, 1fr))` }}
            >
              <div />
              {hours.map((hour) => (
                <div key={hour.Id} className="hour-label">
                  <strong>{hour.Caption}</strong>
                  <span>
                    {hour.BeginTime}–{hour.EndTime}
                  </span>
                </div>
              ))}
            </div>
            {query.data.Days.map((day) => {
              const date = parseApiDate(day.Date)
              const today = date ? isSameDay(date, new Date()) : false
              return (
                <div
                  key={day.Date}
                  className={`timetable-row ${today ? 'is-today' : ''}`}
                  style={{ gridTemplateColumns: `64px repeat(${hours.length}, minmax(92px, 1fr))` }}
                >
                  <div className={`day-label ${today ? 'today' : ''}`}>
                    <strong>{date ? formatWeekdayShort(date) : ''}</strong>
                    <span>{date ? date.getDate() : ''}</span>
                  </div>
                  {hours.map((hour) => {
                    const atoms = atomsForHour(day.Atoms, hour.Id)
                    return (
                      <div key={hour.Id} className="lesson-slot">
                        {atoms.length === 0 ? (
                          <div className="lesson empty" aria-hidden="true" />
                        ) : (
                          atoms.map((atom, index) => {
                            const type = atom.Change?.ChangeType?.toLowerCase() || ''
                            const isCurrent = current?.atom === atom
                            const subject =
                              lookupAbbrev(query.data?.Subjects as LookupItem[], atom.SubjectId) ||
                              '—'
                            const room = lookupAbbrev(query.data?.Rooms, atom.RoomId)
                            const teacher = atom.TeacherId
                              ? lookupAbbrev(query.data?.Teachers, atom.TeacherId)
                              : ''
                            return (
                              <button
                                key={`${atom.HourId}-${index}`}
                                className={`lesson ${type} ${isCurrent ? 'current' : ''}`}
                                onClick={() => setSelected(atom)}
                                title={atom.Theme || subject}
                              >
                                <div className="subject">{subject}</div>
                                {(room || teacher) && (
                                  <div className="meta">
                                    {room}
                                    {room && teacher ? ' · ' : ''}
                                    {teacher}
                                  </div>
                                )}
                                {atom.Change && (
                                  <div className="change">
                                    {changeLabel(atom.Change.ChangeType)}
                                  </div>
                                )}
                              </button>
                            )
                          })
                        )}
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {selected && query.data && (
        <LessonModal
          atom={selected}
          hour={selectedHour}
          data={query.data}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}
