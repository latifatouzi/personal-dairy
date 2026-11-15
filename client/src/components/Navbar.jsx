import { NavLink } from 'react-router-dom'
import {
  House,
  BookHeart,
  Smile,
  Images,
  CalendarDays,
  Mail,
  Star,
  Settings,
} from 'lucide-react'

const links = [
  { to: '/', label: 'My Corner', icon: House },
  { to: '/diary', label: 'My Diary', icon: BookHeart },
  { to: '/moods', label: 'Moods', icon: Smile },
  { to: '/memories', label: 'Memory Box', icon: Images },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/letters', label: 'Letters', icon: Mail },
  { to: '/stats', label: 'My Numbers', icon: Star },
  { to: '/settings', label: 'Settings', icon: Settings },
]

function Navbar() {
  return (
    <nav className="navbar">
      <div className="navbar-logo">
        <span className="navbar-logo-title">Life Archive 🎀</span>
        <span className="handwritten navbar-logo-sub">my little diary</span>
      </div>

      <ul className="navbar-list">
        {links.map((link) => {
          const Icon = link.icon
          return (
            <li key={link.to}>
              <NavLink
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  isActive ? 'navbar-link active' : 'navbar-link'
                }
              >
                <Icon size={20} />
                <span>{link.label}</span>
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export default Navbar