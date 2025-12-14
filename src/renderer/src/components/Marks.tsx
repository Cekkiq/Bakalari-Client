import { useEffect, useState } from 'react'
import { useDebug } from '../context/DebugContext'
import { useToast } from '../context/ToastContext'
import LoadingScreen from './LoadingScreen'
import './Marks.css'

interface Mark {
  MarkText: string
  Caption: string
  Weight: number | null
  Theme: string
  MarkDate: string
}

interface SubjectMarks {
  Subject: {
    Id: string
    Abbrev: string
    Name: string
  }
  Marks: Mark[]
  AverageText: string
}

interface MarksData {
  Subjects: SubjectMarks[]
}

interface MarksProps {
  schoolUrl: string
  token: string
}

export default function Marks({ schoolUrl, token }: MarksProps): React.JSX.Element {
  const { addLog } = useDebug()
  const { showToast } = useToast()
  
  const [data, setData] = useState<MarksData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchMarks = async (): Promise<void> => {
      setLoading(true)
      addLog('Fetching marks...')
      try {
        const result = await window.api.getMarks({ schoolUrl, token })
        console.log('Marks data:', result)
        setData(result)
        addLog(`Loaded marks for ${result.Subjects?.length || 0} subjects`)
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.error(err)
        addLog(`Marks fetch failed: ${msg}`)
        showToast('Failed to load marks.', 'error')
      } finally {
        setLoading(false)
      }
    }

    fetchMarks()
  }, [])

  if (loading) return <LoadingScreen message="Loading marks..." />
  if (!data) return <div className="marks-error">No marks data found.</div>

  return (
    <div className="marks-container">
      <h1 className="marks-title">Marks</h1>
      <div className="marks-grid">
        {data.Subjects.map(subject => (
          <div key={subject.Subject.Id} className="subject-card">
            <div className="subject-header">
              <div className="subject-name-group">
                <span className="subject-abbrev">{subject.Subject.Abbrev}</span>
                <span className="subject-name">{subject.Subject.Name}</span>
              </div>
              <div className="subject-average">{subject.AverageText}</div>
            </div>
            
            <div className="marks-list">
              {subject.Marks.map((mark, idx) => (
                <div 
                  key={idx} 
                  className="mark-pill" 
                  title={`${mark.Caption} (${mark.Weight ? 'Weight: ' + mark.Weight : ''}) - ${new Date(mark.MarkDate).toLocaleDateString()}`}
                >
                  <span className="mark-value">{mark.MarkText}</span>
                  {mark.Weight && <span className="mark-weight-indicator" style={{opacity: mark.Weight / 10}}>•</span>}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
