import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { lazy, Suspense, useEffect, type ComponentType } from 'react'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ToastProvider } from './contexts/ToastContext'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import { ErrorBoundary } from './components/ErrorBoundary'

// デプロイ直後はチャンクのハッシュが変わり、ページを開いたままの利用者は
// 古い import() が404になる(ChunkLoadError)。1度だけ自動リロードして復帰させる。
const RELOAD_FLAG_KEY = 'chunk-retry-reloaded'

function lazyWithRetry<T extends { default: ComponentType<unknown> }>(factory: () => Promise<T>) {
  return lazy(async () => {
    try {
      const module = await factory()
      sessionStorage.removeItem(RELOAD_FLAG_KEY)
      return module
    } catch (error) {
      if (!sessionStorage.getItem(RELOAD_FLAG_KEY)) {
        sessionStorage.setItem(RELOAD_FLAG_KEY, '1')
        window.location.reload()
        // リロードでページ遷移するため、この場では解決しないPromiseを返して待機する
        return new Promise<T>(() => {})
      }
      throw error
    }
  })
}

const PAGE_TITLES: Record<string, string> = {
  '/terms':                 '利用規約',
  '/privacy':               'プライバシーポリシー',
  '/business/calendar':     'カレンダー',
  '/business/reservations': '予約管理',
  '/business/introduction': '紹介・PR',
  '/business/profile':      'プロフィール設定',
  '/business/billing':      'ご請求・プラン管理',
  '/msw/search':            '予約する',
  '/msw/reservations':      '予約履歴',
  '/msw/businesses':        '事業所一覧',
  '/msw/favorites':         'お気に入り',
  '/msw/contacts':          '担当者管理',
  '/msw/profile':           '病院・施設の情報',
  '/admin/approvals':       '事業所承認',
  '/admin/reservations':    '予約一覧',
  '/admin/stats':           '統計ダッシュボード',
  '/admin/billing':         '課金管理',
  '/admin/inquiries':       'お問い合わせ一覧',
  '/contact':               'お問い合わせ',
  '/login':                 'ログイン',
  '/business/login':        '事業者ログイン',
  '/register/business':     '事業所登録',
  '/register/msw':          '病院・施設の職員登録',
  '/register/personal':     '新規登録',
  '/my/search':              '事業所を探す',
  '/my/reservations':        '予約一覧',
  '/my/profile':              'マイページ',
  '/auth/forgot-password':  'パスワードを忘れた方',
  '/auth/reset-password':   'パスワード再設定',
  '/manual':                        '使い方ガイド',
  '/demo-guide':                    'デモガイド',
  '/demo/msw/search':               'デモ：予約する',
  '/demo/msw/reservations':         'デモ：予約履歴',
  '/demo/msw/businesses':           'デモ：事業所一覧',
  '/demo/business/calendar':        'デモ：カレンダー',
  '/demo/business/reservations':    'デモ：予約管理',
  '/demo/business/profile':         'デモ：プロフィール',
  '/demo/business/billing':         'デモ：料金・契約',
  '/demo/business/register':        'デモ：事業所登録の流れ',
  '/demo/admin/approvals':          'デモ：事業所承認管理',
  '/demo/admin/billing':            'デモ：課金管理',
  '/demo':                          'デモ',
  '/start':                         'はじめての方へ',
  '/register':                      '新規登録',
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
    const title = Object.entries(PAGE_TITLES).find(([path]) => pathname.startsWith(path))?.[1]
    document.title = title ? `${title} | せとむすび` : 'せとむすび'
  }, [pathname])
  return null
}

// Auth pages (静的 import: 初回アクセス時に必要)
import Login from './pages/auth/Login'
import BusinessLogin from './pages/auth/BusinessLogin'
import BusinessRegister from './pages/auth/BusinessRegister'
import MswRegister from './pages/auth/MswRegister'
import PersonalRegister from './pages/auth/PersonalRegister'
import ForgotPassword from './pages/auth/ForgotPassword'
import ResetPassword from './pages/auth/ResetPassword'

// Business pages (lazy)
const BusinessCalendar     = lazyWithRetry(() => import('./pages/business/Calendar'))
const BusinessProfile      = lazyWithRetry(() => import('./pages/business/Profile'))
const BusinessReservations = lazyWithRetry(() => import('./pages/business/Reservations'))
const BusinessIntroduction = lazyWithRetry(() => import('./pages/business/Introduction'))
const BusinessBilling      = lazyWithRetry(() => import('./pages/business/Billing'))

// MSW pages (lazy)
const MswSearch      = lazyWithRetry(() => import('./pages/msw/Search'))
const MswReservations = lazyWithRetry(() => import('./pages/msw/Reservations'))
const MswContacts    = lazyWithRetry(() => import('./pages/msw/Contacts'))
const MswFavorites   = lazyWithRetry(() => import('./pages/msw/Favorites'))
const MswBusinesses  = lazyWithRetry(() => import('./pages/msw/Businesses'))
const HospitalProfile = lazyWithRetry(() => import('./pages/msw/HospitalProfile'))

// Personal (general user) pages (lazy)
const PersonalSearch       = lazyWithRetry(() => import('./pages/my/Search'))
const PersonalReservations = lazyWithRetry(() => import('./pages/my/Reservations'))
const PersonalProfile      = lazyWithRetry(() => import('./pages/my/Profile'))

// Admin pages (lazy)
const AdminApprovals    = lazyWithRetry(() => import('./pages/admin/Approvals'))
const AdminReservations = lazyWithRetry(() => import('./pages/admin/Reservations'))
const AdminStats        = lazyWithRetry(() => import('./pages/admin/Stats'))
const AdminBilling      = lazyWithRetry(() => import('./pages/admin/BillingAdmin'))
const AdminInquiries    = lazyWithRetry(() => import('./pages/admin/Inquiries'))

// Other pages
const NotFound = lazyWithRetry(() => import('./pages/NotFound'))
const Manual = lazyWithRetry(() => import('./pages/Manual'))
const DemoGuide = lazyWithRetry(() => import('./pages/DemoGuide'))
const Terms = lazyWithRetry(() => import('./pages/Terms'))
const PrivacyPolicy = lazyWithRetry(() => import('./pages/PrivacyPolicy'))
const Contact = lazyWithRetry(() => import('./pages/Contact'))
const Start = lazyWithRetry(() => import('./pages/Start'))
const RegisterChoice = lazyWithRetry(() => import('./pages/auth/RegisterChoice'))

// Demo pages
const DemoIndex = lazyWithRetry(() => import('./pages/demo/DemoIndex'))
const DemoMswSearch = lazyWithRetry(() => import('./pages/demo/DemoMswSearch'))
const DemoMswReservations = lazyWithRetry(() => import('./pages/demo/DemoMswReservations'))
const DemoMswBusinesses = lazyWithRetry(() => import('./pages/demo/DemoMswBusinesses'))
const DemoBusinessCalendar = lazyWithRetry(() => import('./pages/demo/DemoBusinessCalendar'))
const DemoBusinessReservations = lazyWithRetry(() => import('./pages/demo/DemoBusinessReservations'))
const DemoBusinessProfile = lazyWithRetry(() => import('./pages/demo/DemoBusinessProfile'))
const DemoBusinessBilling = lazyWithRetry(() => import('./pages/demo/DemoBusinessBilling'))
const DemoBusinessRegister = lazyWithRetry(() => import('./pages/demo/DemoBusinessRegister'))
const DemoAdminApprovals = lazyWithRetry(() => import('./pages/demo/DemoAdminApprovals'))
const DemoAdminBilling = lazyWithRetry(() => import('./pages/demo/DemoAdminBilling'))

const Loader = () => (
  <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-slate-400">
    <span className="spinner" />
    <span className="text-sm">読み込み中...</span>
  </div>
)

function RootRedirect() {
  const { user, role, loading } = useAuth()
  if (loading) return <Loader />
  // ログインしていない人（チラシのQRから来た人など）には、まず「はじめての方へ」を見せる
  if (!user) return <Navigate to="/start" replace />
  if (role === 'business') return <Navigate to="/business/calendar" replace />
  if (role === 'msw') return <Navigate to="/msw/search" replace />
  if (role === 'admin') return <Navigate to="/admin/approvals" replace />
  if (role === 'personal') return <Navigate to="/my/search" replace />
  return <Navigate to="/login" replace />
}

function AppRoutes() {
  return (
    <Suspense fallback={<Loader />}>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/start" element={<Start />} />
        <Route path="/login" element={<Login />} />
        <Route path="/business/login" element={<BusinessLogin />} />
        <Route path="/auth/forgot-password" element={<ForgotPassword />} />
        <Route path="/auth/reset-password" element={<ResetPassword />} />
        <Route path="/register" element={<RegisterChoice />} />
        <Route path="/register/business" element={<BusinessRegister />} />
        <Route path="/register/msw" element={<MswRegister />} />
        <Route path="/register/personal" element={<PersonalRegister />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/contact" element={<Contact />} />

        {/* Business routes */}
        <Route path="/business/*" element={
          <ProtectedRoute allowedRoles={['business']}>
            <Layout>
              <Routes>
                <Route path="calendar"      element={<BusinessCalendar />} />
                <Route path="profile"       element={<BusinessProfile />} />
                <Route path="reservations"  element={<BusinessReservations />} />
                <Route path="introduction"  element={<BusinessIntroduction />} />
                <Route path="billing"       element={<BusinessBilling />} />
                <Route path="*"             element={<Navigate to="calendar" replace />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        } />

        {/* MSW routes */}
        <Route path="/msw/*" element={
          <ProtectedRoute allowedRoles={['msw']}>
            <Layout>
              <Routes>
                <Route path="search"       element={<MswSearch />} />
                <Route path="reservations" element={<MswReservations />} />
                <Route path="favorites"    element={<MswFavorites />} />
                <Route path="businesses"   element={<MswBusinesses />} />
                <Route path="contacts"     element={<MswContacts />} />
                <Route path="profile"      element={<HospitalProfile />} />
                <Route path="*"            element={<Navigate to="search" replace />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        } />

        {/* Personal (general user) routes */}
        <Route path="/my/*" element={
          <ProtectedRoute allowedRoles={['personal']}>
            <Layout>
              <Routes>
                <Route path="search"       element={<PersonalSearch />} />
                <Route path="reservations" element={<PersonalReservations />} />
                <Route path="profile"      element={<PersonalProfile />} />
                <Route path="*"            element={<Navigate to="search" replace />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        } />

        {/* Admin routes */}
        <Route path="/admin/*" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <Layout>
              <Routes>
                <Route path="approvals"    element={<AdminApprovals />} />
                <Route path="reservations" element={<AdminReservations />} />
                <Route path="stats"        element={<AdminStats />} />
                <Route path="billing"      element={<AdminBilling />} />
                <Route path="inquiries"    element={<AdminInquiries />} />
                <Route path="*"            element={<Navigate to="approvals" replace />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        } />

        {/* Manual (no auth required) */}
        <Route path="/manual" element={<Manual />} />
        <Route path="/demo-guide" element={<DemoGuide />} />

        {/* Demo routes (no auth required) */}
        <Route path="/demo" element={<DemoIndex />} />
        <Route path="/demo/msw/search"       element={<DemoMswSearch />} />
        <Route path="/demo/msw/reservations" element={<DemoMswReservations />} />
        <Route path="/demo/msw/businesses"   element={<DemoMswBusinesses />} />
        <Route path="/demo/business/calendar"     element={<DemoBusinessCalendar />} />
        <Route path="/demo/business/reservations" element={<DemoBusinessReservations />} />
        <Route path="/demo/business/profile"      element={<DemoBusinessProfile />} />
        <Route path="/demo/business/billing"      element={<DemoBusinessBilling />} />
        <Route path="/demo/business/register"     element={<DemoBusinessRegister />} />
        <Route path="/demo/admin/approvals"       element={<DemoAdminApprovals />} />
        <Route path="/demo/admin/billing"         element={<DemoAdminBilling />} />
        <Route path="/demo/*"                element={<Navigate to="/demo" replace />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <ToastProvider>
            <ErrorBoundary>
              <AppRoutes />
            </ErrorBoundary>
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}
