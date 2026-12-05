import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { jstTodayStr, jstDateOffsetStr, jstHour } from '../../lib/jst'
import type { Business } from '../../types/database'
import { SERVICE_AREAS } from '../../lib/constants'

type FavoriteEntry = { business_id: string }

function mapsUrl(address: string) {
  return `https://maps.google.com/maps?q=${encodeURIComponent(address)}`
}

function formatHours(start: string | null, end: string | null): string | null {
  if (!start || !end) return null
  return `${start.slice(0, 5)}〜${end.slice(0, 5)}`
}

const DAY_LABELS = ['日', '月', '火', '水', '木', '金', '土']
function closedDaysText(days: number[]): string {
  if (!days?.length) return ''
  return '定休: ' + days.sort((a, b) => a - b).map(d => DAY_LABELS[d]).join('・')
}

const EQUIP_OPTIONS = [
  { key: 'has_wheelchair', label: '車椅子' },
  { key: 'has_reclining_wheelchair', label: 'リクライニング' },
  { key: 'has_stretcher', label: 'ストレッチャー' },
  { key: 'has_female_caregiver', label: '女性介護者' },
  { key: 'long_distance', label: '長距離対応' },
  { key: 'same_day', label: '当日対応' },
  { key: 'escort_in_hospital', label: '目的地での付き添い' },
  { key: 'medicine_pickup', label: '薬の受け取り' },
  { key: 'relay_consultation', label: '診察内容の伝達' },
] as const

export default function MswBusinesses() {
  const { hospitalId } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [businesses, setBusinesses] = useState<Business[]>([])
  const [favorites, setFavorites] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [preview, setPreview] = useState<Business | null>(null)
  const [areaFilter, setAreaFilter] = useState('')
  const [equipFilter, setEquipFilter] = useState<string[]>([])
  const [favOnly, setFavOnly] = useState(false)
  const [nameSearch, setNameSearch] = useState('')

  // 空き確認モード
  const [availCheck, setAvailCheck] = useState(false)
  const [availDate, setAvailDate] = useState(jstTodayStr)
  const [availStart, setAvailStart] = useState(() => {
    const h = jstHour()
    const next = h < 9 ? 9 : h >= 17 ? 9 : h + 1
    return `${String(next).padStart(2, '0')}:00`
  })
  const [availEnd, setAvailEnd] = useState(() => {
    const h = jstHour()
    const next = h < 9 ? 12 : h >= 17 ? 17 : Math.min(h + 3, 20)
    return `${String(next).padStart(2, '0')}:00`
  })
  const [availMap, setAvailMap] = useState<Record<string, boolean>>({})
  const [checkingAvail, setCheckingAvail] = useState(false)
  const [availTimeError, setAvailTimeError] = useState('')

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setPreview(null) }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  const loadAll = async () => {
    setLoadError(false)
    const [{ data: bizData, error }, { data: favData }] = await Promise.all([
      supabase.from('businesses').select('*').eq('approved', true).order('name'),
      hospitalId
        ? supabase.from('favorites').select('business_id').eq('hospital_id', hospitalId)
        : Promise.resolve({ data: [] }),
    ])
    if (error) { setLoadError(true); setLoading(false); return }
    setBusinesses(bizData ?? [])
    setFavorites(new Set((favData as FavoriteEntry[] ?? []).map(f => f.business_id)))
    setLoading(false)
  }

  useEffect(() => { loadAll() }, [hospitalId])

  const toggleFavorite = async (businessId: string) => {
    if (!hospitalId) return
    if (favorites.has(businessId)) {
      const { error } = await supabase.from('favorites').delete()
        .eq('hospital_id', hospitalId).eq('business_id', businessId)
      if (error) { showToast('お気に入りの解除に失敗しました', 'error'); return }
      setFavorites(prev => { const s = new Set(prev); s.delete(businessId); return s })
    } else {
      const { error } = await supabase.from('favorites').insert({ hospital_id: hospitalId, business_id: businessId })
      if (error) { showToast('お気に入りの登録に失敗しました', 'error'); return }
      setFavorites(prev => new Set([...prev, businessId]))
    }
  }

  const toggleEquip = (key: string) => {
    setEquipFilter(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key])
  }

  const checkAvailability = async () => {
    if (!availDate) return
    if (availStart >= availEnd) {
      setAvailTimeError('終了時間は開始時間より後にしてください')
      setAvailMap({})
      return
    }
    setAvailTimeError('')
    setCheckingAvail(true)
    const { data, error } = await supabase
      .from('availability_slots')
      .select('business_id')
      .eq('date', availDate)
      .eq('is_available', true)
      .lte('start_time', availStart)
      .gte('end_time', availEnd)
    setCheckingAvail(false)
    if (error) {
      setAvailTimeError('空き確認に失敗しました。再試行してください。')
      return
    }
    const map: Record<string, boolean> = {}
    for (const row of data ?? []) {
      map[row.business_id] = true
    }
    setAvailMap(map)
  }

  // 空き確認モードON時・日付/時間変更時に自動チェック
  useEffect(() => {
    if (!availCheck) { setAvailMap({}); setAvailTimeError(''); return }
    checkAvailability()
  }, [availCheck, availDate, availStart, availEnd])

  const filtered = businesses
    .filter(biz => {
      if (favOnly && !favorites.has(biz.id)) return false
      if (areaFilter && !biz.service_areas?.includes(areaFilter)) return false
      if (nameSearch && !biz.name.toLowerCase().includes(nameSearch.toLowerCase())) return false
      for (const key of equipFilter) {
        if (!biz[key as keyof Business]) return false
      }
      return true
    })
    .sort((a, b) => {
      // 空き確認モード中: 空きありを上位に
      if (availCheck && Object.keys(availMap).length > 0) {
        const aAvail = availMap[a.id] ? 0 : 1
        const bAvail = availMap[b.id] ? 0 : 1
        if (aAvail !== bAvail) return aAvail - bAvail
      }
      return (favorites.has(a.id) ? 0 : 1) - (favorites.has(b.id) ? 0 : 1)
    })

  const todayDow = new Date().getDay() // 0=日, 1=月, ..., 6=土

  if (loading) return <div className="flex flex-col items-center justify-center py-16 gap-3"><span className="spinner" /><p className="text-sm text-slate-400">読み込み中...</p></div>
  if (loadError) return (
    <div className="card text-center py-10">
      <div className="text-3xl mb-2">😵</div><p className="text-slate-500 text-sm mb-3">データの取得に失敗しました</p>
      <button onClick={loadAll} className="btn-secondary text-sm">再試行</button>
    </div>
  )

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-2xl font-bold text-slate-800">事業所一覧</h1>
        <button
          onClick={() => setAvailCheck(v => !v)}
          className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-colors ${
            availCheck
              ? 'bg-teal-600 text-white border-teal-600'
              : 'bg-white text-teal-600 border-teal-300 hover:bg-teal-50'
          }`}
        >
          {availCheck ? '✓ 空き確認中' : '空き確認'}
        </button>
      </div>
      <p className="text-sm text-slate-600 mb-4 leading-relaxed">エリアや対応機材で絞り込めます。☆ でお気に入り登録、「空き確認」で希望日時に空きのある事業所をまとめて確認できます。</p>

      {/* 空き確認パネル */}
      {availCheck && (
        <div className="card mb-4 border-teal-200 bg-teal-50">
          <p className="text-xs font-semibold text-teal-700 mb-3">希望日時を入力してください（自動で空きを確認します）</p>
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-3 sm:col-span-1">
              <label className="label">希望日</label>
              <div className="flex gap-1">
                <input type="date" className="input-base flex-1 text-sm py-1.5"
                  value={availDate}
                  min={jstTodayStr()}
                  onChange={e => setAvailDate(e.target.value)} />
              </div>
              <div className="flex gap-1 mt-1">
                <button onClick={() => setAvailDate(jstTodayStr())}
                  className={`flex-1 text-xs py-1 rounded-lg border transition-colors ${availDate === jstTodayStr() ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-500 border-slate-200 hover:border-teal-300'}`}>今日</button>
                <button onClick={() => setAvailDate(jstDateOffsetStr(1))}
                  className={`flex-1 text-xs py-1 rounded-lg border transition-colors ${availDate === jstDateOffsetStr(1) ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-500 border-slate-200 hover:border-teal-300'}`}>明日</button>
              </div>
            </div>
            <div>
              <label className="label">開始時間</label>
              <input type="time" className="input-base text-sm py-1.5"
                value={availStart}
                onChange={e => { setAvailStart(e.target.value); if (e.target.value >= availEnd) setAvailEnd(e.target.value.replace(/(\d+)/, h => String(Math.min(parseInt(h) + 1, 23)).padStart(2, '0'))) }} />
            </div>
            <div>
              <label className="label">終了時間</label>
              <input type="time" className="input-base text-sm py-1.5"
                value={availEnd}
                onChange={e => setAvailEnd(e.target.value)} />
            </div>
          </div>
          {availTimeError && <p className="text-xs text-red-500 mt-2 text-center">{availTimeError}</p>}
          {checkingAvail && <p className="text-xs text-teal-600 mt-2 text-center">確認中...</p>}
          {!checkingAvail && !availTimeError && Object.keys(availMap).length > 0 && (
            <p className="text-xs text-teal-700 mt-2 text-center font-medium">
              {filtered.filter(biz => availMap[biz.id]).length}件の事業所に空きがあります
              {filtered.length < businesses.length && <span className="text-teal-600">（絞り込み中）</span>}
            </p>
          )}
        </div>
      )}

      {/* Filters */}
      <div className="card mb-4 space-y-3">
        <div>
          <label className="label">事業所名で検索</label>
          <div className="relative">
            <input
              type="text"
              className="input-base pr-8"
              placeholder="事業所名を入力..."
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
        </div>
        <div>
          <label className="label">エリア</label>
          <div className="grid grid-cols-3 gap-1.5 mt-1">
            <button
              onClick={() => setAreaFilter('')}
              className={`py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                areaFilter === '' ? 'bg-teal-600 text-white border-teal-600' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-teal-300 hover:text-teal-700'
              }`}
            >すべて</button>
            {SERVICE_AREAS.map(a => (
              <button
                key={a}
                onClick={() => setAreaFilter(a === areaFilter ? '' : a)}
                className={`py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  areaFilter === a ? 'bg-teal-600 text-white border-teal-600' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-teal-300 hover:text-teal-700'
                }`}
              >{a}</button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">条件（複数選択可）</label>
          <div className="flex flex-wrap gap-2">
            {EQUIP_OPTIONS.map(({ key, label }) => (
              <button
                key={key}
                onClick={() => toggleEquip(key)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                  equipFilter.includes(key)
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mb-3">
        <p className="text-sm text-slate-500">
          {areaFilter ? `${areaFilter}: ` : ''}{filtered.length}件
          {businesses.length !== filtered.length && !areaFilter && !equipFilter.length && !nameSearch && !favOnly && (
            <span className="text-xs text-slate-400 ml-1">/ 全{businesses.length}件</span>
          )}
        </p>
        {favorites.size > 0 && (
          <button
            onClick={() => setFavOnly(v => !v)}
            className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-colors ${
              favOnly
                ? 'bg-amber-500 text-white border-amber-500'
                : 'bg-white text-slate-500 border-slate-200 hover:border-amber-300'
            }`}
          >
            ⭐ お気に入りのみ
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="card text-center py-10 space-y-3">
          <div className="text-4xl mb-1">🔍</div>
          <p className="text-slate-500 text-sm font-medium">条件に合う事業所が見つかりませんでした</p>
          <p className="text-xs text-slate-400">フィルターを変えて再検索してみてください</p>
          <div className="flex justify-center gap-2 flex-wrap">
            {(areaFilter || equipFilter.length > 0 || nameSearch || favOnly) && (
              <button
                onClick={() => { setAreaFilter(''); setEquipFilter([]); setNameSearch(''); setFavOnly(false) }}
                className="btn-secondary text-xs px-3"
              >
                フィルターをリセット
              </button>
            )}
            {availCheck && Object.keys(availMap).length > 0 && (
              <button onClick={() => setAvailCheck(false)} className="btn-secondary text-xs px-3">
                空き確認を解除
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(biz => (
            <div key={biz.id} className="card">
              <div className="flex items-start gap-3">
                {biz.profile_image_url ? (
                  <img src={biz.profile_image_url} alt={biz.name}
                    className="w-12 h-12 rounded-xl object-cover flex-shrink-0 border border-slate-100" />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-teal-100 flex items-center justify-center flex-shrink-0 text-teal-400 text-lg">
                    🚐
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          onClick={() => setPreview(biz)}
                          title="詳細を見る"
                          className="text-2xl font-bold text-teal-700 hover:underline transition-colors text-left leading-snug inline-flex items-center gap-1"
                        >
                          <span>{biz.name}</span>
                          <span className="text-teal-500" aria-hidden="true">›</span>
                        </button>
                        {availCheck && !checkingAvail && (
                          availMap[biz.id]
                            ? <span className="text-[10px] bg-teal-100 text-teal-700 border border-teal-200 px-1.5 py-0.5 rounded-full font-medium">空きあり</span>
                            : <span className="text-[10px] bg-slate-100 text-slate-400 border border-slate-200 px-1.5 py-0.5 rounded-full">空きなし</span>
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
                        <a href={mapsUrl(biz.address)} target="_blank" rel="noopener noreferrer"
                          className="text-lg font-semibold text-teal-700 hover:underline block mt-1 leading-relaxed">
                          📍 {biz.address}
                        </a>
                      )}
                      {formatHours(biz.business_hours_start, biz.business_hours_end) && (
                        <p className="text-sm text-slate-500 mt-1">
                          🕐 {formatHours(biz.business_hours_start, biz.business_hours_end)}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => toggleFavorite(biz.id)}
                      className="text-lg flex-shrink-0"
                      title={favorites.has(biz.id) ? 'お気に入り解除' : 'お気に入り登録'}
                    >
                      {favorites.has(biz.id) ? '⭐' : '☆'}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1 my-2">
                    {biz.has_wheelchair && <span className="badge-blue">車椅子</span>}
                    {biz.has_reclining_wheelchair && <span className="badge-blue">リクライニング</span>}
                    {biz.has_stretcher && <span className="badge-blue">ストレッチャー</span>}
                    {biz.rental_wheelchair && <span className="badge-green">車椅子貸出</span>}
                    {biz.rental_reclining_wheelchair && <span className="badge-green">リクライニング貸出</span>}
                    {biz.rental_stretcher && <span className="badge-green">ストレッチャー貸出</span>}
                    {biz.has_female_caregiver && <span className="badge-green">女性介護者</span>}
                    {biz.escort_in_hospital && <span className="badge-green">目的地での付き添い</span>}
                    {biz.medicine_pickup && <span className="badge-green">薬の受け取り</span>}
                    {biz.relay_consultation && <span className="badge-green">診察内容の伝達</span>}
                    {biz.long_distance && <span className="badge-gray">長距離対応</span>}
                    {biz.same_day && <span className="badge-gray">当日対応</span>}
                  </div>

                  <div className="flex items-center gap-3 flex-wrap">
                    {biz.cancel_phone && (
                      <a href={`tel:${biz.cancel_phone}`}
                        className="inline-flex items-center rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-xl font-bold text-teal-800 hover:bg-teal-100 transition-colors flex-shrink-0">
                        📞 {biz.cancel_phone}
                      </a>
                    )}
                    {availCheck && availMap[biz.id] && (
                      <button
                        onClick={() => navigate('/msw/search', {
                          state: {
                            searchPrefill: {
                              date: availDate,
                              startTime: availStart,
                              endTime: availEnd,
                              area: biz.service_areas?.[0],
                            }
                          }
                        })}
                        className="text-sm bg-teal-600 text-white px-4 py-2 rounded-xl font-semibold hover:bg-teal-700 transition-colors"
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
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-slate-800">事業所詳細</h3>
                <button
                  onClick={() => toggleFavorite(preview.id)}
                  className="text-lg leading-none"
                  title={favorites.has(preview.id) ? 'お気に入り解除' : 'お気に入り登録'}
                >
                  {favorites.has(preview.id) ? '⭐' : '☆'}
                </button>
              </div>
              <button onClick={() => setPreview(null)} className="text-slate-400 hover:text-slate-600 text-xl w-8 h-8 flex items-center justify-center" aria-label="閉じる">×</button>
            </div>

            <div className="flex items-start gap-3 mb-3">
              {preview.profile_image_url ? (
                <img src={preview.profile_image_url} alt={preview.name}
                  className="w-16 h-16 rounded-xl object-cover flex-shrink-0 border border-slate-100" />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-teal-100 flex items-center justify-center flex-shrink-0 text-teal-400 text-2xl">🚐</div>
              )}
              <div className="min-w-0">
                <p className="text-xl font-bold text-slate-800 leading-snug">{preview.name}</p>
                {preview.address && (
                  <a href={mapsUrl(preview.address)} target="_blank" rel="noopener noreferrer"
                    className="text-lg font-semibold text-teal-700 hover:underline block mt-1 leading-relaxed">
                    📍 {preview.address}
                  </a>
                )}
                {preview.cancel_phone && (
                  <a href={`tel:${preview.cancel_phone}`} className="text-xl font-bold text-teal-700 block mt-1 leading-snug">
                    📞 {preview.cancel_phone}
                  </a>
                )}
                {preview.business_hours_start && (
                  <p className="text-sm text-slate-500 mt-1">
                    🕐 {preview.business_hours_start.slice(0,5)}〜{preview.business_hours_end?.slice(0,5)}
                  </p>
                )}
                {preview.website_url && (
                  <a href={preview.website_url} target="_blank" rel="noopener noreferrer"
                    className="text-sm text-teal-700 underline block mt-1">🔗 ホームページ</a>
                )}
              </div>
            </div>

            {preview.service_areas?.length > 0 && (
              <p className="text-xs text-slate-500 mb-3">
                対応エリア: {preview.service_areas.join('・')}
              </p>
            )}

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
                  <img key={url} src={url} alt="車両"
                    className="w-full aspect-video object-cover rounded-lg border border-slate-100" />
                ))}
              </div>
            )}

            {preview.pricing && (
              <div className="border-t pt-3 text-sm whitespace-pre-wrap">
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


