import { useState } from 'react'
import Login from './components/Login'
import Rozvrh from './components/Rozvrh'
import Marks from './components/Marks'
import Events from './components/Events'
import Payments from './components/Payments'
import Komens from './components/Komens'
import Homeworks from './components/Homeworks'
import Gdpr from './components/Gdpr'
import Profile from './components/Profile'
import Absence from './components/Absence'
import WindowControls from './components/WindowControls'
import DebugConsole from './components/DebugConsole'
import Sidebar from './components/Sidebar'
import { useDebug } from './context/DebugContext'
import { useToast } from './context/ToastContext'

function App(): React.JSX.Element {
  const [user, setUser] = useState<any>(null)
  const [currentView, setCurrentView] = useState<'timetable' | 'marks' | 'events' | 'payments' | 'komens' | 'homeworks' | 'gdpr' | 'profile' | 'absence'>('timetable')
  const { addLog } = useDebug()
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { showToast } = useToast()

  const handleLoginSuccess = (userData: any): void => {
    setUser(userData)
    showToast(`Welcome back, ${userData.username}!`, 'success')
  }

  const handleLogout = async (): Promise<void> => {
    addLog('Logging out...')
    setUser(null)
    showToast('Logged out successfully', 'info')
  }

  return (
    <>
      <WindowControls />
      <DebugConsole />
      {user ? (
        <div style={{ display: 'flex', height: '100vh', width: '100vw', overflow: 'hidden' }}>
          <Sidebar 
            currentView={currentView} 
            onViewChange={setCurrentView} 
            onLogout={handleLogout} 
          />
          <div style={{ flex: 1, position: 'relative' }}>
            {currentView === 'timetable' && (
              <Rozvrh 
                  username={user.username} 
                  schoolUrl={user.schoolUrl}
                  token={user.access_token}
                  onLogout={handleLogout} 
              />
            )}
            {currentView === 'absence' && (
              <Absence 
                  schoolUrl={user.schoolUrl} 
                  token={user.access_token} 
              />
            )}
            {currentView === 'homeworks' && (
              <Homeworks 
                  schoolUrl={user.schoolUrl} 
                  token={user.access_token} 
              />
            )}
            {currentView === 'events' && (
              <Events 
                  schoolUrl={user.schoolUrl} 
                  token={user.access_token} 
              />
            )}
            {currentView === 'marks' && (
              <Marks 
                  schoolUrl={user.schoolUrl} 
                  token={user.access_token} 
              />
            )}
            {currentView === 'payments' && (
              <Payments 
                  schoolUrl={user.schoolUrl} 
                  token={user.access_token} 
              />
            )}
            {currentView === 'komens' && (
              <Komens 
                  schoolUrl={user.schoolUrl} 
                  token={user.access_token} 
              />
            )}
            {currentView === 'gdpr' && (
              <Gdpr 
                  schoolUrl={user.schoolUrl} 
                  token={user.access_token} 
              />
            )}
            {currentView === 'profile' && (
              <Profile 
                  schoolUrl={user.schoolUrl} 
                  token={user.access_token} 
              />
            )}
          </div>
        </div>
      ) : (
        <Login onLoginSuccess={handleLoginSuccess} />
      )}
    </>
  )
}

export default App