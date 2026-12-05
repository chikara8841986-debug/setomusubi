import { useState, useEffect } from 'react'
import { format, parseISO } from 'date-fns'
import { ja } from 'date-fns/locale'
import { supabase } from '../../lib/supabase'
import { useToast } from '../../contexts/ToastContext'
import type { Business } from '../../types/database'

const EQUIPMENT_MAP = [
  { key: 'has_wheelchair', label: '車椅子対応' },
  { key: 'has_reclining_wheelchair', label: 'リクライニング対応' },
  { key: 'has_stretcher', label: 'ストレッチャー対応' },
  { key: 'rental_wheelchair', label: '車椅子貸出' },
  { key: 'rental_reclining_wheelchair', label: 'リクライニング貸出' },
  { key: 'rental_stretcher', label: 'ストレッチャー貸出' },
  { key: 'has_female_caregiver', label: '女性介護者在籍' },
  { key: 'long_distance', label: '長距離対応' },
  { key: 'same_day', label: '当日対応' },
  { key: 'escort_in_hospital', label: '目的地での付き添い' },
  { key: 'medicine_pickup', label: '処方箋の提出・薬の受け取り' },
  { key: 'relay_consultation', label: '医師の診察内容の伝達' },
] as const

type ConfirmState = { id: string; action: 'approve' | 'reject' } | null

export default function AdminApprovals() {
  const { showToast } = useToast()
  const [businesses, setBusinesses] = useState<Business[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [tab, setTab] = useState<'pending' | 'approved'>('pending')
  const [processing, setProcessing] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [confirmState, setConfirmState] = useState<ConfirmState>(null)
  const [nameSearch, setNameSearch] = useState('')

  const fetchAll = async () => {
    setLoadError(false)
    const { data, error } = await supabase
      .from('businesses')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) { setLoadError(true); setLoading(false); return }
    setBusinesses(data ?? [])
    setLoading(false)
  }

  useEffect(() => { fetchAll() }, [])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmState(null)
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  const handleApprove = async (id: string) => {
    setProcessing(id)
    setConfirmState(null)
    const { error } = await supabase.from('businesses').update({ approved: true }).eq('id', id)
    if (error) {
      setProcessing(null)
      showToast('承認に失敗しました。再試行してください。', 'error')
      return
    }
    // 承認メールの送信失敗を黙殺せず、ユーザーに通知（DB承認は既に完了している点を明示）
    const { error: mailErr } = await supabase.functions.invoke('send-business-approved', {
      body: { business_id: id },
    })
    await fetchAll()
    setProcessing(null)
    if (mailErr) {
      showToast(`承認しましたが、通知メールの送信に失敗しました（${mailErr.message ?? 'unknown'}）。事業所に直接連絡が必要です。`, 'error')
    } else {
      showToast('事業所を承認し、通知メールを送信しました')
    }
  }

  const handleReject = async (id: string) => {
    setProcessing(id)
    setConfirmState(null)
    // admin-reject-business: メール通知 → businesses 削除 → profiles 削除 → auth.users 削除 を1コール
    const { data, error } = await supabase.functions.invoke('admin-reject-business', {
      body: { business_id: id },
    })
    if (error) {
      setProcessing(null)
      showToast(`却下処理に失敗しました: ${error.message ?? 'unknown'}`, 'error')
      return
    }
    await fetchAll()
    setProcessing(null)
    if (data?.warning) {
      showToast(`却下しました（${data.warning}）`, 'error')
    } else {
      showToast('事業所を却下・削除し、通知メールを送信しました', 'error')
    }
  }

  const pending = businesses.filter(b => !b.approved)
  const approved = businesses.filter(b => b.approved)
  const q = nameSearch.trim().toLowerCase()
  const baseList = tab === 'pending' ? pending : approved
  const list = q
    ? baseList.filter(b =>
        b.name.toLowerCase().includes(q) ||
        (b.address ?? '').toLowerCase().includes(q)
      )
    : baseList

  if (loading) return <div className="flex flex-col items-center justify-center py-16 gap-3"><span className="spinner" /><p className="text-sm text-slate-400">読み込み中...</p></div>
  if (loadError) return (
    <div className="card text-center py-10">
      <div className="text-3xl mb-2">😵</div><p className="text-slate-500 text-sm mb-3">データの取得に失敗しました</p>
      <button onClick={fetchAll} className="btn-secondary text-sm">再試行</button>
    </div>
  )

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-800 mb-1">事業所承認管理</h1>
      <p className="text-sm text-slate-600 mb-4 leading-relaxed">登録申請が届いた事業所を審査・承認します。承認すると利用者・MSWの検索結果に表示されるようになります。</p>

      <div className="flex gap-2 mb-4">
        {(['pending', 'approved'] as const).map(t => (
          <button
            key={t}
            onClick={() => { setTab(t); setNameSearch(''); setExpanded(null) }}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
              tab === t ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            {t === 'pending' ? '承認待ち' : '承認済み'}
            {t === 'pending' && pending.length > 0 && (
              <span className={`text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold ${
                tab === 'pending' ? 'bg-white text-teal-600' : 'bg-red-500 text-white'
              }`}>
                {pending.length}
              </span>
            )}
            {t === 'approved' && (
              <span className="text-xs opacity-60">({approved.length})</span>
            )}
          </button>
        ))}
      </div>

      {baseList.length > 2 && (
        <div className="mb-3 relative">
          <input
            type="text"
            className="input-base pr-8"
            placeholder="事業所名・住所で絞り込み..."
            value={nameSearch}
            onChange={e => setNameSearch(e.target.value)}
          />
          {nameSearch && (
            <button
              onClick={() => setNameSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 w-5 h-5 flex items-center justify-center" aria-label="閉じる"
            >×</button>
          )}
        </div>
      )}

      {list.length === 0 ? (
        <div className="card text-center py-8 text-slate-400 text-sm">
          {q ? (
            <>
              <p>「{q}」に一致する事業所がありません</p>
              <button onClick={() => setNameSearch('')} className="mt-2 text-xs text-teal-600 hover:underline">
                検索をクリア
              </button>
            </>
          ) : tab === 'pending' ? '承認待ちの事業所はありません' : '承認済みの事業所はありません'}
        </div>
      ) : (
        <div className="space-y-3">
          {list.map(biz => {
            const isExpanded = expanded === biz.id
            const features = EQUIPMENT_MAP.filter(e => biz[e.key as keyof Business])
            const hoursElapsed =
              (Date.now() - new Date(biz.created_at).getTime()) / (1000 * 60 * 60)
            const elapsedLabel = hoursElapsed < 1
              ? '〜1時間以内'
              : hoursElapsed < 24
              ? `${Math.floor(hoursElapsed)}時間経過`
              : `${Math.floor(hoursElapsed / 24)}日${Math.floor(hoursElapsed % 24)}時間経過`
            return (
              <div key={biz.id} className="card">
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="text-2xl font-bold text-slate-800">{biz.name}</h3>
                      {biz.approved
                        ? <span className="badge-green">承認済み</span>
                        : <span className="badge-red">承認待ち</span>
                      }
                      {!biz.approved && (
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                          hoursElapsed >= 12
                            ? 'bg-red-100 text-red-600'
                            : hoursElapsed >= 6
                            ? 'bg-orange-100 text-orange-600'
                            : hoursElapsed >= 3
                            ? 'bg-amber-100 text-amber-600'
                            : 'bg-slate-100 text-slate-500'
                        }`}>
                          {elapsedLabel}
                        </span>
                      )}
                    </div>
                    <p className="text-lg font-semibold text-slate-700 leading-relaxed">{biz.address ?? '住所未設定'} ／ {biz.phone ?? '電話番号未設定'}</p>
                    <p className="text-sm text-slate-500 mt-1">
                      登録: {format(parseISO(biz.created_at), 'yyyy/M/d HH:mm', { locale: ja })}
                    </p>
                  </div>

                  <div className="flex flex-col gap-1.5 flex-shrink-0">
                    {!biz.approved && confirmState?.id !== biz.id && (
                      <>
                        <button
                          onClick={() => setConfirmState({ id: biz.id, action: 'approve' })}
                          disabled={processing === biz.id}
                          className="btn-primary text-sm px-4 py-1.5 min-w-[60px]"
                        >
                          {processing === biz.id ? '...' : '承認'}
                        </button>
                        <button
                          onClick={() => setConfirmState({ id: biz.id, action: 'reject' })}
                          disabled={processing === biz.id}
                          className="btn-danger text-sm px-4 py-1.5 min-w-[60px]"
                        >
                          却下
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => setExpanded(isExpanded ? null : biz.id)}
                      className="text-sm font-semibold text-teal-700 hover:underline text-center"
                    >
                      {isExpanded ? '閉じる' : '詳細'}
                    </button>
                  </div>
                </div>

                {/* Inline confirmation */}
                {confirmState?.id === biz.id && (
                  <div className={`mt-3 pt-3 border-t rounded-xl p-3 ${
                    confirmState.action === 'reject'
                      ? 'bg-red-50 border-red-200'
                      : 'bg-teal-50 border-teal-200'
                  }`}>
                    <p className={`text-sm font-medium text-center mb-2 ${
                      confirmState.action === 'reject' ? 'text-red-700' : 'text-teal-700'
                    }`}>
                      {confirmState.action === 'approve'
                        ? 'この事業所を承認しますか？'
                        : '却下・削除します。この操作は取り消せません。'}
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setConfirmState(null)}
                        className="btn-secondary flex-1 text-sm"
                      >
                        キャンセル
                      </button>
                      <button
                        onClick={() => confirmState.action === 'approve' ? handleApprove(biz.id) : handleReject(biz.id)}
                        disabled={processing === biz.id}
                        className={`flex-1 text-sm px-4 py-2 rounded-xl font-semibold text-white disabled:opacity-50 transition-colors ${
                          confirmState.action === 'reject'
                            ? 'bg-red-600 hover:bg-red-700'
                            : 'bg-teal-600 hover:bg-teal-700'
                        }`}
                      >
                        {processing === biz.id ? '処理中...' : confirmState.action === 'approve' ? '承認する' : '却下する'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Expanded details */}
                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-slate-100 space-y-2 text-base text-slate-600">
                    {biz.service_areas?.length > 0 && (
                      <div>
                        <span className="font-medium text-slate-700">対応エリア: </span>
                        <span>{biz.service_areas.join('・')}</span>
                      </div>
                    )}
                    {features.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {features.map(f => (
                          <span key={f.key} className="badge-blue">{f.label}</span>
                        ))}
                      </div>
                    )}
                    {biz.business_hours_start && (
                      <div>
                        <span className="font-medium text-slate-700">営業時間: </span>
                        <span>{biz.business_hours_start.slice(0,5)}〜{biz.business_hours_end?.slice(0,5)}</span>
                      </div>
                    )}
                    {biz.cancel_phone && (
                      <div>
                        <span className="font-medium text-slate-700">キャンセル連絡先: </span>
                        <a href={`tel:${biz.cancel_phone}`} className="text-xl font-bold text-teal-700">{biz.cancel_phone}</a>
                      </div>
                    )}
                    {biz.pricing && (
                      <div>
                        <span className="font-medium text-slate-700">料金: </span>
                        <span>{biz.pricing}</span>
                      </div>
                    )}
                    {biz.qualifications && (
                      <div>
                        <span className="font-medium text-slate-700">資格・特徴: </span>
                        <span>{biz.qualifications}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}


