import { useEffect, useState } from 'react'
import CustomSelect from './CustomSelect'
import { useDebug } from '../context/DebugContext'
import { useToast } from '../context/ToastContext'
import './Login.css'

interface City {
  name: string
  schoolCount: number
}

interface School {
  id: string
  name: string
  schoolUrl: string
}

interface SavedAccount {
  username: string
  schoolUrl: string
}

interface LoginProps {
  onLoginSuccess: (user: any) => void
}

export default function Login({ onLoginSuccess }: LoginProps): React.JSX.Element {
  const { addLog } = useDebug()
  const { showToast } = useToast()

  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>([])
  
  const [cities, setCities] = useState<City[]>([])
  const [schools, setSchools] = useState<School[]>([])
  
  const [selectedCity, setSelectedCity] = useState<string>('')
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>('')
  const [username, setUsername] = useState<string>('')
  const [password, setPassword] = useState<string>('')
  
  const [isLoadingCities, setIsLoadingCities] = useState<boolean>(false)
  const [isLoadingSchools, setIsLoadingSchools] = useState<boolean>(false)
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)

  // Fetch Saved Accounts on mount
  useEffect(() => {
    const fetchSaved = async (): Promise<void> => {
        try {
            const accounts = await window.api.getSavedAccounts()
            setSavedAccounts(accounts)
        } catch (err) {
            console.error(err)
        }
    }
    fetchSaved()
  }, [])

  // Fetch Cities on mount
  useEffect(() => {
    const fetchCities = async (): Promise<void> => {
      setIsLoadingCities(true)
      try {
        const data: City[] = await window.api.getCities()
        setCities(data.sort((a, b) => a.name.localeCompare(b.name)))
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        addLog(`Error fetching cities: ${msg}`)
        showToast('Could not load cities.', 'error')
      } finally {
        setIsLoadingCities(false)
      }
    }

    fetchCities()
  }, [])

  // Fetch Schools when City changes
  useEffect(() => {
    if (!selectedCity) {
      setSchools([])
      setSelectedSchoolId('')
      return
    }

    const fetchSchools = async (): Promise<void> => {
      setIsLoadingSchools(true)
      setSchools([]) 
      setSelectedSchoolId('')
      
      try {
        let cityParam = selectedCity
        if (selectedCity.includes('.')) {
          cityParam = selectedCity.split('.')[0]
        }
        
        const data = await window.api.getSchools(cityParam)
        
        if (data && data.schools) {
             setSchools(data.schools)
        } else {
             setSchools([])
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        addLog(`Error fetching schools: ${msg}`)
        showToast('Could not load schools.', 'error')
      } finally {
        setIsLoadingSchools(false)
      }
    }

    fetchSchools()
  }, [selectedCity])

  const handleSavedLogin = async (accountUsername: string): Promise<void> => {
      setIsSubmitting(true)
      addLog(`Logging in with saved account: ${accountUsername}`)
      try {
          const userData = await window.api.loginSavedAccount({ username: accountUsername })
          addLog('Login successful!')
          onLoginSuccess(userData)
      } catch (err) {
          const msg = err instanceof Error ? err.message : String(err)
          addLog(`Saved login failed: ${msg}`)
          showToast('Failed to login with saved account.', 'error')
          setIsSubmitting(false)
      }
  }

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    
    const schoolObj = schools.find(s => s.id === selectedSchoolId)
    
    if (!selectedCity || !selectedSchoolId || !schoolObj || !username || !password) {
        showToast('Please fill in all fields.', 'warning')
        return
    }
    
    setIsSubmitting(true)
    addLog(`Attempting login for user: ${username}`)
    
    try {
        const userData = await window.api.login({
            schoolUrl: schoolObj.schoolUrl,
            username,
            password
        })
        
        addLog('Login successful!')
        onLoginSuccess(userData)
        
    } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        addLog(`Login failed: ${msg}`)
        showToast(msg.includes('400') ? "Invalid credentials" : "Login failed", 'error')
        setIsSubmitting(false)
    }
  }

  // Options for CustomSelect
  const cityOptions = cities.map(c => ({ label: c.name, value: c.name }))
  const schoolOptions = schools.map(s => ({ label: s.name, value: s.id }))

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h1 className="login-title">Sign In</h1>
          <p className="login-subtitle">Access your Bakaláři account</p>
        </div>

        {savedAccounts.length > 0 && (
            <div className="saved-accounts-section">
                <p className="saved-accounts-label">Saved Accounts</p>
                <div className="saved-accounts-list">
                    {savedAccounts.map(acc => (
                        <button 
                            key={acc.username} 
                            className="saved-account-btn"
                            onClick={() => handleSavedLogin(acc.username)}
                            disabled={isSubmitting}
                        >
                            <span className="account-avatar">{acc.username.charAt(0).toUpperCase()}</span>
                            <div className="account-info">
                                <span className="account-name">{acc.username}</span>
                                <span className="account-school">{new URL(acc.schoolUrl).hostname}</span>
                            </div>
                            <span className="account-arrow">→</span>
                        </button>
                    ))}
                </div>
                <div className="divider"><span>or login manually</span></div>
            </div>
        )}

        <form className="login-form" onSubmit={handleSubmit}>
          
          <CustomSelect 
            label="City"
            options={cityOptions}
            value={selectedCity}
            onChange={setSelectedCity}
            placeholder={isLoadingCities ? 'Loading cities...' : 'Select a city'}
            loading={isLoadingCities}
          />

          <CustomSelect 
            label="School"
            options={schoolOptions}
            value={selectedSchoolId}
            onChange={setSelectedSchoolId}
            placeholder={isLoadingSchools ? 'Loading schools...' : 'Select a school'}
            disabled={!selectedCity || isLoadingSchools}
            loading={isLoadingSchools}
          />

          <div className="input-group">
            <label className="input-label">Username</label>
            <input 
              type="text" 
              className="input-field"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
            />
          </div>

          <div className="input-group">
            <label className="input-label">Password</label>
            <input 
              type="password" 
              className="input-field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
          </div>

          <button type="submit" className="submit-button" disabled={isSubmitting || !selectedSchoolId}>
            {isSubmitting ? (
                <>
                    <span className="loading-spinner"></span>
                    Signing in...
                </>
            ) : (
                'Sign In'
            )}
          </button>
        </form>
      </div>
    </div>
  )
}