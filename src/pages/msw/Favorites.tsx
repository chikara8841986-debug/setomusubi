import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { jstTodayStr, jstHour, jstDateOffsetStr } from '../../lib/jst'
import type { Business } from '../../types/database'

type FavoriteWithBusiness = { id: string; business_id: string; businesses: Business }

const EQUIPMENT_LABELS: Record<string, string> = {
  has_wheelchair: '車椅子',
  has_reclining_wheelchair: 'リクライニング',
  has_stretcher: 'ストレッチャー',
  rental_wheelchair: '車椅子貸出',
  rental_reclining_wheelchair: 'リクライニング貸出',
  rental_stretcher: 'ストレッチャー貸出',
  has_female_caregiver: '女性介護者',
  long_distance: '長距離対応',
  same_day: '当日対応',
  escort_in_hospital: '目的地での付き添い',
  medicine_pickup: '薬の受け取り',
  relay_consultation: '診察内容の伝達',
}

const DAY_LABELS = ['日', '月', '火', '水', '木', '金', '土']

function closedDaysText(days: number[]): string {
  if (!days?.length) return ''
  return '定休: ' + days.sort((a, b) => a - b).map(d => DAY_LABELS[d]).join('・')
}

function mapsUrl(address: string) {
  return `https://maps.google.com/maps?q=${encodeURIComponent(address)}`
}

export default function MswFavorites() {
  const { hospitalId } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [favorites, setFavorites] = useState<FavoriteWithBusiness[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [removingId, setRemovingId] = useState<string | null>(null)
  const [removeConfirmId, setRemoveConfirmId] = useState<string | null>(null)
  const [preview, setPreview] = useState<Business | null>(null)
  const [availCheck, setAvailCheck] = useState(false)
  const [availDate, setAvailDate] = useState(jstTodayStr)
  const [availStart, setAvailStart] = useState(() => {
    const h = jstHour()
    const next = h < 9 ? 9 : h >= 17 ? 9 : h + 1
    return `${String(next).padStart(2, '0')}:00`
  })
  const [availEnd, setAvailEnd] = useState(() => {
    const h = jstHour()
    const next = h < 9 ? 12 : h >= 17 ? 12 : Math.min(h + 3, 20)
    return `${String(next).padStart(2, '0')}:00`
  })
  const [availMap, setAvailMap] = useState<Record<string, boolean>>({})
  const [availTimeError, setAvailTimeError] = useState('')

  const fetchFavorites = async () => {
    if (!hospitalId) return
    setLoadError(false)
    const { data, error } = await supabase
      .from('favorites')
      .select('id, business_id, businesses(*)')
      .eq('hospital_id', hospitalId)
      .order('created_at', { ascending: false })
    if (error) { setLoadError(true); setLoading(false); return }
    setFavorites((data as unknown as FavoriteWithBusiness[]) ?? [])
    setLoading(false)
  }

  useEffect(() => { fetchFavorites() }, [hospitalId])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setPreview(null) }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  const checkAvailability = async () => {
    const ids = favorites.map(f => f.business_id)
    if (!ids.length) return
    if (availStart >= availEnd) {
      setAvailTimeError('終了時間は開始時間より後にしてください')
      setAvailMap({})
      return
    }
    setAvailTimeError('')
    const { data, error } = await supabase
      .from('availability_slots')
      .select('business_id')
      .in('business_id', ids)
      .eq('date', availDate)
      .eq('is_available', true)
      .lte('start_time', availStart)
      .gte('end_time', availEnd)
    if (error) {
      setAvailTimeError('空き確認に失敗しました。再試行してください。')
      setAvailMap({})
      return
    }
    const map: Record<string, boolean> = {}
    for (const row of data ?? []) map[row.business_id] = true
    setAvailMap(map)
  }

  useEffect(() => {
    if (!availCheck) { setAvailMap({}); setAvailTimeError(''); return }
    checkAvailability()
  }, [availCheck, availDate, availStart, availEnd, favorites.length])

  const handleRemove = async (favoriteId: string) => {
    setRemoveConfirmId(null)
    setRemovingId(favoriteId)
    const { error } = await supabase.from('favorites').delete().eq('id', favoriteId)
    if (error) {
      showToast('削除に失敗しました。再試行してください。', 'error')
      setRemovingId(null)
      return
    }
    setFavorites(prev => prev.filter(f => f.id !== favoriteId))
    if (preview && favorites.find(f => f.id === favoriteId)?.businesses.id === preview.id) {
      setPreview(null)
    }
    setRemovingId(null)
  }

  const todayDow = new Date().getDay()

  if (loading) return <div className="flex flex-col items-center justify-center py-16 gap-3"><span className="spinner" /><p className="text-sm text-slate-400">読み込み中...</p></div>
  if (loadError) return (
    <div className="card text-center py-10">
      <div className="text-3xl mb-2">😵</div><p className="text-slate-500 text-sm mb-3">データの取得に失敗しました</p>
      <button onClick={fetchFavorites} className="btn-secondary text-sm">再試行</button>
    </div>
  )

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-xl font-bold text-slate-800">お気に入り事業所</h1>
        {favorites.length > 0 && (
          <button
            onClick={() => setAvailCheck(v => !v)}
            className={`text-sm px-3 py-1.5 rounded-lg border font-medium transition-colors ${
              availCheck
                ? 'bg-teal-600 text-white border-teal-600'
                : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300'
            }`}
          >
            {availCheck ? '✓ 空き確認中' : '空き確認'}
          </button>
        )}
      </div>
      <p className="text-xs text-slate-400 mb-3">よく使う事業所を登録しておくと検索結果で目印になります。「空き確認」ボタンで日時を指定して空き枠をまとめて確認できます。</p>

      {availCheck && (
        <div className="mb-4 bg-teal-50 border border-teal-200 rounded-xl p-3 space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <input
              type="date"
              className="input-base w-auto text-sm"
              value={availDate}
              min={jstTodayStr()}
              onChange={e => setAvailDate(e.target.value)}
            />
            <button onClick={() => setAvailDate(jstTodayStr())} className={`text-xs px-2 py-1 rounded-lg border transition-colors ${availDate === jstTodayStr() ? 'bg-teal-600 text-white border-teal-600' : 'bg-white border-teal-300 text-teal-600 hover:bg-teal-50'}`}>今日</button>
            <button onClick={() => setAvailDate(jstDateOffsetStr(1))} className={`text-xs px-2 py-1 rounded-lg border transition-colors ${availDate === jstDateOffsetStr(1) ? 'bg-teal-600 text-white border-teal-600' : 'bg-white border-teal-300 text-teal-600 hover:bg-teal-50'}`}>明日</button>
          </div>
          <div className="flex items-center gap-2">
            <input type="time" className="input-base w-auto text-sm" value={availStart} onChange={e => setAvailStart(e.target.value)} />
            <span className="text-sm text-slate-500">〜</span>
            <input type="time" className="input-base w-auto text-sm" value={availEnd} onChange={e => setAvailEnd(e.target.value)} />
          </div>
          {availTimeError && <p className="text-xs text-red-500 font-medium text-center">{availTimeError}</p>}
          {!availTimeError && Object.keys(availMap).length > 0 && (
            <p className="text-xs text-teal-700 font-medium text-center">
              {Object.values(availMap).filter(Boolean).length}件 / {favorites.length}件に空きがあります
            </p>
          )}
        </div>
      )}

      {favorites.length === 0 ? (
        <div className="card text-center py-12">
          <div className="text-5xl mb-3">⭐</div>
          <p className="text-slate-600 text-sm font-medium mb-1">お気に入りがまだありません</p>
          <p className="text-slate-400 text-xs mb-5">事業所一覧の ☆ からお気に入り登録できます</p>
          <button onClick={() => navigate('/msw/businesses')} className="btn-primary text-sm">
            事業所一覧を見る
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {[...favorites]
            .sort((a, b) => {
              if (!availCheck) return 0
              const aAvail = availMap[a.business_id] ?? false
              const bAvail = availMap[b.business_id] ?? false
              return aAvail === bAvail ? 0 : aAvail ? -1 : 1
            })
            .map(({ id, business_id, businesses: biz }) => (
            <div key={id} className="card">
              <div className="flex items-start gap-3">
                {/* Profile image */}
                {biz.profile_image_url ? (
                  <img
                    src={biz.profile_image_url}
                    alt={biz.name}
                    className="w-14 h-14 rounded-xl object-cover flex-shrink-0 border border-slate-100"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-teal-100 flex items-center justify-center flex-shrink-0 text-teal-400 text-xl">
                    🚐
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1 flex-wrap">
                        <h3 className="font-semibold text-slate-800 flex items-center gap-1">
                          <span>⭐</span>
                          <button
                            onClick={() => setPreview(biz)}
                            className="hover:text-teal-700 hover:underline text-left leading-snug"
                          >{biz.name}</button>
                        </h3>
                        {availCheck && (
                          availMap[business_id]
                            ? <span className="text-[10px] font-bold text-teal-700 bg-teal-50 border border-teal-300 px-1.5 py-0.5 rounded-full">空きあり</span>
                            : <span className="text-[10px] font-bold text-slate-400 bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded-full">空きなし</span>
                        )}
                        {biz.closed_days?.includes(todayDow) && (
                          <span className="text-[10px] bg-amber-100 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded-full font-medium">本日定休</span>
                        )}
                        {biz.closed_days?.length > 0 && !biz.closed_days.includes(todayDow) && (
                          <span className="text-[10px] text-slate-400 bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded-full">
                            {closedDaysText(biz.closed_days)}
                          </span>
                        )}
                      </div>
                      {biz.address && (
                        <a
                          href={mapsUrl(biz.address)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-teal-700 hover:underline mt-0.5 inline-block"
                        >
                          📍 {biz.address}
                        </a>
                      )}
                    </div>
                    {removeConfirmId === id ? (
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button onClick={() => setRemoveConfirmId(null)} className="text-xs text-slate-400 hover:text-slate-600">戻る</button>
                        <button
                          onClick={() => handleRemove(id)}
                          disabled={removingId === id}
                          className="text-xs text-white bg-red-500 hover:bg-red-600 px-2 py-0.5 rounded-lg font-medium"
                        >{removingId === id ? '...' : '確定'}</button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setRemoveConfirmId(id)}
                        disabled={removingId === id}
                        className="text-xs text-slate-300 hover:text-red-400 flex-shrink-0 transition-colors pt-0.5"
                      >
                        {removingId === id ? '...' : '削除'}
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1 mt-2">
                    {(Object.keys(EQUIPMENT_LABELS) as (keyof Business)[]).map(key =>
                      biz[key] ? (
                        <span key={key} className="badge-blue">{EQUIPMENT_LABELS[key]}</span>
                      ) : null
                    )}
                  </div>

                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    {biz.cancel_phone && (
                      <a
                        href={`tel:${biz.cancel_phone}`}
                        className="btn-secondary text-xs px-3 py-1.5"
                      >
                        📞 {biz.cancel_phone}
                      </a>
                    )}
                    {availCheck && availMap[business_id] && (
                      <button
                        onClick={() => navigate('/msw/search', {
                          state: { searchPrefill: { date: availDate, startTime: availStart, endTime: availEnd, area: biz.service_areas?.[0] } }
                        })}
                        className="text-xs bg-teal-600 text-white px-3 py-1.5 rounded-lg font-medium hover:bg-teal-700 transition-colors"
                      >
                        この枠で申請 →
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Business detail modal */}
      {preview && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm max-h-[90vh] overflow-y-auto p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-slate-800">事業所詳細</h3>
              <button onClick={() => setPreview(null)} aria-label="閉じる" className="text-slate-400 hover:text-slate-600 text-xl w-8 h-8 flex items-center justify-center">×</button>
            </div>

            <div className="flex items-start gap-3 mb-3">
              {preview.profile_image_url ? (
                <img
                  src={preview.profile_image_url}
                  alt={preview.name}
                  className="w-16 h-16 rounded-xl object-cover flex-shrink-0 border border-slate-100"
                />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-teal-100 flex items-center justify-center flex-shrink-0 text-teal-400 text-2xl">🚐</div>
              )}
              <div className="min-w-0">
                <p className="font-bold text-slate-800">{preview.name}</p>
                {preview.address && (
                  <a
                    href={mapsUrl(preview.address)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-teal-700 hover:underline block mt-0.5"
                  >
                    📍 {preview.address}
                  </a>
                )}
                {preview.cancel_phone && (
                  <a href={`tel:${preview.cancel_phone}`} className="text-xs text-teal-700 block mt-0.5">
                    📞 {preview.cancel_phone}
                  </a>
                )}
                {preview.website_url && (
                  <a
                    href={preview.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-teal-700 underline block mt-0.5"
                  >
                    🔗 ホームページ
                  </a>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1 mb-3">
              {preview.has_wheelchair && <span className="badge-blue">車椅子</span>}
              {preview.has_reclining_wheelchair && <span className="badge-blue">リクライニング</span>}
              {preview.has_stretcher && <span className="badge-blue">ストレッチャー</span>}
              {preview.rental_wheelchair && <span className="badge-green">車椅子貸出</span>}
              {preview.rental_reclining_wheelchair && <span className="badge-green">リクライニング貸出</span>}
              {preview.rental_stretcher && <span className="badge-green">ストレッチャー貸出</span>}
              {preview.has_female_caregiver && <span className="badge-green">女性介護者</span>}
              {preview.escort_in_hospital && <span className="badge-green">目的地での付き添い</span>}
              {preview.medicine_pickup && <span className="badge-green">処方箋の提出・薬の受け取り</span>}
              {preview.relay_consultation && <span className="badge-green">医師の診察内容の伝達</span>}
              {preview.long_distance && <span className="badge-gray">長距離対応</span>}
              {preview.same_day && <span className="badge-gray">当日対応</span>}
            </div>

            {preview.pr_text && (
              <p className="text-sm text-slate-700 whitespace-pre-line mb-3 border-t pt-3">{preview.pr_text}</p>
            )}

            {preview.vehicle_image_urls?.length > 0 && (
              <div className="grid grid-cols-2 gap-2 mb-3 border-t pt-3">
                {preview.vehicle_image_urls.map(url => (
                  <img key={url} src={url} alt="車両" className="w-full aspect-video object-cover rounded-lg border border-slate-100" />
                ))}
              </div>
            )}

            {preview.pricing && (
              <div className="border-t pt-3 text-sm">
                <span className="text-xs text-slate-500">料金: </span>{preview.pricing}
              </div>
            )}
            {preview.qualifications && (
              <div className="border-t mt-2 pt-2 text-sm">
                <span className="text-xs text-slate-500">資格・特徴: </span>{preview.qualifications}
              </div>
            )}

            <div className="mt-4 space-y-2">
              {availCheck && availMap[preview.id] ? (
                <>
                  <button
                    onClick={() => { setPreview(null); navigate('/msw/search', { state: { searchPrefill: { date: availDate, startTime: availStart, endTime: availEnd, area: preview.service_areas?.[0] } } }) }}
                    className="btn-primary w-full"
                  >
                    この枠で申請する →
                  </button>
                  <p className="text-[10px] text-slate-400 text-center">{availDate} {availStart}〜{availEnd} の空きあり</p>
                </>
              ) : (
                <button
                  onClick={() => { setPreview(null); navigate('/msw/search', { state: { searchPrefill: { area: preview.service_areas?.[0] } } }) }}
                  className="w-full text-sm border border-teal-300 text-teal-600 bg-teal-50 hover:bg-teal-100 px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  申請ページで検索する
                </button>
              )}
              <button onClick={() => setPreview(null)} className="btn-secondary w-full">閉じる</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


