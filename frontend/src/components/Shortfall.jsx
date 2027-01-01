import { useState } from 'react'
import { api } from '../api'
import { FREE_SHIPPING, SHIPPING_FEE, SPLIT_HOURS } from '../config'
import { won } from '../format'
import { ConfirmButton } from './ui'

const HOUR = 3600000
const CHOICES = { split: '배송비 나누기', host: '내가 배송비 내기', cancel: '공구 무산' }

// 다이소 팟이 마감 때 3만 원이 안 되면 총대가 셋 중 하나를 고릅니다.
// blocked는 입금을 기다리는 중처럼 아직 나눌 수 없을 때 true이고, split은 재고를 확인한 뒤 동의 요청을 보냅니다.
export default function Shortfall({ pot, amount, people, busy, blocked, run, split, hostPays }) {
  const [choice, setChoice] = useState(null)
  const [hours, setHours] = useState(SPLIT_HOURS[0])

  return (
    <section className="say stack tight" aria-label="3만 원이 안 됐을 때">
      <h3>무료배송까지 {won(FREE_SHIPPING - amount)} 모자라요</h3>
      <p>어떻게 할지 골라 주세요.</p>
      <div className="choices" role="group" aria-label="총대의 결정">
        {Object.entries(CHOICES).map(([key, name]) => <button key={key} type="button" aria-pressed={choice === key} onClick={() => setChoice(key)}>{name}</button>)}
      </div>
      {choice === 'split' && (
        <>
          <p>참여자에게 배송비 {won(SHIPPING_FEE)}을 나눌지 물어봐요. 모두 동의하면 {people}명이 <b>{won(Math.ceil(SHIPPING_FEE / people))}씩</b> 내요.</p>
          <small>동의하지 않거나 시간 안에 대답하지 않은 사람은 팟에서 빠지고, 상품값을 환불해 줘야 해요.</small>
          <div className="ways" role="group" aria-label="대답을 기다리는 시간">
            {SPLIT_HOURS.map((h) => <button key={h} type="button" aria-pressed={hours === h} onClick={() => setHours(h)}>{h / 24}일 기다리기</button>)}
          </div>
          <button type="button" className="go wide" disabled={blocked} onClick={() => split(new Date(Date.now() + hours * HOUR).toISOString())}>동의 요청 보내기</button>
        </>
      )}
      {choice === 'host' && (
        <>
          <p>배송비 {won(SHIPPING_FEE)}을 총대가 모두 내고 바로 주문해요. 참여자는 더 보낼 돈이 없어요.</p>
          <button type="button" className="go wide" disabled={blocked} onClick={hostPays}>배송비 내고 주문하기</button>
        </>
      )}
      {choice === 'cancel' && (
        <>
          <p>돈을 보낸 사람과 환불할 금액이 목록으로 나와요. 환불이 모두 끝나면 팟이 취소로 바뀌어요. 되돌릴 수 없어요.</p>
          <ConfirmButton disabled={busy} confirm="한 번 더 누르면 무산돼요" onConfirm={() => run(() => api.shortfall(pot.id, { decision: 'cancel' }), '공구를 무산시켰어요.')}>공구 무산하기</ConfirmButton>
        </>
      )}
    </section>
  )
}
