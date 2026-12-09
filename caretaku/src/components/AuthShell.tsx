import type { ReactNode } from 'react'

// ログイン・招待・パスワード再設定の画面に共通の背景（海の見える写真をぼかして敷く）
export default function AuthShell({ children, subtitle }: { children: ReactNode; subtitle?: string }) {
  return (
    <div
      className="relative flex min-h-screen items-start justify-center px-4 py-10 sm:items-center"
      style={{ backgroundImage: "url('/login-bg.jpg')", backgroundSize: 'cover', backgroundPosition: 'center' }}
    >
      <div className="absolute inset-0 bg-white/20 backdrop-blur-sm" aria-hidden="true" />
      <div className="relative z-10 w-full max-w-sm">
        <div className="mb-6 text-center">
          <p className="font-display text-4xl font-black tracking-wide text-brand-800 drop-shadow-sm">ケアタク</p>
          {subtitle && <p className="mt-2 text-sm text-slate-700">{subtitle}</p>}
        </div>
        {children}
      </div>
    </div>
  )
}
