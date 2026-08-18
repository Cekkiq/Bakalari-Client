import { useEffect, useMemo, useRef, useState } from 'react'
import Button from '../components/ui/Button'
import MarkChip from '../components/ui/MarkChip'
import { formatMarkValue } from '../lib/marks'
import { EmptyState, ErrorState, PageHeader, SkeletonGrid } from '../components/ui/State'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { useAsync } from '../hooks/useAsync'
import { errorMessage, formatDate } from '../lib/format'
import { markTone } from '../lib/school'
import type { CertificateTerm, Mark, SubjectMarks } from '../types'

const GRADE_OPTIONS = ['1', '1-', '2', '2-', '3', '3-', '4', '4-', '5']
const WEIGHT_OPTIONS = [1, 2, 3, 4, 5, 6, 8, 10]

function markTitle(mark: Mark): string {
  const parts = [
    mark.Caption || mark.TypeNote,
    `váha ${mark.Weight ?? '—'}`,
    formatDate(mark.MarkDate)
  ]
  return parts.filter(Boolean).join(' · ')
}

function SubjectCard({
  subject,
  predicting,
  onPredict
}: {
  subject: SubjectMarks
  predicting: boolean
  onPredict: (subject: SubjectMarks) => void
}): React.JSX.Element {
  return (
    <div className="card">
      <div className="row">
        <div>
          <div className="muted">{subject.Subject.Abbrev.trim()}</div>
          <strong>{subject.Subject.Name}</strong>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="page-title" style={{ fontSize: 28 }}>
            {subject.AverageText.trim() || '—'}
          </div>
          {subject.MarkPredictionEnabled && (
            <Button variant="ghost" disabled={predicting} onClick={() => onPredict(subject)}>
              Co kdyby
            </Button>
          )}
        </div>
      </div>
      <div className="mark-row">
        {subject.Marks.length === 0 && <span className="muted">Bez známek</span>}
        {subject.Marks.map((mark) => (
          <MarkChip
            key={mark.Id}
            value={formatMarkValue(mark)}
            weight={mark.Weight}
            isNew={mark.IsNew}
            title={markTitle(mark)}
          />
        ))}
      </div>
    </div>
  )
}

function Certificate({ term }: { term: CertificateTerm }): React.JSX.Element {
  return (
    <div className="card">
      <div className="row">
        <div>
          <div className="muted">
            {term.SchoolYear} · {term.SemesterName} pololetí
          </div>
          <strong>{term.AchievementText || 'Vysvědčení'}</strong>
        </div>
        <strong>{term.MarksAverage || '—'}</strong>
      </div>
      <div className="mark-row">
        {term.FinalMarks.map((mark) => {
          const subject = term.Subjects.find((item) => item.Id === mark.SubjectId)
          return (
            <MarkChip
              key={mark.Id}
              value={`${subject?.Abbrev.trim() || '?'} ${mark.MarkText}`}
              title={subject?.Name}
              tone={markTone(mark.MarkText)}
            />
          )
        })}
      </div>
    </div>
  )
}

function WhatIfModal({
  subject,
  busy,
  onClose,
  onSubmit
}: {
  subject: SubjectMarks
  busy: boolean
  onClose: () => void
  onSubmit: (mark: string, weight: number) => Promise<string | null>
}): React.JSX.Element {
  const defaultWeight = subject.Marks[0]?.Weight || 1
  const [grade, setGrade] = useState('1')
  const [weight, setWeight] = useState(String(defaultWeight))
  const [result, setResult] = useState<string | null>(null)
  const submitRef = useRef(onSubmit)

  useEffect(() => {
    submitRef.current = onSubmit
  }, [onSubmit])

  useEffect(() => {
    let cancelled = false
    void submitRef.current(grade, Number(weight || 1)).then((next) => {
      if (!cancelled && next) setResult(next)
    })
    return () => {
      cancelled = true
    }
  }, [grade, weight])

  const run = async (): Promise<void> => {
    const next = await onSubmit(grade, Number(weight || 1))
    if (next) setResult(next)
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal whatif-modal" onMouseDown={(event) => event.stopPropagation()}>
        <div className="row">
          <div>
            <div className="page-kicker">Předvídač</div>
            <h2>{subject.Subject.Name}</h2>
          </div>
          <Button variant="icon" onClick={onClose}>
            ×
          </Button>
        </div>

        <div className="whatif-averages">
          <div>
            <span>Teď</span>
            <strong>{subject.AverageText.trim() || '—'}</strong>
          </div>
          <div className={result ? 'predicted' : ''}>
            <span>Po přidání</span>
            <strong>{result || '—'}</strong>
          </div>
        </div>

        <div className="mark-row" style={{ marginBottom: 16 }}>
          {subject.Marks.map((mark) => (
            <MarkChip
              key={mark.Id}
              value={formatMarkValue(mark)}
              weight={mark.Weight}
              title={markTitle(mark)}
            />
          ))}
          <MarkChip
            value={grade}
            weight={Number(weight || 1)}
            hypothetical
            title="Simulovaná známka"
          />
        </div>

        <div className="whatif-fields">
          <label className="field">
            <span>Známka</span>
            <select
              className="input"
              value={grade}
              onChange={(event) => setGrade(event.target.value)}
            >
              {GRADE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Váha</span>
            <select
              className="input"
              value={weight}
              onChange={(event) => setWeight(event.target.value)}
            >
              {WEIGHT_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="page-actions" style={{ marginTop: 20 }}>
          <Button variant="primary" disabled={busy} onClick={() => void run()}>
            {busy ? 'Počítám…' : 'Spočítat průměr'}
          </Button>
        </div>
      </div>
    </div>
  )
}

export default function MarksView(): React.JSX.Element {
  const api = useData()
  const { showToast } = useToast()
  const marks = useAsync((force) => api.getMarks(force), 'marks')
  const finals = useAsync((force) => api.getFinalMarks(force), 'finals')
  const [tab, setTab] = useState<'now' | 'final'>('now')
  const [predicting, setPredicting] = useState<string | null>(null)
  const [whatIf, setWhatIf] = useState<SubjectMarks | null>(null)

  const subjects = useMemo(() => marks.data?.Subjects ?? [], [marks.data])

  const predict = async (
    subject: SubjectMarks,
    next: string,
    weight: number
  ): Promise<string | null> => {
    setPredicting(subject.Subject.Id)
    try {
      const payload = [
        ...subject.Marks.map((mark) => ({
          Id: mark.Id,
          MarkText: mark.MarkText,
          Weight: mark.Weight,
          MaxPoints: mark.MaxPoints,
          SubjectId: mark.SubjectId
        })),
        {
          Id: null,
          MarkText: next,
          Weight: weight,
          MaxPoints: 0,
          SubjectId: subject.Subject.Id
        }
      ]
      const result = (await api.predictMarks(payload)) as { AverageText?: string }
      return result.AverageText?.trim() || '—'
    } catch (error) {
      showToast(errorMessage(error, 'Předvídač není dostupný'), 'error')
      return null
    } finally {
      setPredicting(null)
    }
  }

  return (
    <div>
      <PageHeader
        kicker="Hodnocení"
        title="Známky"
        actions={
          <div className="tabs">
            <button
              className={`tab ${tab === 'now' ? 'active' : ''}`}
              onClick={() => setTab('now')}
            >
              Průběžné
            </button>
            <button
              className={`tab ${tab === 'final' ? 'active' : ''}`}
              onClick={() => setTab('final')}
            >
              Vysvědčení
            </button>
          </div>
        }
      />

      {tab === 'now' && (
        <>
          {marks.loading && !marks.data && <SkeletonGrid cards={4} />}
          {marks.error && (
            <ErrorState message={marks.error} onRetry={() => void marks.reload(true)} />
          )}
          {marks.data && subjects.length === 0 && <EmptyState title="Žádné známky" />}
          <div className="stack">
            {subjects.map((subject) => (
              <SubjectCard
                key={subject.Subject.Id}
                subject={subject}
                predicting={predicting === subject.Subject.Id}
                onPredict={setWhatIf}
              />
            ))}
          </div>
        </>
      )}

      {tab === 'final' && (
        <>
          {finals.loading && !finals.data && <SkeletonGrid cards={3} />}
          {finals.error && (
            <ErrorState message={finals.error} onRetry={() => void finals.reload(true)} />
          )}
          {finals.data && (finals.data.CertificateTerms?.length ?? 0) === 0 && (
            <EmptyState title="Vysvědčení zatím není k dispozici" />
          )}
          <div className="stack">
            {(finals.data?.CertificateTerms ?? [])
              .slice()
              .reverse()
              .map((term) => (
                <Certificate key={`${term.SchoolYear}-${term.Semester}`} term={term} />
              ))}
          </div>
        </>
      )}

      {whatIf && (
        <WhatIfModal
          subject={whatIf}
          busy={predicting === whatIf.Subject.Id}
          onClose={() => setWhatIf(null)}
          onSubmit={(grade, weight) => predict(whatIf, grade, weight)}
        />
      )}
    </div>
  )
}
