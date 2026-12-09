import { useMemo } from 'react'
import qrcode from 'qrcode-generator'

// 文字列（招待リンクなど）をQRコードにして表示する。
// 招待リンクは「持っている人が従業員として入れる鍵」なので、外部のQR作成サービスには渡さず、端末の中で作る。
export default function QrCode({
  text,
  size = 220,
  label,
  downloadName,
}: {
  text: string
  size?: number
  label: string
  /** 指定すると「画像として保存」のリンクを出す */
  downloadName?: string
}) {
  const qr = useMemo(() => {
    const q = qrcode(0, 'M') // 0 = 大きさは自動、M = 一部が汚れても読める程度の誤り訂正
    q.addData(text)
    q.make()
    return q
  }, [text])

  const count = qr.getModuleCount()
  const margin = 4
  const total = count + margin * 2

  // 黒いマスをひとつながりの図形として描く（要素の数を減らして軽くする）
  const path = useMemo(() => {
    let d = ''
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) d += `M${c + margin} ${r + margin}h1v1h-1z`
      }
    }
    return d
  }, [qr, count])

  const dataUrl = useMemo(() => (downloadName ? qr.createDataURL(8, 4) : ''), [qr, downloadName])

  return (
    <div className="flex flex-col items-center gap-2">
      <svg
        viewBox={`0 0 ${total} ${total}`}
        width={size}
        height={size}
        role="img"
        aria-label={label}
        shapeRendering="crispEdges"
        className="rounded-lg border border-slate-200"
      >
        <rect width={total} height={total} fill="#ffffff" />
        <path d={path} fill="#000000" />
      </svg>
      {downloadName && (
        <a href={dataUrl} download={downloadName} className="text-sm font-semibold text-brand-700 underline">
          画像として保存
        </a>
      )}
    </div>
  )
}
