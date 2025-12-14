import { useEffect, useState } from 'react'
import { useDebug } from '../context/DebugContext'
import { useToast } from '../context/ToastContext'
import LoadingScreen from './LoadingScreen'
import './Komens.css'

interface Sender {
  Name: string
  Type: string
}

interface Message {
  Id: string
  Title: string
  Text: string
  SentDate: string
  Sender: Sender
  Read: boolean
  Type: string
}

interface MessagesData {
  Messages: Message[]
}

interface KomensProps {
  schoolUrl: string
  token: string
}

type Tab = 'received' | 'sent' | 'noticeboard'

export default function Komens({ schoolUrl, token }: KomensProps): React.JSX.Element {
  const { addLog } = useDebug()
  const { showToast } = useToast()
  
  const [activeTab, setActiveTab] = useState<Tab>('received')
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const fetchMessages = async (tab: Tab): Promise<void> => {
    setLoading(true)
    setMessages([])
    setExpandedId(null)
    addLog(`Fetching komens ${tab}...`)
    try {
      let result: MessagesData
      if (tab === 'received') {
        result = await window.api.getKomensReceived({ schoolUrl, token })
      } else if (tab === 'sent') {
        result = await window.api.getKomensSent({ schoolUrl, token })
      } else {
        result = await window.api.getKomensNoticeboard({ schoolUrl, token })
      }
      
      console.log(`Komens ${tab}:`, result)
      // Sort by date desc
      const sorted = (result.Messages || []).sort((a, b) => new Date(b.SentDate).getTime() - new Date(a.SentDate).getTime())
      setMessages(sorted)
      addLog(`Loaded ${sorted.length} messages`)
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error(err)
      addLog(`Komens fetch failed: ${msg}`)
      showToast(`Failed to load ${tab} messages.`, 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMessages(activeTab)
  }, [activeTab])

  const toggleExpand = (id: string): void => {
    setExpandedId(expandedId === id ? null : id)
  }

  return (
    <div className="komens-container">
      <h1 className="komens-title">Messages</h1>
      
      <div className="komens-tabs">
        <button 
            className={`komens-tab ${activeTab === 'received' ? 'active' : ''}`}
            onClick={() => setActiveTab('received')}
        >
            Received
        </button>
        <button 
            className={`komens-tab ${activeTab === 'sent' ? 'active' : ''}`}
            onClick={() => setActiveTab('sent')}
        >
            Sent
        </button>
        <button 
            className={`komens-tab ${activeTab === 'noticeboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('noticeboard')}
        >
            Noticeboard
        </button>
      </div>

      <div className="komens-list">
        {loading ? (
            <LoadingScreen message={`Loading ${activeTab} messages...`} />
        ) : messages.length === 0 ? (
            <div className="komens-empty">No messages found.</div>
        ) : (
            messages.map(msg => (
                <div 
                    key={msg.Id} 
                    className={`komens-card ${msg.Read ? 'read' : 'unread'} ${expandedId === msg.Id ? 'expanded' : ''}`}
                    onClick={() => toggleExpand(msg.Id)}
                >
                    <div className="komens-header">
                        <div className="komens-info">
                            <span className="komens-sender">{msg.Sender?.Name || 'Unknown'}</span>
                            <span className="komens-subject">{msg.Title}</span>
                        </div>
                        <span className="komens-date">
                            {new Date(msg.SentDate).toLocaleDateString('cs-CZ')}
                        </span>
                    </div>
                    
                    {expandedId === msg.Id && (
                        <div className="komens-body">
                            <div 
                                className="komens-html" 
                                dangerouslySetInnerHTML={{ __html: msg.Text }} 
                            />
                        </div>
                    )}
                </div>
            ))
        )}
      </div>
    </div>
  )
}
