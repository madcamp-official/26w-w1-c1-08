import { Link, useParams } from 'react-router'
import { api } from '../api'
import { useAuth } from '../auth'
import { KINDS, SHIPPING_FEE, stagesOf } from '../config'
import { dateTime, won } from '../format'
import { useLoad } from '../hooks'
import HostPanel from '../components/HostPanel'
import JoinPanel from '../components/JoinPanel'
import { KindIcon } from '../components/KindIcon'
import MyPanel from '../components/MyPanel'
import { Progress, scopeName, StageTag } from '../components/PotCard'
import TalkPanel from '../components/TalkPanel'
import { LoadError, Person } from '../components/ui'

const CANCEL_TEXT = { DEADLINE: '모집 시간이 지나 자동으로 취소됐어요.', HOST: '총대가 팟을 취소했어요.' }

export default function PotDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  // 다른 사람이 입금하거나 확인한 것이 보이도록 10초마다 다시 읽습니다.
  const { data: pot, error, reload } = useLoad(() => api.pot(id), [id, user?.id], 10000)

  if (!pot) return <div className="main">{error ? <LoadError error={error} retry={reload} /> : <p>불러오는 중이에요.</p>}</div>

  const key = `${pot.id}-${user?.id}` // 팟이나 사람이 바뀌면 입력하던 내용을 비웁니다.
  return (
    <div className="main cols">
      <PotInfo pot={pot} />
      <div className="stack">
        {pot.isHost && <HostPanel key={`host-${key}`} pot={pot} reload={reload} />}
        {pot.me ? <MyPanel pot={pot} reload={reload} /> : <JoinPanel key={`join-${key}`} pot={pot} reload={reload} />}
        <TalkPanel key={`talk-${key}`} pot={pot} />
      </div>
    </div>
  )
}

function PotInfo({ pot }) {
  const stages = stagesOf(pot.kind)
  const now = stages.findIndex(([key]) => key === pot.stage)
  return (
    <div className="stack">
      <p><Link className="btn" to="/">목록으로</Link></p>
      <div className="row l">
        <KindIcon kind={pot.kind} />
        <span className="tag">{KINDS[pot.kind]}{pot.buyType === 'DAISO' && ' · 다이소'}</span>
        <StageTag pot={pot} />
      </div>
      <h1 className="pot-title">{pot.title}</h1>
      {pot.stage === 'CANCELED'
        ? <div className="box soft"><b>{CANCEL_TEXT[pot.cancelReason]}</b></div>
        : <ol className="steps">{stages.map(([key, name], i) => <li key={key} className={i <= now ? 'on' : ''} aria-current={i === now ? 'step' : undefined}>{name}</li>)}</ol>}
      {pot.kind === 'BUY' && (
        <div className="box soft">
          <Progress pot={pot} />
          {pot.buyType === 'DAISO' && <small>{pot.splitShipping ? `3만 원이 안 되면 배송비 ${won(SHIPPING_FEE)}을 나눠 내요.` : '배송비가 생기면 총대가 내요.'}</small>}
        </div>
      )}
      {pot.description && <p className="pre">{pot.description}</p>}
      <dl>
        <dt>총대</dt><dd>{pot.host.nickname}</dd>
        <dt>모집 범위</dt><dd>{scopeName(pot)}</dd>
        <dt>만날 장소</dt><dd>{pot.place}</dd>
        <dt>마감</dt><dd>{dateTime(pot.deadlineAt)}</dd>
        {pot.buyType === 'SINGLE' ? (
          <>
            <dt>품목</dt><dd>{pot.category}</dd>
            <dt>상품</dt><dd><a href={pot.link} target="_blank" rel="noopener noreferrer">상품 페이지 보기</a></dd>
          </>
        ) : (
          <><dt>인원</dt><dd>{pot.memberCount}/{pot.maxMembers}명</dd></>
        )}
      </dl>
      <div className="row l wrapr">{pot.members.map((m) => <Person key={m.id} name={m.user.nickname} />)}</div>
    </div>
  )
}
