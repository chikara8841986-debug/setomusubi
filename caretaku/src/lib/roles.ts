// 事業所の中の役割（DB: ct_members.role）
export type MemberRole = 'admin' | 'clerk' | 'driver'

export const ROLE_OPTIONS: ReadonlyArray<{ value: MemberRole; label: string; description: string }> = [
  { value: 'driver', label: 'ドライバー', description: '予定と利用者台帳を見られる。売上は自分の運行分だけ' },
  { value: 'clerk', label: '事務員', description: '予定の割り振り・台帳・記録・売上を扱える。従業員の招待と設定はできない' },
  { value: 'admin', label: '管理者', description: '全部見られる。従業員の招待・役割の変更・設定ができる' },
]

export function roleLabel(role: string | null | undefined): string {
  return ROLE_OPTIONS.find((r) => r.value === role)?.label ?? '—'
}

// DBの関数が返すエラーコードを、画面に出す日本語にする
const ERROR_MESSAGES: Record<string, string> = {
  ct_not_admin: 'この操作は管理者だけができます。',
  ct_invalid_role: '役割の指定が正しくありません。',
  ct_invalid_name: '名前は1〜50文字で入力してください。',
  ct_invite_not_found: 'この招待リンクは見つかりませんでした。管理者に新しいリンクをもらってください。',
  ct_invite_revoked: 'この招待リンクは取り消されています。管理者に新しいリンクをもらってください。',
  ct_invite_used: 'この招待リンクはすでに使われています。',
  ct_invite_expired: 'この招待リンクは期限（7日）が切れています。管理者に新しいリンクをもらってください。',
  ct_not_signed_in: 'ログインしてから、もう一度お試しください。',
  ct_cannot_demote_owner: '事業所の登録者（オーナー）は、管理者から外したり無効にしたりできません。',
  ct_member_not_found: '従業員が見つかりませんでした。画面を再読み込みしてください。',
  ct_vehicle_busy: 'その車は、その時間にほかの予定や予約が入っています。時間か車を変えてください。',
  ct_invalid_vehicle: 'その車はこの事業所の車ではありません。画面を再読み込みしてください。',
  ct_invalid_driver: '担当者がこの事業所の従業員ではありません。画面を再読み込みしてください。',
  ct_invalid_customer: '利用者が台帳に見つかりませんでした。画面を再読み込みしてください。',
  ct_vehicle_required: '送迎の予定には、車を選んでください。',
  ct_equipment_required: '送迎の予定には、車椅子の要否を選んでください。',
  'row-level security': 'この操作をする権限がありません。',
}

export function ctErrorMessage(error: { message?: string } | null | undefined, fallback: string): string {
  const msg = error?.message ?? ''
  const code = Object.keys(ERROR_MESSAGES).find((k) => msg.includes(k))
  return code ? ERROR_MESSAGES[code] : fallback
}
