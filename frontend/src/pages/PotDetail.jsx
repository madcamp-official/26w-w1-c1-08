import { Link, useParams } from 'react-router'
import { api } from '../api'
import { useAuth } from '../auth'
import { KINDS, REAL_POT, SHIPPING_FEE, stagesOf } from '../config'
import { dateTime, shopName, won } from '../format'
import { useLoad, useWide } from '../hooks'
import HostPanel from '../components/HostPanel'
import ManagePanel from '../components/ManagePanel'
import JoinPanel from '../components/JoinPanel'
import { KindIcon } from '../components/KindIcon'
import MyPanel from '../components/MyPanel'
import Notice, { noticeOf } from '../components/Notice'
import Parcel from '../components/Parcel'
import { Gallery } from '../components/Photos'
import People from '../components/People'
import RealMine from '../components/RealMine'
import PotTabs, { usePotTab } from '../components/PotTabs'
import { Progress, scopeName, Seats, StageTag } from '../components/PotCard'
import TalkPanel from '../components/TalkPanel'
import { MyReceipt } from '../components/Receipt'
import { LoadError } from '../components/ui'

export default function PotDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  // 다른 사람이 입금하거나 확인한 것이 보이도록 10초마다 다시 읽습니다.
  const { data: pot, error, reload } = useLoad(() => api.pot(id), [id, user?.id], 10000)
  const wide = useWide()
  const notice = pot && user !== undefined ? noticeOf(pot, user) : null
  const blocked = Boolean(notice?.[2]) // 참여할 수 없는 팟
  const { tabs, tab, open } = usePotTab(pot, blocked)

  if (!pot) return <div className="main">{error ? <LoadError error={error} retry={reload} /> : <p>불러오는 중이에요.</p>}</div>

  const daisoHost = pot.isHost && pot.buyType === 'DAISO' // 총대가 담은 상품은 '모인 상품'에서 보고 고칩니다.
  const key = `${pot.id}-${user?.id}` // 팟이나 사람이 바뀌면 입력하던 내용을 비웁니다.
  return (
    <div className="main cols" data-tab={tab}>
      {tab !== 'info' && <p className="pot-mini"><b>{pot.title}</b><StageTag pot={pot} /></p>}
      <PotInfo pot={pot} onJoin={(!pot.me || pot.me.status === 'rejected' || (daisoHost && !pot.me.items.length)) && pot.stage === 'RECRUITING' && !pot.isFull && !blocked ? () => open(daisoHost ? 'work' : 'mine') : null}>{!wide && <Notice notice={notice} />}</PotInfo>
      <div className="stack side">
        {wide && <Notice notice={notice} />}
        {REAL_POT && pot.isHost && <ManagePanel key={`manage-${key}`} pot={pot} reload={reload} />}
        {!REAL_POT && pot.isHost && <HostPanel key={`host-${key}`} pot={pot} reload={reload} />}
        {pot.kind === 'BUY' && pot.stage === 'SHIPPING' && (pot.isHost || (pot.me && !pot.me.left)) && <div data-in={pot.isHost ? 'work' : 'mine'}><Parcel key={`parcel-${key}`} pot={pot} reload={reload} /></div>}
        {REAL_POT && !pot.isHost && <div className="part" data-in="mine"><RealMine key={`mine-${key}`} pot={pot} blocked={blocked} reload={reload} /></div>}
        {!REAL_POT && <div className="part" data-in="mine">
          {pot.kind === 'BUY' && !pot.isHost && pot.me && !pot.me.left && <MyReceipt key={`receipt-${key}`} pot={pot} reload={reload} />}
          {pot.me && !daisoHost && <MyPanel pot={pot} reload={reload} />}
          {(!pot.me || pot.me.left) && !blocked && !daisoHost && <JoinPanel key={`join-${key}`} pot={pot} reload={reload} />}
        </div>}
      </div>
      <div className="stack talk" data-in="talk"><TalkPanel key={`talk-${key}`} pot={pot} /></div>
      <PotTabs tabs={tabs} tab={tab} open={open} />
    </div>
  )
}

function PotInfo({ pot, onJoin, children }) {
  const stages = stagesOf(pot.kind)
  const now = stages.findIndex(([key]) => key === (pot.stage === 'DECIDING' ? 'RECRUITING' : pot.stage))
  return (
    <div className="stack" data-in="info">
      <div className="pot-head">
      <p><Link className="btn" to="/">목록으로</Link></p>
      <div className="row l">
        <KindIcon kind={pot.kind} />
        <span className="tag">{KINDS[pot.kind]}{pot.buyType === 'DAISO' && ' · 다이소'}</span>
        <StageTag pot={pot} />
      </div>
      </div>
      <h1 className="pot-title">{pot.title}</h1>
      {pot.photos?.length > 0 && <Gallery photos={pot.photos} title={pot.title} />}
      <ol className="steps">{stages.map(([key, name], i) => <li key={key} className={i <= now ? 'on' : ''} aria-current={i === now ? 'step' : undefined}>{name}</li>)}</ol>
      {children}
      {pot.kind === 'BUY' && (
        <div className="box soft">
          <Progress pot={pot} />
          {pot.buyType === 'DAISO' && ['RECRUITING', 'DECIDING'].includes(pot.stage) && <small>3만 원이 안 되면 총대가 배송비({won(SHIPPING_FEE)})를 어떻게 할지, 모집 기간을 연장할지 정해요.</small>}
        </div>
      )}
      {pot.description && <p className="pre">{pot.description}</p>}
      <dl>
        <dt className="only-pc">총대</dt><dd className="only-pc">{pot.host.nickname}</dd>
        <dt>모집 범위</dt><dd>{scopeName(pot)}</dd>
        <dt>만날 장소</dt><dd>{pot.place ?? '아직 정하지 않았어요'}</dd>
        <dt>모집 마감</dt><dd>{dateTime(pot.deadlineAt)}</dd>
        {pot.buyType === 'SINGLE' ? (
          <>
            <dt>전체 금액</dt><dd>{won(pot.itemPrice + pot.shippingFee)} <small>상품 {won(pot.itemPrice)}, 배송비 {pot.shippingFee ? won(pot.shippingFee) : '없음'}</small></dd>
            {pot.category && <><dt>품목</dt><dd>{pot.category}</dd></>}
            {REAL_POT && pot.perUserLimit && <><dt>한 사람당</dt><dd>{pot.perUserLimit}개까지</dd></>}
            <dt>상품</dt><dd><a href={pot.link} target="_blank" rel="noopener noreferrer">{shopName(pot.link)}에서 보기</a></dd>
          </>
        ) : (
          <><dt>인원</dt><dd><Seats pot={pot} /></dd></>
        )}
      </dl>
      <People pot={pot} />
      {onJoin && <button type="button" className="go wide only-phone" onClick={onJoin}>{pot.isHost ? '내 몫 담기' : '참여하기'}</button>}
    </div>
  )
}
