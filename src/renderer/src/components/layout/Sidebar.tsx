import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faBookOpen,
  faCalendarAlt,
  faCalendarCheck,
  faEnvelope,
  faHouse,
  faPencilAlt,
  faRightFromBracket,
  faSliders,
  faUserClock,
  faWallet
} from '@fortawesome/free-solid-svg-icons'
import logo from '../../assets/logo_with_text.svg'
import { hasModule } from '../../lib/school'
import type { UserInfo, ViewId } from '../../types'

interface SidebarProps {
  current: ViewId
  onChange: (view: ViewId) => void
  onLogout: () => void
  unread: number
  user: UserInfo | null
}

const daily: Array<{ id: ViewId; label: string; icon: typeof faHouse; module?: string }> = [
  { id: 'today', label: 'Dnes', icon: faHouse },
  { id: 'timetable', label: 'Rozvrh', icon: faCalendarAlt, module: 'Timetable' },
  { id: 'marks', label: 'Známky', icon: faBookOpen, module: 'Marks' },
  { id: 'homeworks', label: 'Úkoly', icon: faPencilAlt, module: 'Homeworks' },
  { id: 'messages', label: 'Zprávy', icon: faEnvelope, module: 'Komens' }
]

const occasional: Array<{ id: ViewId; label: string; icon: typeof faHouse; module?: string }> = [
  { id: 'absence', label: 'Absence', icon: faUserClock, module: 'Absence' },
  { id: 'events', label: 'Akce', icon: faCalendarCheck, module: 'Events' },
  { id: 'payments', label: 'Fond', icon: faWallet }
]

export default function Sidebar({
  current,
  onChange,
  onLogout,
  unread,
  user
}: SidebarProps): React.JSX.Element {
  const modules = user?.EnabledModules

  const renderItem = (item: (typeof daily)[number]): React.JSX.Element | null => {
    if (item.module && !hasModule(modules, item.module)) return null
    return (
      <button
        key={item.id}
        className={`nav-item ${current === item.id ? 'active' : ''}`}
        onClick={() => onChange(item.id)}
      >
        <span className="icon">
          <FontAwesomeIcon icon={item.icon} />
        </span>
        <span>{item.label}</span>
        {item.id === 'messages' && unread > 0 && <span className="badge">{unread}</span>}
      </button>
    )
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <img src={logo} alt="Bakaláři" />
      </div>
      <nav className="sidebar-nav">
        {daily.map(renderItem)}
        <div className="sidebar-section">Další</div>
        {occasional.map(renderItem)}
      </nav>
      <div className="sidebar-footer">
        <button
          className={`nav-item ${current === 'settings' ? 'active' : ''}`}
          onClick={() => onChange('settings')}
        >
          <span className="icon">
            <FontAwesomeIcon icon={faSliders} />
          </span>
          <span>Nastavení</span>
        </button>
        <button className="nav-item" onClick={onLogout}>
          <span className="icon">
            <FontAwesomeIcon icon={faRightFromBracket} />
          </span>
          <span>Odhlásit</span>
        </button>
      </div>
    </aside>
  )
}
