import { useEffect, useState } from 'react'
import Sidebar from './components/layout/Sidebar'
import WindowControls from './components/layout/WindowControls'
import ConfirmDialog from './components/ui/ConfirmDialog'
import { useAuth } from './context/AuthContext'
import { useData } from './context/DataContext'
import { useSettings } from './context/SettingsContext'
import { hasModule } from './lib/school'
import AbsenceView from './views/AbsenceView'
import EventsView from './views/EventsView'
import HomeworksView from './views/HomeworksView'
import LoginView from './views/LoginView'
import MarksView from './views/MarksView'
import MessagesView from './views/MessagesView'
import PaymentsView from './views/PaymentsView'
import SettingsView from './views/SettingsView'
import TimetableView from './views/TimetableView'
import TodayView from './views/TodayView'
import type { ViewId } from './types'

function OfflineBanner(): React.JSX.Element | null {
  const [online, setOnline] = useState(navigator.onLine)

  useEffect(() => {
    const on = (): void => setOnline(true)
    const off = (): void => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  if (online) return null
  return <div className="offline-banner">Nejste připojeni k internetu</div>
}

const LANDING_MODULES: Partial<Record<ViewId, string>> = {
  timetable: 'Timetable',
  marks: 'Marks',
  homeworks: 'Homeworks',
  messages: 'Komens',
  absence: 'Absence',
  events: 'Events'
}

function AuthenticatedApp(): React.JSX.Element {
  const { user, logout } = useAuth()
  const { unreadTotal, refreshUnread } = useData()
  const { settings } = useSettings()
  const initialView = (): ViewId => {
    const wanted = settings.landingView
    const module = LANDING_MODULES[wanted]
    if (module && !hasModule(user?.EnabledModules, module)) return 'today'
    return wanted
  }
  const [view, setView] = useState<ViewId>(initialView)
  const [confirmLogout, setConfirmLogout] = useState(false)

  useEffect(() => {
    void refreshUnread()
  }, [refreshUnread, view])

  const renderView = (): React.JSX.Element => {
    switch (view) {
      case 'today':
        return <TodayView onNavigate={setView} />
      case 'timetable':
        return <TimetableView />
      case 'marks':
        return <MarksView />
      case 'homeworks':
        return <HomeworksView />
      case 'messages':
        return <MessagesView />
      case 'absence':
        return <AbsenceView />
      case 'events':
        return <EventsView />
      case 'payments':
        return <PaymentsView />
      case 'settings':
        return <SettingsView />
    }
  }

  return (
    <div className="app-shell">
      <Sidebar
        current={view}
        onChange={setView}
        onLogout={() => setConfirmLogout(true)}
        unread={unreadTotal}
        user={user}
      />
      <main className="workspace">{renderView()}</main>
      {confirmLogout && (
        <ConfirmDialog
          title="Odhlásit se?"
          text="Aktuální relace se ukončí. Účet zůstane uložený pro příští přihlášení."
          confirmLabel="Odhlásit"
          onClose={() => setConfirmLogout(false)}
          onConfirm={() => {
            setConfirmLogout(false)
            void logout()
          }}
        />
      )}
    </div>
  )
}

export default function App(): React.JSX.Element {
  const { session, booting } = useAuth()

  return (
    <>
      <WindowControls />
      <OfflineBanner />
      {booting ? (
        <div className="boot">Načítání…</div>
      ) : session ? (
        <AuthenticatedApp />
      ) : (
        <LoginView />
      )}
    </>
  )
}
