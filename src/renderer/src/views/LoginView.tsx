import { useEffect, useState } from 'react'
import Button from '../components/ui/Button'
import Select from '../components/ui/Select'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { errorMessage, hostFromUrl, initials } from '../lib/format'
import type { City, School } from '../types'

export default function LoginView(): React.JSX.Element {
  const { login, loginSaved, savedAccounts, removeAccount } = useAuth()
  const { showToast } = useToast()
  const [cities, setCities] = useState<City[]>([])
  const [schools, setSchools] = useState<School[]>([])
  const [city, setCity] = useState('')
  const [schoolId, setSchoolId] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loadingCities, setLoadingCities] = useState(true)
  const [loadingSchools, setLoadingSchools] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const load = async (): Promise<void> => {
      try {
        const data = (await window.api.getCities()) as City[]
        setCities([...data].sort((a, b) => a.name.localeCompare(b.name, 'cs')))
      } catch (error) {
        showToast(errorMessage(error, 'Města se nepodařilo načíst'), 'error')
      } finally {
        setLoadingCities(false)
      }
    }
    void load()
  }, [showToast])

  useEffect(() => {
    if (!city) return

    let cancelled = false
    const load = async (): Promise<void> => {
      setLoadingSchools(true)
      try {
        const query = city.includes('.') ? city.split('.')[0] : city
        const data = await window.api.getSchools(query)
        if (!cancelled) {
          setSchools(data?.schools ?? [])
          setSchoolId('')
        }
      } catch (error) {
        if (!cancelled) {
          setSchools([])
          setSchoolId('')
          showToast(errorMessage(error, 'Školy se nepodařilo načíst'), 'error')
        }
      } finally {
        if (!cancelled) setLoadingSchools(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [city, showToast])

  const submit = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault()
    const school = schools.find((item) => item.id === schoolId)
    if (!school || !username || !password) {
      showToast('Vyplňte všechna pole', 'warning')
      return
    }

    setSubmitting(true)
    try {
      await login(school.schoolUrl, username, password)
    } catch (error) {
      showToast(errorMessage(error, 'Přihlášení selhalo'), 'error')
      setSubmitting(false)
    }
  }

  const savedLogin = async (account: { username: string; schoolUrl: string }): Promise<void> => {
    setSubmitting(true)
    try {
      await loginSaved(account.username, account.schoolUrl)
    } catch (error) {
      showToast(errorMessage(error, 'Uložený účet se nepodařilo přihlásit'), 'error')
      setSubmitting(false)
    }
  }

  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="page-kicker">Bakaláři</div>
        <h1>Přihlášení</h1>
        <p className="muted">Školní den na jednom černém plátně.</p>

        {savedAccounts.length > 0 && (
          <div className="stack" style={{ marginTop: 24 }}>
            {savedAccounts.map((account) => (
              <div key={`${account.username}-${account.schoolUrl}`} className="row">
                <button
                  className="account-btn"
                  disabled={submitting}
                  onClick={() => void savedLogin(account)}
                >
                  <span className="avatar">{initials(account.username)}</span>
                  <span>
                    <strong>{account.username}</strong>
                    <span className="muted" style={{ display: 'block', fontSize: 12 }}>
                      {hostFromUrl(account.schoolUrl)}
                    </span>
                  </span>
                </button>
                <Button
                  variant="ghost"
                  onClick={() => void removeAccount(account.username, account.schoolUrl)}
                >
                  Odebrat
                </Button>
              </div>
            ))}
            <div className="divider">nebo ručně</div>
          </div>
        )}

        <form className="stack" style={{ marginTop: 8 }} onSubmit={(event) => void submit(event)}>
          <Select
            label="Město"
            options={cities
              .filter((item) => item.name)
              .map((item) => ({ label: item.name, value: item.name }))}
            value={city}
            onChange={(value) => {
              setCity(value)
              setSchools([])
              setSchoolId('')
            }}
            placeholder={loadingCities ? 'Načítání měst…' : 'Vyberte město'}
            loading={loadingCities}
          />
          <Select
            label="Škola"
            options={schools.map((item) => ({ label: item.name, value: item.id }))}
            value={schoolId}
            onChange={setSchoolId}
            placeholder={loadingSchools ? 'Načítání škol…' : 'Vyberte školu'}
            disabled={!city || loadingSchools}
            loading={loadingSchools}
          />
          <div className="field">
            <label>Uživatelské jméno</label>
            <input
              className="input"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </div>
          <div className="field">
            <label>Heslo</label>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          <Button type="submit" variant="primary" disabled={submitting || !schoolId}>
            {submitting ? 'Přihlašuji…' : 'Přihlásit'}
          </Button>
        </form>
      </div>
    </div>
  )
}
