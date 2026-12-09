import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from './contexts/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Join from './pages/Join'
import Home from './pages/Home'
import Members from './pages/Members'
import Forgot from './pages/Forgot'
import Reset from './pages/Reset'

const TITLES: Record<string, string> = {
  '/login': 'ログイン',
  '/join': '従業員として参加',
  '/members': '従業員',
  '/forgot': 'パスワードの再設定',
  '/reset': 'パスワードの再設定',
}

function TitleSync() {
  const { pathname } = useLocation()
  useEffect(() => {
    const t = Object.entries(TITLES).find(([p]) => pathname.startsWith(p))?.[1]
    document.title = t ? `${t} | ケアタク` : 'ケアタク'
  }, [pathname])
  return null
}

function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center text-slate-500" role="status">
      読み込み中…
    </div>
  )
}

/** ログインが必要な画面 */
function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Loading />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <>{children}</>
}

/** 管理者だけの画面 */
function RequireAdmin({ children }: { children: ReactNode }) {
  const { current, membershipsReady } = useAuth()
  if (!membershipsReady) return <Loading />
  if (current?.role !== 'admin') return <Navigate to="/" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <>
      <TitleSync />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/join/:token" element={<Join />} />
        <Route path="/forgot" element={<Forgot />} />
        <Route path="/reset" element={<Reset />} />
        <Route
          path="/"
          element={
            <RequireAuth>
              <Layout />
            </RequireAuth>
          }
        >
          <Route index element={<Home />} />
          <Route
            path="members"
            element={
              <RequireAdmin>
                <Members />
              </RequireAdmin>
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
