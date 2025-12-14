import { useEffect, useState } from 'react'
import { useDebug } from '../context/DebugContext'
import { useToast } from '../context/ToastContext'
import LoadingScreen from './LoadingScreen'
import './Payments.css'

interface PaymentsSummary {
  StudentNameWithClass: string
  Balance: number
  Spent: number
}

interface PaymentItem {
  Description: string
  Date: string
  Amount: number
}

interface MonthlyData {
  Date: string // Start of month
  MonthlyBalance: number
  Items: PaymentItem[]
}

interface PaymentsList {
  MonthlyData: MonthlyData[]
}

interface PaymentsProps {
  schoolUrl: string
  token: string
}

export default function Payments({ schoolUrl, token }: PaymentsProps): React.JSX.Element {
  const { addLog } = useDebug()
  const { showToast } = useToast()
  
  const [summary, setSummary] = useState<PaymentsSummary | null>(null)
  const [list, setList] = useState<PaymentsList | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async (): Promise<void> => {
      setLoading(true)
      addLog('Fetching payments...')
      try {
        const summaryData = await window.api.getPaymentsSummary({ schoolUrl, token })
        console.log('Summary:', summaryData)
        setSummary(summaryData)

        const listData = await window.api.getPaymentsList({ schoolUrl, token })
        console.log('List:', listData)
        setList(listData)
        
        addLog('Payments loaded.')
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.error(err)
        addLog(`Payments fetch failed: ${msg}`)
        showToast('Failed to load payments.', 'error')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  if (loading) return <LoadingScreen message="Loading payments..." />
  if (!summary || !list) return <div className="payments-error">No payments data found.</div>

  return (
    <div className="payments-container">
      <h1 className="payments-title">Class Fund</h1>
      
      {/* Summary Card */}
      <div className="summary-card">
        <div className="summary-header">
            <span className="student-name">{summary.StudentNameWithClass}</span>
        </div>
        <div className="summary-stats">
            <div className="stat-item">
                <span className="stat-label">Balance</span>
                <span className={`stat-value ${summary.Balance < 0 ? 'negative' : 'positive'}`}>
                    {summary.Balance.toLocaleString('cs-CZ')} Kč
                </span>
            </div>
            <div className="stat-item">
                <span className="stat-label">Spent</span>
                <span className="stat-value neutral">
                    {summary.Spent.toLocaleString('cs-CZ')} Kč
                </span>
            </div>
        </div>
      </div>

      {/* Transactions List */}
      <div className="transactions-list">
        {list.MonthlyData.map((month, idx) => {
            const monthDate = new Date(month.Date)
            const monthName = monthDate.toLocaleDateString('cs-CZ', { month: 'long', year: 'numeric' })
            
            return (
                <div key={idx} className="month-group">
                    <h3 className="month-header">
                        {monthName} 
                        <span className="month-balance">({month.MonthlyBalance > 0 ? '+' : ''}{month.MonthlyBalance})</span>
                    </h3>
                    
                    <div className="month-items">
                        {month.Items.map((item, i) => (
                            <div key={i} className="transaction-item">
                                <div className="transaction-info">
                                    <span className="transaction-desc">{item.Description}</span>
                                    <span className="transaction-date">{new Date(item.Date).toLocaleDateString('cs-CZ')}</span>
                                </div>
                                <span className={`transaction-amount ${item.Amount < 0 ? 'negative' : 'positive'}`}>
                                    {item.Amount > 0 ? '+' : ''}{item.Amount} Kč
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )
        })}
      </div>
    </div>
  )
}
