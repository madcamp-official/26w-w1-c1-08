import { REAL_POT } from '../config'
import { dateTime } from '../format'
import { scopeName } from './PotCard'

const CANCEL_TEXT = { DEADLINE: '모집 시간이 지나 자동으로 취소됐어요.', NO_ANSWER: '총대가 시간 안에 응답하지 않아 팟이 취소됐어요.', HOST: '총대가 팟을 취소했어요.', SHORTFALL: '3만 원이 모이지 않아 팟이 취소됐어요.', SPLIT: '배송비를 나눌 사람이 없어 팟이 취소됐어요.' }

// 지금 이 팟에서 알아야 할 것을 [제목, 설명, 참여를 막는 이유인지]로 돌려줍니다. 알릴 것이 없으면 null입니다.
// 이유가 여러 개면 먼저 걸리는 하나만 보여 줍니다.
export function noticeOf(pot, user) {
  const inside = pot.isHost || (pot.me && !pot.me.left)
  if (pot.stage === 'CANCELED') return ['취소된 팟이에요', CANCEL_TEXT[pot.cancelReason], !inside]
  if (pot.stage === 'REFUNDING') return ['취소하고 있는 팟이에요', `${CANCEL_TEXT[pot.cancelReason]} 총대가 환불하는 중이에요. 환불이 모두 끝나면 상태가 취소로 바뀌어요.`, !inside]
  if (pot.stage === 'DECIDING') {
    return pot.isHost ? null : ['모집이 마감됐어요', `총대가 진행하거나 모집 기간을 연장하기를 기다리고 있어요. ${dateTime(pot.decideUntil)}까지 응답이 없으면 팟이 취소${pot.kind === 'BUY' ? '되고, 보낸 돈은 총대가 환불해요' : '돼요'}.`, !inside]
  }
  if (pot.stage !== 'RECRUITING') {
    if (inside) return null
    return pot.stage === 'DONE' ? ['이미 끝난 팟이에요', '모두 마무리돼서 더 참여할 수 없어요.', true] : ['모집이 끝났어요', '이미 진행하고 있어서 새로 참여할 수 없어요.', true]
  }
  if (!inside && user && !pot.inScope) return ['모집 범위가 달라요', `${scopeName(pot)}에 사는 사람만 참여할 수 있어요. ${user.dorm ? `내 기숙사는 ${user.dorm.name}이에요.` : `나는 ${user.zone.name} 권역에서 자취하고 있어요.`}`, true]
  if (REAL_POT && pot.buyType === 'DAISO' && !inside) return ['다이소 팟 참여는 준비하고 있어요', '다이소 상품을 담는 기능이 생기면 참여할 수 있어요.', true]
  if (!inside && pot.isFull) {
    return pot.seats.waiting
      ? ['지금은 자리가 모두 찼어요', `입금이나 확인을 기다리는 자리가 ${pot.seats.waiting}${pot.buyType === 'SINGLE' ? '개' : '명'} 있어요. 포기하는 사람이 있으면 바로 참여할 수 있게 바뀌어요.`, true]
      : ['모집이 마감됐어요', '자리가 모두 찼어요.', true]
  }
  return pot.reopened ? ['다시 모집하고 있어요', '품절된 상품을 빼고 다시 모집하고 있어요.', false] : null
}

// PC에서는 오른쪽 맨 위, 휴대폰에서는 정보 탭의 제목 아래에 늘 같은 모양으로 나옵니다.
export default function Notice({ notice }) {
  if (!notice) return null
  const [title, text, blocked] = notice
  return (
    <section className="box soft notice" role="status">
      {blocked && <span className="tag bad">참여할 수 없어요</span>}
      <h2>{title}</h2>
      <p>{text}</p>
    </section>
  )
}
