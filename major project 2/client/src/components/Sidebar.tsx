import { NavLink } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  LayoutDashboard,
  FileText,
  TrendingUp,
  CreditCard,
  User,
  PlusCircle,
  Users,
  Landmark,
} from 'lucide-react'

const Sidebar = () => {
  const { user } = useAuth()

  const navItems = [
    { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/contracts', icon: FileText, label: 'Contracts' },
    ...(user?.role === 'FARMER'
      ? [{ path: '/contracts/new', icon: PlusCircle, label: 'Create Contract' }]
      : []),
    { path: '/market-prices', icon: TrendingUp, label: 'Market Prices' },
    { path: '/gov-market-prices', icon: Landmark, label: 'Govt. Mandi Prices' },
    { path: '/transactions', icon: CreditCard, label: 'Transactions' },
    ...(user?.role === 'ADMIN'
      ? [{ path: '/users', icon: Users, label: 'Users' }]
      : []),
    { path: '/profile', icon: User, label: 'Profile' },
  ]

  return (
    <aside className="w-64 bg-white shadow-lg border-r border-gray-200">
      <nav className="p-4">
        <ul className="space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-primary-50 text-primary-700 font-medium'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`
                  }
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </NavLink>
              </li>
            )
          })}
        </ul>
      </nav>
    </aside>
  )
}

export default Sidebar