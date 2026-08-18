import { EmptyState, ErrorState, PageHeader, SkeletonGrid } from '../components/ui/State'
import { useData } from '../context/DataContext'
import { useAsync } from '../hooks/useAsync'
import { formatDate, formatMonthShort } from '../lib/format'

function dayTotal(day: {
  Unsolved: number
  Ok: number
  Missed: number
  Late: number
  Soon: number
  School: number
}): number {
  return day.Unsolved + day.Ok + day.Missed + day.Late + day.Soon + day.School
}

export default function AbsenceView(): React.JSX.Element {
  const api = useData()
  const query = useAsync((force) => api.getAbsence(force), 'absence')
  const data = query.data

  const history = (data?.Absences ?? [])
    .filter((day) => dayTotal(day) > 0)
    .sort((a, b) => new Date(b.Date).getTime() - new Date(a.Date).getTime())

  const totals = history.reduce(
    (acc, day) => {
      acc.unsolved += day.Unsolved
      acc.missed += day.Missed
      acc.ok += day.Ok
      acc.late += day.Late + day.Soon
      acc.school += day.School
      return acc
    },
    { unsolved: 0, missed: 0, ok: 0, late: 0, school: 0 }
  )

  return (
    <div>
      <PageHeader kicker="Docházka" title="Absence" />
      {query.loading && !data && <SkeletonGrid cards={3} />}
      {query.error && <ErrorState message={query.error} onRetry={() => void query.reload(true)} />}
      {data && (
        <>
          <div className="absence-summary">
            <div className="card">
              <span className="muted">Neomluveno</span>
              <strong className={totals.unsolved > 0 ? 'danger-text' : ''}>
                {totals.unsolved}
              </strong>
            </div>
            <div className="card">
              <span className="muted">Chyběl</span>
              <strong>{totals.missed}</strong>
            </div>
            <div className="card">
              <span className="muted">Omluveno</span>
              <strong>{totals.ok}</strong>
            </div>
            <div className="card">
              <span className="muted">Pozdě / dříve</span>
              <strong>{totals.late}</strong>
            </div>
          </div>

          {data.AbsencesPerSubject.length > 0 && (
            <div className="grid-3" style={{ marginBottom: 20 }}>
              {data.AbsencesPerSubject.map((subject) => {
                const absent = subject.Base + subject.Late + subject.Soon
                const percent = subject.LessonsCount > 0 ? (absent / subject.LessonsCount) * 100 : 0
                const warn = percent > data.PercentageThreshold * 100
                return (
                  <div key={subject.SubjectName} className={`card ${warn ? 'card-warn' : ''}`}>
                    <div className="row">
                      <strong>{subject.SubjectName}</strong>
                      <span className={warn ? 'danger-text' : ''}>{percent.toFixed(1)}%</span>
                    </div>
                    <div className={`progress ${warn ? 'warn' : ''}`} style={{ margin: '12px 0' }}>
                      <span style={{ width: `${Math.min(percent, 100)}%` }} />
                    </div>
                    <div className="muted">
                      {absent} z {subject.LessonsCount} hodin
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          <div className="card">
            <strong>Denní historie</strong>
            {history.map((day) => (
              <div key={day.Date} className="list-row absence-day">
                <div className="absence-date">
                  <strong>{new Date(day.Date).getDate()}</strong>
                  <div className="muted">{formatMonthShort(day.Date)}</div>
                </div>
                <div className="absence-chips">
                  {day.Unsolved > 0 && (
                    <span className="chip-soft danger">Neomluveno {day.Unsolved}</span>
                  )}
                  {day.Missed > 0 && <span className="chip-soft">Chyběl {day.Missed}</span>}
                  {day.Ok > 0 && <span className="chip-soft">Omluveno {day.Ok}</span>}
                  {day.Late > 0 && <span className="chip-soft">Pozdě {day.Late}</span>}
                  {day.Soon > 0 && <span className="chip-soft">Dříve {day.Soon}</span>}
                  {day.School > 0 && <span className="chip-soft">Školní akce {day.School}</span>}
                </div>
                <span className="muted">{formatDate(day.Date)}</span>
              </div>
            ))}
            {history.length === 0 && <EmptyState title="Žádná absence" />}
          </div>
        </>
      )}
    </div>
  )
}
