import { useMemo, useState } from 'react'
import Button from '../components/ui/Button'
import { EmptyState, ErrorState, PageHeader, SkeletonGrid } from '../components/ui/State'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { useAsync } from '../hooks/useAsync'
import { errorMessage, formatDate } from '../lib/format'
import { isHomeworkDone } from '../lib/school'
import type { Homework } from '../types'

export default function HomeworksView(): React.JSX.Element {
  const api = useData()
  const { showToast } = useToast()
  const query = useAsync((force) => api.getHomeworks(force), 'homeworks')
  const [filter, setFilter] = useState<'open' | 'done' | 'all'>('open')
  const [busy, setBusy] = useState<string | null>(null)

  const items = useMemo(() => {
    const list = [...(query.data?.Homeworks ?? [])].sort(
      (a, b) => new Date(a.DateEnd).getTime() - new Date(b.DateEnd).getTime()
    )
    if (filter === 'open') return list.filter((item) => !isHomeworkDone(item))
    if (filter === 'done') return list.filter((item) => isHomeworkDone(item))
    return list
  }, [filter, query.data])

  const toggle = async (homework: Homework): Promise<void> => {
    const next = !isHomeworkDone(homework)
    setBusy(homework.ID)
    try {
      await api.setHomeworkDone(homework.ID, next)
      await query.reload(true)
    } catch (error) {
      showToast(errorMessage(error, 'Stav úkolu se nepodařilo změnit'), 'error')
    } finally {
      setBusy(null)
    }
  }

  const download = async (id: string, name: string): Promise<void> => {
    try {
      const result = await api.downloadAttachment(id, name)
      if (result.saved) showToast('Příloha uložena', 'success')
    } catch (error) {
      showToast(errorMessage(error, 'Přílohu se nepodařilo stáhnout'), 'error')
    }
  }

  return (
    <div>
      <PageHeader
        kicker="Zadání"
        title="Úkoly"
        actions={
          <div className="tabs">
            {(['open', 'done', 'all'] as const).map((value) => (
              <button
                key={value}
                className={`tab ${filter === value ? 'active' : ''}`}
                onClick={() => setFilter(value)}
              >
                {value === 'open' ? 'Otevřené' : value === 'done' ? 'Hotové' : 'Vše'}
              </button>
            ))}
          </div>
        }
      />

      {query.loading && !query.data && <SkeletonGrid cards={3} />}
      {query.error && <ErrorState message={query.error} onRetry={() => void query.reload(true)} />}
      {!query.loading && items.length === 0 && <EmptyState title="Žádné úkoly v tomto filtru" />}

      <div className="stack">
        {items.map((homework) => {
          const done = isHomeworkDone(homework)
          const overdue = !done && new Date(homework.DateEnd) < new Date()
          return (
            <article key={homework.ID} className="card">
              <div className="row">
                <div>
                  <div className="muted">{homework.Subject.Name}</div>
                  <strong>Do {formatDate(homework.DateEnd)}</strong>
                </div>
                <span className="muted">{overdue ? 'Po termínu' : done ? 'Hotovo' : 'Čeká'}</span>
              </div>
              <div
                className="html-body"
                style={{ marginTop: 12 }}
                dangerouslySetInnerHTML={{ __html: homework.Content.replace(/\n/g, '<br/>') }}
              />
              {homework.Attachments?.length > 0 && (
                <div className="stack" style={{ marginTop: 12 }}>
                  {homework.Attachments.map((file) => (
                    <Button key={file.Id} onClick={() => void download(file.Id, file.Name)}>
                      {file.Name}
                    </Button>
                  ))}
                </div>
              )}
              <div style={{ marginTop: 16 }}>
                <Button
                  variant={done ? 'secondary' : 'primary'}
                  disabled={busy === homework.ID}
                  onClick={() => void toggle(homework)}
                >
                  {done ? 'Označit jako nehotové' : 'Označit jako hotové'}
                </Button>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
