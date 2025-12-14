import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCalendarAlt, faBookOpen, faSignOutAlt, faCalendarCheck, faWallet, faEnvelope, faPencilAlt, faShieldAlt, faUser, faUserClock } from '@fortawesome/free-solid-svg-icons'
import logo from '../assets/logo_with_text.svg'
import './Sidebar.css'

interface SidebarProps {
  currentView: 'timetable' | 'marks' | 'events' | 'payments' | 'komens' | 'homeworks' | 'gdpr' | 'profile' | 'absence'
  onViewChange: (view: 'timetable' | 'marks' | 'events' | 'payments' | 'komens' | 'homeworks' | 'gdpr' | 'profile' | 'absence') => void
  onLogout: () => void
}

export default function Sidebar({ currentView, onViewChange, onLogout }: SidebarProps): React.JSX.Element {
  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        <img src={logo} alt="Bakaláři" className="sidebar-logo-img" />
      </div>
      
      <div className="sidebar-menu">
        <button 
          className={`sidebar-item ${currentView === 'timetable' ? 'active' : ''}`}
          onClick={() => onViewChange('timetable')}
        >
          <span className="icon"><FontAwesomeIcon icon={faCalendarAlt} /></span>
          Timetable
        </button>
        <button 
          className={`sidebar-item ${currentView === 'absence' ? 'active' : ''}`}
          onClick={() => onViewChange('absence')}
        >
          <span className="icon"><FontAwesomeIcon icon={faUserClock} /></span>
          Absence
        </button>
        <button 
          className={`sidebar-item ${currentView === 'homeworks' ? 'active' : ''}`}
          onClick={() => onViewChange('homeworks')}
        >
          <span className="icon"><FontAwesomeIcon icon={faPencilAlt} /></span>
          Homeworks
        </button>
        <button 
          className={`sidebar-item ${currentView === 'events' ? 'active' : ''}`}
          onClick={() => onViewChange('events')}
        >
          <span className="icon"><FontAwesomeIcon icon={faCalendarCheck} /></span>
          Events
        </button>
        <button 
          className={`sidebar-item ${currentView === 'marks' ? 'active' : ''}`}
          onClick={() => onViewChange('marks')}
        >
          <span className="icon"><FontAwesomeIcon icon={faBookOpen} /></span>
          Marks
        </button>
        <button 
          className={`sidebar-item ${currentView === 'payments' ? 'active' : ''}`}
          onClick={() => onViewChange('payments')}
        >
          <span className="icon"><FontAwesomeIcon icon={faWallet} /></span>
          Payments
        </button>
        <button 
          className={`sidebar-item ${currentView === 'komens' ? 'active' : ''}`}
          onClick={() => onViewChange('komens')}
        >
          <span className="icon"><FontAwesomeIcon icon={faEnvelope} /></span>
          Messages
        </button>
        <button 
          className={`sidebar-item ${currentView === 'gdpr' ? 'active' : ''}`}
          onClick={() => onViewChange('gdpr')}
        >
          <span className="icon"><FontAwesomeIcon icon={faShieldAlt} /></span>
          GDPR
        </button>
        <button 
          className={`sidebar-item ${currentView === 'profile' ? 'active' : ''}`}
          onClick={() => onViewChange('profile')}
        >
          <span className="icon"><FontAwesomeIcon icon={faUser} /></span>
          Profile
        </button>
      </div>

      <div className="sidebar-footer">
        <button className="sidebar-logout" onClick={onLogout}>
          <span className="icon"><FontAwesomeIcon icon={faSignOutAlt} /></span>
          Logout
        </button>
      </div>
    </div>
  )
}