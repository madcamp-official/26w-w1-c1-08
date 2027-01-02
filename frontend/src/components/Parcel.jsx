import { useEffect, useState } from 'react'
import { api } from '../api'
import { COURIERS, REAL_POT } from '../config'
import { dateTime } from '../format'
import { useAction } from '../hooks'
import { CopyButton, Field } from './ui'

const LEVELS = ['아직 배송 기록이 없어요', '배송을 준비하고 있어요', '택배사가 물건을 받았어요', '배송 중이에요', '가까운 지점에 도착했어요', '배송을 출발했어요', '택배가 도착했어요']

// 배송 단계에서 송장번호와 배송 상태를 보여 줍니다. 총대는 여기에서 송장을 넣고 고칩니다.
export default function Parcel({ pot, reload }) {
  const [editing, setEditing] = useState(false)
  const { trackingNo } = pot
  useEffect(() => {
    if (trackingNo && !REAL_POT) api.track(pot.id).then(reload, () => {}) // 실패해도 송장번호와 조회 링크는 그대로 보입니다. 진짜 백엔드에는 아직 이 기능이 없어 링크만 보입니다.
  }, [pot.id, trackingNo, reload])

  if (pot.isHost && (!trackingNo || editing)) return <ParcelForm pot={pot} reload={reload} onDone={() => setEditing(false)} canClose={editing} />
  if (!trackingNo) return <section className="box"><h2>배송</h2><p>총대가 주문했어요. 송장번호가 나오면 {REAL_POT ? '여기에 보여요' : '알려 드릴게요'}.</p></section>

  const courier = COURIERS.find((c) => c.name === pot.courier)
  const now = pot.tracking
  return (
    <section className="box" aria-label="배송">
      <h2>{now?.level !== undefined ? LEVELS[now.level] ?? LEVELS[3] : '배송'}</h2>
      {now?.level > 0 && (now.text || now.where) && <p>{[now.where, now.text].filter(Boolean).join(' · ')}{now.time && <><br /><small>{now.time}</small></>}</p>}
      {courier?.code && now?.status === 'UNKNOWN' && <p className="sub">지금은 배송 상태를 확인하지 못했어요. 택배사에서 직접 확인해 주세요.</p>}
      <div className="say row wrapr"><span>{pot.courier === '기타' ? '송장번호' : pot.courier}<br /><b>{trackingNo}</b></span><CopyButton text={trackingNo}>번호 복사</CopyButton></div>
      {courier?.url && <a className="btn wide" href={courier.url + encodeURIComponent(trackingNo)} target="_blank" rel="noopener noreferrer">택배사에서 배송 조회</a>}
      {now?.checkedAt && !now.done && <small>{dateTime(now.checkedAt)}에 확인했어요. 몇 시간마다 새로 확인해요.</small>}
      {pot.isHost && <button type="button" onClick={() => setEditing(true)}>송장번호 고치기</button>}
    </section>
  )
}

function ParcelForm({ pot, reload, onDone, canClose }) {
  const { busy, run } = useAction(reload)
  const [courier, setCourier] = useState(pot.courier ?? COURIERS[0].name)
  const [trackingNo, setTrackingNo] = useState(pot.trackingNo ?? '')
  const submit = async (e) => {
    e.preventDefault()
    if (await run(() => api.shipping(pot.id, { courier, trackingNo }), '송장번호를 저장했어요.')) onDone()
  }
  return (
    <form className="box" onSubmit={submit} aria-label="송장 입력">
      <h2>송장번호 {canClose ? '고치기' : '넣기'}</h2>
      {!canClose && <p className="sub">쇼핑몰에서 송장번호가 나오면 넣어 주세요. {REAL_POT ? '팟원도 바로 볼 수 있어요.' : '팟원에게 알림이 가요.'}</p>}
      <Field as="select" label="택배사" value={courier} onChange={(e) => setCourier(e.target.value)}>{COURIERS.map((c) => <option key={c.name}>{c.name}</option>)}</Field>
      <Field label="송장번호" required maxLength="40" autoComplete="off" inputMode={courier === '기타' ? 'text' : 'numeric'} value={trackingNo} onChange={(e) => setTrackingNo(e.target.value)} />
      <button className="go wide" disabled={busy}>저장하기</button>
      {canClose && <button type="button" onClick={onDone}>그만두기</button>}
    </form>
  )
}
