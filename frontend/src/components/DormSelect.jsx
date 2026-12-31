import { api } from '../api'
import { useLoad } from '../hooks'
import { Field } from './ui'

export default function DormSelect({ value, onChange }) {
  const { data: zones, error } = useLoad(api.zones, [])
  return (
    <Field as="select" label="기숙사" required value={value} onChange={(e) => onChange(e.target.value)} error={error?.message}
      hint="같은 권역의 공동구매와 같은 기숙사의 팟에 참여할 수 있어요.">
      <option value="">골라 주세요</option>
      {zones?.map((zone) => (
        <optgroup key={zone.id} label={`${zone.name} 권역`}>
          {zone.dorms.map((dorm) => <option key={dorm.id} value={dorm.id}>{dorm.name}</option>)}
        </optgroup>
      ))}
    </Field>
  )
}
