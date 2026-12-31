import { Link } from 'react-router'
import { FREE_SHIPPING, stagesOf } from '../config'
import { timeLeft, won } from '../format'
import { KindIcon } from './KindIcon'
import { Bar } from './ui'

export const scopeName = (pot) => (pot.dorm ? pot.dorm.name : `${pot.zone.name} 권역`)

export function StageTag({ pot }) {
  if (pot.stage === 'CANCELED') return <span className="tag bad">취소됨</span>
  if (pot.stage !== 'RECRUITING') return <span className="tag ok">{stagesOf(pot.kind).find(([key]) => key === pot.stage)[1]}</span>
  return <span className="tag">{pot.isFull ? '모집 완료' : timeLeft(pot.deadlineAt)}</span>
}

// 공동구매가 얼마나 모였는지 보여 줍니다. 목록과 상세에서 함께 씁니다.
export function Progress({ pot }) {
  if (pot.kind !== 'BUY') return <b>{pot.memberCount}/{pot.maxMembers}명 모였어요</b>
  const daiso = pot.buyType === 'DAISO'
  const value = daiso ? pot.totalAmount : pot.totalQuantity
  const goal = daiso ? FREE_SHIPPING : pot.goalQuantity
  return (
    <>
      <span className="row">
        <b className="big">{daiso ? won(value) : `개당 ${won(pot.unitPrice)}`}</b>
        <small>{daiso ? (value >= goal ? '무료배송 금액 달성' : `무료배송까지 ${won(goal - value)}`) : `${value}/${goal}개`}</small>
      </span>
      <Bar value={value} max={goal} />
    </>
  )
}

export default function PotCard({ pot }) {
  return (
    <Link className="card" to={`/pots/${pot.id}`}>
      <span className="row"><KindIcon kind={pot.kind} /><StageTag pot={pot} /></span>
      <h3>{pot.title}</h3>
      <small>{scopeName(pot)} · {pot.place}</small>
      <Progress pot={pot} />
      <small>총대 {pot.host.nickname}{pot.isHost ? ' (나)' : pot.me ? ' · 참여 중' : ''}</small>
    </Link>
  )
}
