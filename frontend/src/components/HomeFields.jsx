import { api } from '../api'
import { MAX_FLOOR, PROFILE_LOCK_DAYS } from '../config'
import { useLoad } from '../hooks'
import { Field } from './ui'

export const LOCK_HINT = `한 번 바꾸면 ${PROFILE_LOCK_DAYS}일 동안 다시 바꿀 수 없어요.`

// 사는 곳을 입력칸에서 다루는 모양입니다. 기숙사에 살면 dormId와 floor를, 자취하면 zoneId를 씁니다.
export const homeOf = (user) => ({ inDorm: !user || Boolean(user.dorm), dormId: String(user?.dorm?.id ?? ''), zoneId: String(user?.zone.id ?? ''), floor: String(user?.floor ?? '') })
// 백엔드로 보내는 모양으로 바꿉니다.
export const homeBody = (home) => (home.inDorm ? { dormId: Number(home.dormId), floor: Number(home.floor) } : { zoneId: Number(home.zoneId) })
// 층만 다르면 같은 곳입니다.
export const samePlace = (a, b) => a.inDorm === b.inDorm && (a.inDorm ? a.dormId === b.dormId : a.zoneId === b.zoneId)

// 어느 학교의 어디에 사는지 고릅니다. 내 정보에서는 saved(지금 사는 곳)로 돌아오면 층도 되돌립니다.
export default function HomeFields({ school, value, onChange, saved, hint, disabled }) {
  const { data: zones, error, reload } = useLoad(() => api.zones(school), [school])
  const change = (next) => {
    const home = { ...value, ...next }
    onChange({ ...home, floor: saved && samePlace(home, saved) ? saved.floor : '' }) // 기숙사가 바뀌면 층도 다시 적습니다.
  }
  return (
    <>
      <div className="ways" role="group" aria-label="사는 곳">
        {[[true, '기숙사'], [false, '자취']].map(([inDorm, name]) => (
          <button key={name} type="button" disabled={disabled} aria-pressed={value.inDorm === inDorm} onClick={() => value.inDorm !== inDorm && change({ inDorm })}>{name}</button>
        ))}
      </div>
      {value.inDorm ? (
        <div className="pair">
          <Field as="select" label="권역과 기숙사" required disabled={disabled} value={value.dormId} onChange={(e) => change({ dormId: e.target.value })} error={error?.message} hint={hint}>
            <option value="">골라 주세요</option>
            {zones?.map((zone) => (
              <optgroup key={zone.id} label={zone.name}>
                {zone.dorms.map((dorm) => <option key={dorm.id} value={dorm.id}>{dorm.name}</option>)}
              </optgroup>
            ))}
          </Field>
          <Field label="층" type="number" inputMode="numeric" required min="1" max={MAX_FLOOR} placeholder="예: 3" value={value.floor} onChange={(e) => onChange({ ...value, floor: e.target.value })} />
          <small className="ask">팟을 열거나 참여하면 로그인한 사람 누구나 내 닉네임, 기숙사, 층을 볼 수 있어요.</small>
        </div>
      ) : (
        <Field as="select" label="참여할 권역" required disabled={disabled} value={value.zoneId} onChange={(e) => change({ zoneId: e.target.value })} error={error?.message}
          hint={hint ?? '이 권역 전체에서 모으는 팟에 참여할 수 있어요.'}>
          <option value="">골라 주세요</option>
          {zones?.map((zone) => <option key={zone.id} value={zone.id}>{zone.name}</option>)}
        </Field>
      )}
      {error && <button type="button" onClick={reload}>목록 다시 불러오기</button>}
    </>
  )
}
