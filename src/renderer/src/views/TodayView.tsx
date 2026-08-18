import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useAsync } from '../hooks/useAsync'
import { formatDate, formatWeekday, isoDate, personName } from '../lib/format'
import { isHomeworkDone, nextLesson, recentMarks, remainingLessons } from '../lib/school'
import MarkChip from '../components/ui/MarkChip'
import { formatMarkValue } from '../lib/marks'
import { EmptyState, ErrorState, PageHeader, SkeletonGrid } from '../components/ui/State'
import type { ViewId } from '../types'

export default function TodayView({
  onNavigate
}: {
  onNavigate: (view: ViewId) => void
}): React.JSX.Element {
  const { user } = useAuth()
  const data = useData()
  const today = isoDate(new Date())
  const timetable = useAsync((force) => data.getTimetable(today, force), today)
  const marks = useAsync((force) => data.getMarks(force), 'marks')
  const homeworks = useAsync((force) => data.getHomeworks(force), 'homeworks')
  const unread = useAsync((force) => data.getUnread(force), 'unread')
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  if (timetable.loading && !timetable.data) {
    return (
      <div>
        <PageHeader kicker={formatWeekday(now)} title="Dnes" />
        <SkeletonGrid cards={3} />
      </div>
    )
  }

  if (timetable.error) {
    return <ErrorState message={timetable.error} onRetry={() => void timetable.reload(true)} />
  }

  const upcoming = nextLesson(timetable.data, now)
  const rest = remainingLessons(timetable.data, now)
  const latest = marks.data ? recentMarks(marks.data.Subjects, 5) : []
  const due = (homeworks.data?.Homeworks ?? [])
    .filter((item) => !isHomeworkDone(item))
    .sort((a, b) => new Date(a.DateEnd).getTime() - new Date(b.DateEnd).getTime())
    .slice(0, 4)

  const greeting = personName(user?.FullName) || 'Dnes'

  return (
    <div>
      <PageHeader kicker={formatDate(now)} title={greeting} />

      <div className="grid-2">
        <button className="spotlight" onClick={() => onNavigate('timetable')}>
          <div className="spotlight-kicker">
            {upcoming ? 'Další hodina' : rest.length === 0 ? 'Hotovo na dnes' : 'Právě teď'}
          </div>
          <div className="spotlight-title">
            {upcoming ? upcoming.subjectName : 'Žádná další hodina'}
          </div>
          <div className="spotlight-meta">
            {upcoming ? (
              <>
                <span className="chip">
                  {upcoming.hour.BeginTime}–{upcoming.hour.EndTime}
                </span>
                {upcoming.room && <span className="chip">{upcoming.room}</span>}
                {upcoming.teacherName && <span className="chip">{upcoming.teacherName}</span>}
              </>
            ) : (
              <span className="chip">{formatWeekday(now)}</span>
            )}
          </div>
        </button>

        <div className="stack">
          <div className="card">
            <div className="row">
              <strong>Zbývá dnes</strong>
              <span className="muted">{rest.length}</span>
            </div>
            {rest.length === 0 ? (
              <p className="muted" style={{ marginTop: 12 }}>
                Nic dalšího v rozvrhu.
              </p>
            ) : (
              rest.slice(0, 4).map((lesson) => (
                <div key={`${lesson.hour.Id}-${lesson.subject}`} className="list-row">
                  <div>
                    <strong>{lesson.subject}</strong>
                    <div className="muted">{lesson.subjectName}</div>
                  </div>
                  <div className="muted">
                    {lesson.hour.BeginTime}
                    {lesson.room ? ` · ${lesson.room}` : ''}
                  </div>
                </div>
              ))
            )}
          </div>
          <button className="card" onClick={() => onNavigate('messages')}>
            <div className="row">
              <strong>Nepřečtené zprávy</strong>
              <span>{unread.data?.total ?? 0}</span>
            </div>
          </button>
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: 15 }}>
        <div className="card">
          <div className="row" style={{ marginBottom: 8 }}>
            <strong>Nové známky</strong>
            <button className="btn btn-ghost" onClick={() => onNavigate('marks')}>
              Vše
            </button>
          </div>
          {latest.length === 0 ? (
            <EmptyState title="Zatím žádné známky" />
          ) : (
            latest.map((mark) => (
              <div key={mark.Id} className="list-row">
                <MarkChip
                  value={formatMarkValue(mark)}
                  weight={mark.Weight}
                  isNew={mark.IsNew}
                  title={`${mark.Caption || mark.TypeNote} · váha ${mark.Weight ?? '—'}`}
                />
                <div style={{ flex: 1 }}>
                  <strong>{mark.subject.Abbrev.trim()}</strong>
                  <div className="muted">{mark.Caption || mark.TypeNote}</div>
                </div>
                <span className="muted">{formatDate(mark.MarkDate)}</span>
              </div>
            ))
          )}
        </div>

        <div className="card">
          <div className="row" style={{ marginBottom: 8 }}>
            <strong>Úkoly</strong>
            <button className="btn btn-ghost" onClick={() => onNavigate('homeworks')}>
              Vše
            </button>
          </div>
          {due.length === 0 ? (
            <EmptyState title="Žádné otevřené úkoly" />
          ) : (
            due.map((item) => (
              <div key={item.ID} className="list-row">
                <div style={{ flex: 1 }}>
                  <strong>{item.Subject.Name}</strong>
                  <div className="muted">{item.Content.replace(/<[^>]+>/g, '').slice(0, 80)}</div>
                </div>
                <span className="muted">{formatDate(item.DateEnd)}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
