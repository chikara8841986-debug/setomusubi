import { useAuth } from '../contexts/AuthContext'
import Schedule from './Schedule'

// ホーム: 事業所に参加していれば予定表、まだなら案内を出す
export default function Home() {
  const { current, membershipsReady, user } = useAuth()

  if (!membershipsReady) return <p className="text-slate-500" role="status">読み込み中…</p>

  if (!current) {
    return (
      <div className="card space-y-3">
        <h1 className="text-lg font-bold text-slate-800">まだ、どの事業所にも参加していません</h1>
        <p className="text-sm text-slate-600">
          事業所の管理者から届いた<strong>招待リンク</strong>（またはQRコード）を開くと、その事業所の従業員として使えるようになります。
        </p>
        <p className="text-xs text-slate-500">ログイン中: {user?.email}</p>
      </div>
    )
  }

  return <Schedule />
}
