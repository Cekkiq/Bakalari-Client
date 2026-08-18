import { useState } from 'react'
import Button from '../components/ui/Button'
import { EmptyState, ErrorState, PageHeader, SkeletonGrid } from '../components/ui/State'
import { useData } from '../context/DataContext'
import { useAsync } from '../hooks/useAsync'
import { formatDate, formatMoney, formatMonth } from '../lib/format'

export default function PaymentsView(): React.JSX.Element {
  const api = useData()
  const summary = useAsync((force) => api.getPaymentsSummary(force), 'pay-sum')
  const list = useAsync((force) => api.getPaymentsList(force), 'pay-list')
  const info = useAsync((force) => api.getPaymentsInfo(force), 'pay-info')
  const [showPay, setShowPay] = useState(false)

  return (
    <div>
      <PageHeader
        kicker="Třídní fond"
        title="Platby"
        actions={<Button onClick={() => setShowPay((value) => !value)}>Pokyny k platbě</Button>}
      />

      {summary.loading && !summary.data && <SkeletonGrid cards={2} />}
      {summary.error && (
        <ErrorState message={summary.error} onRetry={() => void summary.reload(true)} />
      )}

      {summary.data && (
        <div className="spotlight orange" style={{ marginBottom: 15 }}>
          <div className="spotlight-kicker">{summary.data.StudentNameWithClass}</div>
          <div className="spotlight-title">{formatMoney(summary.data.Balance)}</div>
          <div className="spotlight-meta">
            <span className="chip">Utraceno {formatMoney(summary.data.Spent)}</span>
          </div>
        </div>
      )}

      {showPay && info.data && (
        <div className="card" style={{ marginBottom: 15 }}>
          <p>{info.data.Instructions}</p>
          <div className="info-grid" style={{ marginTop: 16 }}>
            <div>
              <span>Účet</span>
              <strong>{info.data.BankAccount}</strong>
            </div>
            <div>
              <span>Variabilní symbol</span>
              <strong>{info.data.VariableSymbol}</strong>
            </div>
            <div>
              <span>Specifický symbol</span>
              <strong>{info.data.SpecificSymbol}</strong>
            </div>
            <div>
              <span>Zpráva</span>
              <strong>{info.data.Message}</strong>
            </div>
          </div>
        </div>
      )}

      {list.error && <ErrorState message={list.error} onRetry={() => void list.reload(true)} />}
      {list.data && list.data.MonthlyData.length === 0 && <EmptyState title="Žádné pohyby" />}

      <div className="stack">
        {list.data?.MonthlyData.map((month) => (
          <section key={month.Date} className="card">
            <div className="row">
              <strong style={{ textTransform: 'capitalize' }}>{formatMonth(month.Date)}</strong>
              <span className="muted">{formatMoney(month.MonthlyBalance)}</span>
            </div>
            {month.Items.map((item, index) => (
              <div key={`${item.Date}-${index}`} className="list-row">
                <div>
                  <strong>{item.Description}</strong>
                  <div className="muted">{formatDate(item.Date)}</div>
                </div>
                <strong>{formatMoney(item.Amount)}</strong>
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  )
}
