import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { roleLabel } from '../lib/roles'

export default function Layout() {
  const { current, signOut } = useAuth()
  const navigate = useNavigate()

  const isAdmin = current?.role === 'admin'
  const nav = [
    { to: '/', label: '予定', end: true, show: !!current },
    { to: '/calendar', label: 'カレンダー', end: false, show: !!current },
    { to: '/customers', label: '利用者', end: false, show: !!current },
    { to: '/vehicles', label: '車両', end: false, show: isAdmin },
    { to: '/members', label: '従業員', end: false, show: isAdmin },
  ].filter((n) => n.show)

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-brand-800 bg-brand-700 text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="font-display text-xl font-black tracking-wide">ケアタク</p>
            {current && (
              <p className="truncate text-xs text-brand-100">
                {current.businessName}・{current.displayName}（{roleLabel(current.role)}）
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={async () => {
              await signOut()
              navigate('/login', { replace: true })
            }}
            className="shrink-0 rounded-lg px-3 py-2 text-sm text-brand-100 hover:bg-brand-600 hover:text-white"
          >
            ログアウト
          </button>
        </div>
        {nav.length > 1 && (
          <nav className="mx-auto flex max-w-3xl gap-1 px-2 pb-2" aria-label="メニュー">
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  `flex-auto whitespace-nowrap rounded-lg px-1.5 py-2 text-center text-[13px] font-semibold sm:flex-none sm:px-4 sm:text-sm ${
                    isActive ? 'bg-white text-brand-700' : 'text-brand-100 hover:bg-brand-600 hover:text-white'
                  }`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>
      <main className="mx-auto max-w-3xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
