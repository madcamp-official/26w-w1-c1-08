import { api } from '../api'
import { MAX_FLOOR, PROFILE_LOCK_DAYS } from '../config'
import { useLoad } from '../hooks'
import { Field } from './ui'

export const LOCK_HINT = `한 번 바꾸면 ${PROFILE_LOCK_DAYS}일 동안 다시 바꿀 수 없어요.`

export default function DormSelect({ value, onChange, hint, disabled }) {
  const { data: zones, error } = useLoad(api.zones, [])
  return (
    <Field as="select" label="권역과 기숙사" required disabled={disabled} value={value} onChange={(e) => onChange(e.target.value)} error={error?.message}
      hint={hint}>
      <option value="">골라 주세요</option>
      {zones?.map((zone) => (
        <optgroup key={zone.id} label={zone.name}>
          {zone.dorms.map((dorm) => <option key={dorm.id} value={dorm.id}>{dorm.name}</option>)}
        </optgroup>
      ))}
    </Field>
  )
}

// 기숙사 안에서 사는 층입니다.
export function FloorField({ value, onChange }) {
  return (
    <Field label="층" type="number" inputMode="numeric" required min="1" max={MAX_FLOOR} placeholder="예: 3" value={value} onChange={(e) => onChange(e.target.value)}
      hint="팟을 열거나 참여하면 로그인한 사람 누구나 내 닉네임, 기숙사, 층을 볼 수 있어요." />
  )
}
