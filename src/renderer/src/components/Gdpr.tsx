import { useEffect, useState } from 'react'
import { useDebug } from '../context/DebugContext'
import { useToast } from '../context/ToastContext'
import LoadingScreen from './LoadingScreen'
import './Gdpr.css'

interface Commissioner {
  Id: string
  Name: string
  Mobile: string
  Phone: string
  Email: string
  Web: string
  DataBox: string
}

interface GdprData {
  Commissioners: Commissioner[]
}

interface GdprProps {
  schoolUrl: string
  token: string
}

export default function Gdpr({ schoolUrl, token }: GdprProps): React.JSX.Element {
  const { addLog } = useDebug()
  const { showToast } = useToast()
  
  const [data, setData] = useState<GdprData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchGdpr = async (): Promise<void> => {
      setLoading(true)
      addLog('Fetching GDPR commissioners...')
      try {
        const result = await window.api.getGdprCommissioners({ schoolUrl, token })
        console.log('GDPR data:', result)
        setData(result)
        addLog(`Loaded ${result.Commissioners?.length || 0} commissioners`)
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.error(err)
        addLog(`GDPR fetch failed: ${msg}`)
        showToast('Failed to load GDPR info.', 'error')
      } finally {
        setLoading(false)
      }
    }

    fetchGdpr()
  }, [])

  if (loading) return <LoadingScreen message="Loading GDPR info..." />
  if (!data || !data.Commissioners || data.Commissioners.length === 0) return <div className="gdpr-empty">No GDPR commissioners info available.</div>

  return (
    <div className="gdpr-container">
      <h1 className="gdpr-title">GDPR Commissioners</h1>
      
      <div className="gdpr-list">
        {data.Commissioners.map(comm => (
          <div key={comm.Id} className="commissioner-card">
            <h2 className="comm-name">{comm.Name}</h2>
            
            <div className="comm-details">
                {comm.Email && (
                    <div className="detail-row">
                        <span className="detail-label">Email</span>
                        <a href={`mailto:${comm.Email}`} className="detail-value">{comm.Email}</a>
                    </div>
                )}
                {comm.Mobile && (
                    <div className="detail-row">
                        <span className="detail-label">Mobile</span>
                        <span className="detail-value">{comm.Mobile}</span>
                    </div>
                )}
                {comm.Phone && (
                    <div className="detail-row">
                        <span className="detail-label">Phone</span>
                        <span className="detail-value">{comm.Phone}</span>
                    </div>
                )}
                {comm.Web && (
                    <div className="detail-row">
                        <span className="detail-label">Web</span>
                        <a href={`https://${comm.Web}`} target="_blank" rel="noreferrer" className="detail-value">{comm.Web}</a>
                    </div>
                )}
                {comm.DataBox && (
                    <div className="detail-row">
                        <span className="detail-label">Data Box</span>
                        <span className="detail-value">{comm.DataBox}</span>
                    </div>
                )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
