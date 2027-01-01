// 송장번호로 배송 상태를 확인합니다. 스마트택배 조회 API(https://info.sweettracker.co.kr/apidoc)를 씁니다.
// 무료 등급은 한 달에 송장 100건, 같은 송장은 하루 10번까지라서 답을 3시간 동안 기억해 둡니다.
const ORIGIN = process.env.TRACK_ORIGIN || 'https://info.sweettracker.co.kr'
const DAILY_LIMIT = Number(process.env.TRACK_DAILY_LIMIT || 50) // 하루에 스마트택배에 묻는 최대 횟수. 서버가 여러 개 뜰 수 있어 어림값입니다.
const KEEP = 3 * 3600000
const UNKNOWN = { status: 'UNKNOWN' }

const answers = new Map() // '택배사코드-송장번호' → { at, answer }
let day = ''
let used = 0

// 답: { status: 'OK', level, done, text, where, time } 또는 { status: 'UNKNOWN' } 또는 키가 없으면 { status: 'NO_KEY' }
// level은 0 기록 없음, 1 준비 중, 2 집화, 3 배송 중, 4 지점 도착, 5 배송 출발, 6 배달 완료입니다.
export async function trackParcel(code, trackingNo) {
  const key = process.env.SWEET_TRACKER_KEY
  if (!key) {
    console.error('배송 조회: SWEET_TRACKER_KEY가 없어요.')
    return { status: 'NO_KEY' }
  }
  const name = `${code}-${trackingNo}`
  const kept = answers.get(name)
  if (kept && Date.now() - kept.at < KEEP) return kept.answer

  const today = new Date().toDateString()
  if (day !== today) { day = today; used = 0; answers.clear() }
  if (used >= DAILY_LIMIT) return UNKNOWN
  used++
  try {
    const res = await fetch(`${ORIGIN}/api/v1/trackingInfo`, {
      method: 'POST', // 키가 주소에 남지 않도록 본문으로 보냅니다.
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ t_key: key, t_code: code, t_invoice: trackingNo }),
      signal: AbortSignal.timeout(8_000),
    })
    const answer = readAnswer(await res.json())
    answers.set(name, { at: Date.now(), answer })
    return answer
  } catch (e) {
    console.error('배송 조회 실패:', e.message)
    return UNKNOWN
  }
}

// 기사 이름과 전화번호, 받는 사람 정보는 돌려주지 않습니다.
function readAnswer(body) {
  if (!Number.isInteger(body?.level)) throw new Error(`${body?.code ?? ''} ${body?.msg ?? '알 수 없는 답'}`) // 101 키 없음, 102 만료, 103 횟수 초과, 104 번호 오류, 105 같은 송장 하루 횟수 초과
  const last = body.lastStateDetail ?? body.lastDetail ?? body.trackingDetails?.at(-1)
  const done = body.complete === true || body.level === 6
  const words = (value) => (typeof value === 'string' && value.trim() ? value.trim().slice(0, 100) : null)
  return { status: 'OK', level: done ? 6 : body.level, done, text: words(last?.kind), where: words(last?.where), time: words(last?.timeString) }
}
