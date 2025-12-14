import { useEffect, useState } from 'react'
import { useDebug } from '../context/DebugContext'
import { useToast } from '../context/ToastContext'
import { useTheme, Theme } from '../context/ThemeContext'
import LoadingScreen from './LoadingScreen'
import './Profile.css'

interface UserInfo {
  FullName: string
  UserType: string
  Class: { Name: string }
  SchoolOrganizationName: string
}

interface WebModule {
  Name: string
  Url: string
}

interface ProfileProps {
  schoolUrl: string
  token: string
}

export default function Profile({ schoolUrl, token }: ProfileProps): React.JSX.Element {
  const { addLog } = useDebug()
  const { showToast } = useToast()
  const { theme, setTheme } = useTheme()
  
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null)
  const [modules, setModules] = useState<WebModule[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async (): Promise<void> => {
      setLoading(true)
      addLog('Fetching profile data...')
      try {
        const userResult = await window.api.getUserInfo({ schoolUrl, token })
        console.log('User Info:', userResult)
        setUserInfo(userResult)

        const modulesResult = await window.api.getWebModules({ schoolUrl, token })
        console.log('Web Modules:', modulesResult)
        setModules(modulesResult.WebModules || [])
        
        addLog('Profile loaded.')
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.error(err)
        addLog(`Profile fetch failed: ${msg}`)
        showToast('Failed to load profile.', 'error')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  if (loading) return <LoadingScreen message="Loading profile..." />
  if (!userInfo) return <div className="profile-error">No profile data.</div>

  const initials = userInfo.FullName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()

  return (
    <div className="profile-container">
      <h1 className="profile-title">Profile & Settings</h1>
      
      <div className="profile-card">
        <div className="profile-header">
            <div className="profile-avatar">{initials}</div>
            <div className="profile-info">
                <h2 className="profile-name">{userInfo.FullName}</h2>
                <p className="profile-meta">{userInfo.UserType} • {userInfo.Class?.Name || 'No Class'}</p>
                <p className="profile-school">{userInfo.SchoolOrganizationName}</p>
            </div>
        </div>
      </div>

      <div className="settings-section">
        <h3 className="section-title">Appearance</h3>
        <div className="theme-toggle">
            {(['light', 'dark', 'system'] as Theme[]).map((t) => (
                <button
                    key={t}
                    className={`theme-btn ${theme === t ? 'active' : ''}`}
                    onClick={() => setTheme(t)}
                >
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
            ))}
        </div>
      </div>

      <div className="settings-section">
        <h3 className="section-title">Web Modules</h3>
        <div className="modules-list">
            {modules.map((mod, idx) => (
                <a 
                    key={idx} 
                    href={`${schoolUrl}/${mod.Url}`} 
                    target="_blank" 
                    rel="noreferrer"
                    className="module-link"
                >
                    {mod.Name} ↗
                </a>
            ))}
        </div>
      </div>
    </div>
  )
}
