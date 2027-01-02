import { Link } from 'react-router'
import { FREE_SHIPPING, stagesOf } from '../config'
import { timeLeft, won } from '../format'
import { KindIcon } from './KindIcon'
import { Bar } from './ui'

export const scopeName = (pot) => (pot.dorm ? pot.dorm.name : pot.zone.name)

export function StageTag({ pot }) {
  if (pot.stage === 'CANCELED') return <span className="tag bad">취소됨</span>
  if (['DECIDING', 'REFUNDING'].includes(pot.stage)) return <span className="tag">마감</span>
  if (pot.stage === 'SHIPPING' && pot.receiveUntil) return <span className="tag ok">수령 확인</span>
  if (pot.stage !== 'RECRUITING') return <span className="tag ok">{stagesOf(pot.kind).find(([key]) => key === pot.stage)[1]}</span>
  return <span className="tag">{pot.isFull && !pot.reopened ? (pot.seats.waiting ? '마감 대기' : '마감') : timeLeft(pot.deadlineAt)}</span>
}

// 확정된 인원 / 최대 인원. 자리를 맡았지만 아직 확정되지 않은 사람은 '마감 대기'로 따로 적습니다.
export function Seats({ pot: { seats, buyType } }) {
  return <>{seats.confirmed} / {seats.max}{buyType === 'SINGLE' ? '개' : '명'}{seats.waiting > 0 && ` (마감 대기 ${seats.waiting})`}</>
}

// 공동구매가 얼마나 모였는지 보여 줍니다. 목록과 상세에서 함께 씁니다.
export function Progress({ pot }) {
  if (pot.kind !== 'BUY') return <b><Seats pot={pot} /></b>
  const daiso = pot.buyType === 'DAISO'
  const value = daiso ? pot.totalAmount : pot.seats.confirmed
  const goal = daiso ? FREE_SHIPPING : pot.goalQuantity
  return (
    <>
      <span className="row">
        <b className="big">{daiso ? won(value) : `개당 ${won(pot.unitPrice)}`}</b>
        <small>{daiso ? (value >= goal ? '무료배송 금액 달성' : `무료배송까지 ${won(goal - value)}`) : <Seats pot={pot} />}</small>
      </span>
      <Bar value={value} max={goal} />
    </>
  )
}

export default function PotCard({ pot }) {
  const host = `총대 ${pot.host.nickname}${pot.isHost ? ' (나)' : pot.me && !pot.me.left ? ' · 참여 중' : ''}`
  return (
    <Link className="card" to={`/pots/${pot.id}`}>
      <span className="mark">{pot.photos?.length > 0 && <img src={pot.photos[0]} alt="" loading="lazy" />}<KindIcon kind={pot.kind} /></span>
      <StageTag pot={pot} />
      <h3>{pot.title}</h3>
      <small className="where">{scopeName(pot)} · {pot.place}</small>
      <small className="line">{scopeName(pot)} · {host} · {pot.place}</small>{/* 휴대폰에서는 두 줄을 한 줄로 합칩니다. */}
      <div className="sum"><Progress pot={pot} />{pot.buyType === 'DAISO' && <small><Seats pot={pot} /></small>}</div>
      <small className="who">{host}</small>
      {pot.stage === 'RECRUITING' && pot.inScope === false && !pot.isHost && !(pot.me && !pot.me.left) && <small className="cant">{scopeName(pot)}만 참여할 수 있어요</small>}
    </Link>
  )
}
