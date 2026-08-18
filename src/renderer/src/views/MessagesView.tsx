import { useState } from 'react'
import Button from '../components/ui/Button'
import { EmptyState, ErrorState, PageHeader, SkeletonGrid } from '../components/ui/State'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { useAsync } from '../hooks/useAsync'
import { errorMessage, formatDate } from '../lib/format'
import type { Message } from '../types'

type Folder = 'received' | 'sent' | 'noticeboard'

export default function MessagesView(): React.JSX.Element {
  const api = useData()
  const { showToast } = useToast()
  const [folder, setFolder] = useState<Folder>('received')
  const [openId, setOpenId] = useState<string | null>(null)
  const query = useAsync((force) => api.getKomens(folder, force), folder)

  const open = async (message: Message): Promise<void> => {
    const next = openId === message.Id ? null : message.Id
    setOpenId(next)
    if (next && !message.Read && folder !== 'sent') {
      try {
        await api.markRead(message.Id)
        message.Read = true
      } catch (error) {
        showToast(errorMessage(error, 'Zprávu se nepodařilo označit'), 'warning')
      }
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

  const messages = [...(query.data?.Messages ?? [])].sort(
    (a, b) => new Date(b.SentDate).getTime() - new Date(a.SentDate).getTime()
  )

  return (
    <div>
      <PageHeader
        kicker="Komens"
        title="Zprávy"
        actions={
          <div className="tabs">
            <button
              className={`tab ${folder === 'received' ? 'active' : ''}`}
              onClick={() => setFolder('received')}
            >
              Přijaté
            </button>
            <button
              className={`tab ${folder === 'sent' ? 'active' : ''}`}
              onClick={() => setFolder('sent')}
            >
              Odeslané
            </button>
            <button
              className={`tab ${folder === 'noticeboard' ? 'active' : ''}`}
              onClick={() => setFolder('noticeboard')}
            >
              Nástěnka
            </button>
          </div>
        }
      />

      {query.loading && !query.data && <SkeletonGrid cards={4} />}
      {query.error && <ErrorState message={query.error} onRetry={() => void query.reload(true)} />}
      {!query.loading && messages.length === 0 && <EmptyState title="Žádné zprávy" />}

      <div className="stack">
        {messages.map((message) => (
          <article key={message.Id} className={`card ${message.Read ? '' : 'card-featured'}`}>
            <button
              className="row"
              style={{ width: '100%', textAlign: 'left' }}
              onClick={() => void open(message)}
            >
              <div>
                <div className="muted">{message.Sender?.Name || 'Neznámý odesílatel'}</div>
                <strong>{message.Title || 'Bez předmětu'}</strong>
              </div>
              <span className="muted">{formatDate(message.SentDate)}</span>
            </button>
            {openId === message.Id && (
              <div style={{ marginTop: 16 }}>
                <div
                  className="html-body"
                  dangerouslySetInnerHTML={{ __html: message.Text || '' }}
                />
                {message.Attachments?.length > 0 && (
                  <div className="stack" style={{ marginTop: 16 }}>
                    {message.Attachments.map((file) => (
                      <Button key={file.Id} onClick={() => void download(file.Id, file.Name)}>
                        {file.Name}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  )
}
