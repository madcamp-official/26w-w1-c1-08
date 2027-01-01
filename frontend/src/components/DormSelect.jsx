import { api } from '../api'
import { useLoad } from '../hooks'
import { Field } from './ui'

export default function DormSelect({ value, onChange }) {
  const { data: zones, error } = useLoad(api.zones, [])
  return (
    <Field as="select" label="권역과 기숙사" required value={value} onChange={(e) => onChange(e.target.value)} error={error?.message}
      hint="목록에서 내가 참여할 수 있는 팟부터 보여 드려요. 내 정보에서 바꿀 수 있어요.">
      <option value="">골라 주세요</option>
      {zones?.map((zone) => (
        <optgroup key={zone.id} label={zone.name}>
          {zone.dorms.map((dorm) => <option key={dorm.id} value={dorm.id}>{dorm.name}</option>)}
        </optgroup>
      ))}
    </Field>
  )
}
