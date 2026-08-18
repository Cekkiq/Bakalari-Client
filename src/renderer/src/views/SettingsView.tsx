import { useMemo, useState } from 'react'
import Button from '../components/ui/Button'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import Select from '../components/ui/Select'
import { EmptyState, ErrorState, PageHeader, SkeletonGrid } from '../components/ui/State'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useDebug } from '../context/DebugContext'
import { useSettings } from '../context/SettingsContext'
import { useToast } from '../context/ToastContext'
import { useAsync } from '../hooks/useAsync'
import {
  classLabel,
  errorMessage,
  formatDate,
  hostFromUrl,
  initials,
  personName
} from '../lib/format'
import { hasModule } from '../lib/school'
import {
  LANDING_OPTIONS,
  REFRESH_OPTIONS,
  WEEK_START_OPTIONS,
  formatBytes,
  formatSyncedAt
} from '../lib/settings'
import type { SavedAccount, UserInfo, ViewId } from '../types'

const APP_VERSION = '2.0.0'

function profileRows(
  user: UserInfo,
  sessionHost: string,
  atSchool: boolean | null
): Array<{
  label: string
  value: string
}> {
  const name = personName(user.FullName)
  const klass = classLabel(user)
  const semester = user.SettingModules?.Common?.ActualSemester
  const rows: Array<{ label: string; value: string }> = []

  if (name) rows.push({ label: 'Jméno', value: name })
  if (user.UserTypeText || user.UserType) {
    rows.push({ label: 'Role', value: user.UserTypeText || user.UserType })
  }
  if (klass) rows.push({ label: 'Třída', value: klass })
  if (user.StudyYear) rows.push({ label: 'Ročník', value: String(user.StudyYear) })
  if (user.SchoolOrganizationName) rows.push({ label: 'Škola', value: user.SchoolOrganizationName })
  if (user.SchoolType) rows.push({ label: 'Typ školy', value: user.SchoolType })
  if (sessionHost) rows.push({ label: 'Server', value: sessionHost })
  if (semester?.SemesterId) {
    const range = [formatDate(semester.From), formatDate(semester.To)].filter(Boolean).join(' – ')
    rows.push({
      label: 'Pololetí',
      value: range ? `${semester.SemesterId}. · ${range}` : `${semester.SemesterId}.`
    })
  }
  if (user.UserUID) rows.push({ label: 'ID uživatele', value: user.UserUID })
  if (atSchool !== null) {
    rows.push({ label: 'Ve škole', value: atSchool ? 'Ano' : 'Ne' })
  }

  return rows
}

export default function SettingsView(): React.JSX.Element {
  const { user, session, savedAccounts, removeAccount, loginSaved, logout, refreshUser } = useAuth()
  const api = useData()
  const debug = useDebug()
  const { settings, updateSettings } = useSettings()
  const { showToast } = useToast()
  const extras = useAsync(
    async (force) => {
      const [modules, gdpr, subjects, atSchool] = await Promise.all([
        api.getWebModules(force),
        api.getGdpr(force),
        api.getSubjects(force),
        hasModule(user?.EnabledModules, 'AccessSystem')
          ? api.getStudentAtSchool(force)
          : Promise.resolve(null)
      ])
      return { modules, gdpr, subjects, atSchool }
    },
    `settings:${session?.username ?? ''}:${hasModule(user?.EnabledModules, 'AccessSystem')}`
  )
  const [tab, setTab] = useState<'profile' | 'app' | 'gdpr' | 'debug'>('profile')
  const [confirm, setConfirm] = useState<'logout' | SavedAccount | null>(null)
  const [busy, setBusy] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const host = session ? hostFromUrl(session.schoolUrl) : ''
  const rows = useMemo(
    () => (user ? profileRows(user, host, extras.data?.atSchool ?? null) : []),
    [extras.data?.atSchool, host, user]
  )

  const refreshAll = async (): Promise<void> => {
    setRefreshing(true)
    try {
      api.invalidate()
      await Promise.all([refreshUser(), extras.reload(true), api.refreshUnread(true)])
      showToast('Data byla obnovena', 'success')
    } catch (error) {
      showToast(errorMessage(error, 'Obnovení selhalo'), 'error')
    } finally {
      setRefreshing(false)
    }
  }

  const confirmAction = async (): Promise<void> => {
    if (!confirm) return
    setBusy(true)
    try {
      if (confirm === 'logout') {
        await logout()
      } else {
        await loginSaved(confirm.username, confirm.schoolUrl)
        showToast(`Přepnuto na ${confirm.username}`, 'success')
      }
      setConfirm(null)
    } catch (error) {
      showToast(errorMessage(error, 'Akce se nezdařila'), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader
        kicker="Účet"
        title="Nastavení"
        actions={
          <div className="tabs">
            <button
              className={`tab ${tab === 'profile' ? 'active' : ''}`}
              onClick={() => setTab('profile')}
            >
              Profil
            </button>
            <button
              className={`tab ${tab === 'app' ? 'active' : ''}`}
              onClick={() => setTab('app')}
            >
              Aplikace
            </button>
            <button
              className={`tab ${tab === 'gdpr' ? 'active' : ''}`}
              onClick={() => setTab('gdpr')}
            >
              GDPR
            </button>
            <button
              className={`tab ${tab === 'debug' ? 'active' : ''}`}
              onClick={() => setTab('debug')}
            >
              Diagnostika
            </button>
          </div>
        }
      />

      {tab !== 'app' && extras.loading && !extras.data && <SkeletonGrid cards={2} />}
      {tab !== 'app' && extras.error && (
        <ErrorState message={extras.error} onRetry={() => void extras.reload(true)} />
      )}

      {tab === 'profile' && user && (
        <div className="stack">
          <div className="card">
            <div className="row">
              <div className="avatar" style={{ width: 56, height: 56, fontSize: 18 }}>
                {initials(personName(user.FullName) || user.FullName)}
              </div>
              <div style={{ flex: 1 }}>
                <h2 style={{ fontFamily: 'var(--font-display)', letterSpacing: '-1px' }}>
                  {personName(user.FullName) || user.FullName}
                </h2>
                <p className="muted">
                  {[user.UserTypeText, classLabel(user)].filter(Boolean).join(' · ')}
                </p>
                {user.SchoolOrganizationName && (
                  <p className="muted">{user.SchoolOrganizationName}</p>
                )}
              </div>
            </div>
            {rows.length > 0 && (
              <div className="info-grid settings-profile-grid" style={{ marginTop: 20 }}>
                {rows.map((row) => (
                  <div key={row.label}>
                    <span>{row.label}</span>
                    <strong>{row.value}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>

          {(user.EnabledModules ?? []).length > 0 && (
            <div className="card">
              <strong>Dostupné moduly</strong>
              <div className="absence-chips" style={{ marginTop: 12 }}>
                {user.EnabledModules.map((module) => (
                  <span key={module.Module} className="chip-soft">
                    {module.Module}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="card">
            <strong>Webové moduly</strong>
            <div className="stack" style={{ marginTop: 12 }}>
              {(extras.data?.modules.WebModules ?? []).map((module) => (
                <button
                  key={module.Url}
                  className="row"
                  onClick={() => void window.api.openWebModule(module.Url)}
                >
                  <span>{module.Name}</span>
                  <span className="muted">↗</span>
                </button>
              ))}
              {(extras.data?.modules.WebModules ?? []).length === 0 && (
                <EmptyState title="Žádné webové moduly" />
              )}
            </div>
          </div>

          <div className="card">
            <strong>Učitelé</strong>
            <div className="stack" style={{ marginTop: 12 }}>
              {(extras.data?.subjects.Subjects ?? []).map((subject) => (
                <div key={subject.SubjectID} className="list-row">
                  <div>
                    <strong>{subject.SubjectName}</strong>
                    <div className="muted">{subject.TeacherName}</div>
                  </div>
                  {subject.TeacherEmail && (
                    <a href={`mailto:${subject.TeacherEmail}`}>{subject.TeacherEmail}</a>
                  )}
                </div>
              ))}
              {(extras.data?.subjects.Subjects ?? []).length === 0 && (
                <EmptyState title="Žádní učitelé" />
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'app' && (
        <div className="stack">
          <div className="card">
            <strong>Chování aplikace</strong>
            <div className="stack" style={{ marginTop: 16 }}>
              <Select
                label="Po spuštění otevřít"
                options={LANDING_OPTIONS}
                value={settings.landingView}
                onChange={(value) => updateSettings({ landingView: value as ViewId })}
              />
              <Select
                label="Obnovovat data"
                options={REFRESH_OPTIONS}
                value={String(settings.refreshIntervalMs)}
                onChange={(value) => updateSettings({ refreshIntervalMs: Number(value) })}
              />
              <Select
                label="Týden v rozvrhu začíná"
                options={WEEK_START_OPTIONS}
                value={String(settings.weekStartsOn)}
                onChange={(value) => updateSettings({ weekStartsOn: Number(value) as 0 | 1 })}
              />
            </div>
          </div>

          <div className="card">
            <div className="row">
              <div>
                <strong>Data</strong>
                <div className="muted">
                  Poslední synchronizace: {formatSyncedAt(api.lastSyncedAt)}
                </div>
              </div>
              <Button disabled={refreshing} onClick={() => void refreshAll()}>
                {refreshing ? 'Obnovuji…' : 'Obnovit teď'}
              </Button>
            </div>
            <div className="list-row">
              <div>
                <strong>Mezipaměť</strong>
                <div className="muted">
                  {api.cacheStats.entries} záznamů · {formatBytes(api.cacheStats.bytes)}
                </div>
              </div>
              <Button
                onClick={() => {
                  api.clearCache()
                  showToast('Mezipaměť byla vymazána', 'info')
                }}
              >
                Vymazat
              </Button>
            </div>
          </div>

          <div className="card">
            <strong>Účty</strong>
            {savedAccounts.map((account) => {
              const active =
                session?.username === account.username && session.schoolUrl === account.schoolUrl
              return (
                <div key={`${account.username}-${account.schoolUrl}`} className="list-row">
                  <div>
                    <strong>{account.username}</strong>
                    <div className="muted">
                      {hostFromUrl(account.schoolUrl)}
                      {active ? ' · aktivní' : ''}
                    </div>
                  </div>
                  <div className="page-actions">
                    {!active && <Button onClick={() => setConfirm(account)}>Přepnout</Button>}
                    <Button onClick={() => void removeAccount(account.username, account.schoolUrl)}>
                      Odebrat
                    </Button>
                  </div>
                </div>
              )
            })}
            {savedAccounts.length === 0 && <EmptyState title="Žádné uložené účty" />}
          </div>

          <div className="card">
            <div className="row">
              <div>
                <strong>Bakaláři Client</strong>
                <div className="muted">Verze {APP_VERSION} · neoficiální klient</div>
              </div>
              <Button
                onClick={() =>
                  void window.api.openExternal('https://github.com/bakalari-api/bakalari-api-v3')
                }
              >
                API
              </Button>
            </div>
            <p className="muted" style={{ marginTop: 12 }}>
              Bakaláři je ochranná známka Bakaláři software s.r.o.
            </p>
          </div>

          <Button variant="primary" onClick={() => setConfirm('logout')}>
            Odhlásit se
          </Button>
        </div>
      )}

      {tab === 'gdpr' && (
        <div className="stack">
          {(extras.data?.gdpr.Commissioners ?? []).map((item) => (
            <article key={item.Id} className="card">
              <strong>{item.Name}</strong>
              <div className="info-grid" style={{ marginTop: 12 }}>
                {item.Email && (
                  <div>
                    <span>E-mail</span>
                    <a href={`mailto:${item.Email}`}>{item.Email}</a>
                  </div>
                )}
                {item.Mobile && (
                  <div>
                    <span>Mobil</span>
                    <strong>{item.Mobile}</strong>
                  </div>
                )}
                {item.Phone && (
                  <div>
                    <span>Telefon</span>
                    <strong>{item.Phone}</strong>
                  </div>
                )}
                {item.Web && (
                  <div>
                    <span>Web</span>
                    <button onClick={() => void window.api.openExternal(`https://${item.Web}`)}>
                      {item.Web}
                    </button>
                  </div>
                )}
                {item.DataBox && (
                  <div>
                    <span>Datová schránka</span>
                    <strong>{item.DataBox}</strong>
                  </div>
                )}
              </div>
            </article>
          ))}
          {(extras.data?.gdpr.Commissioners ?? []).length === 0 && (
            <EmptyState title="Žádné údaje o pověřenci" />
          )}
        </div>
      )}

      {tab === 'debug' && (
        <div className="card">
          <div className="row">
            <strong>Diagnostický výpis</strong>
            <div className="page-actions">
              <Button onClick={debug.toggleDebug}>{debug.isVisible ? 'Skrýt' : 'Zobrazit'}</Button>
              <Button onClick={debug.clearLogs}>Vyčistit</Button>
            </div>
          </div>
          {debug.isVisible && (
            <div className="debug-panel">
              {debug.logs.length === 0
                ? 'Zatím žádné záznamy.'
                : debug.logs.map((log) => <div key={log}>{log}</div>)}
            </div>
          )}
        </div>
      )}

      {confirm && (
        <ConfirmDialog
          title={confirm === 'logout' ? 'Odhlásit se?' : 'Přepnout účet?'}
          text={
            confirm === 'logout'
              ? 'Aktuální relace se ukončí. Účet zůstane uložený pro příští přihlášení.'
              : `Přihlásíte se jako ${confirm.username} na ${hostFromUrl(confirm.schoolUrl)}.`
          }
          confirmLabel={confirm === 'logout' ? 'Odhlásit' : 'Přepnout'}
          busy={busy}
          onClose={() => !busy && setConfirm(null)}
          onConfirm={() => void confirmAction()}
        />
      )}
    </div>
  )
}
