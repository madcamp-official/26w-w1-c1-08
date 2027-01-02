import { useState } from 'react'
import script from '../daisoScript.js?raw'
import { useWide } from '../hooks'
import { CopyButton } from './ui'

const hasNumber = (row) => /^\d+$/.test(row.pdNo ?? '') // 캡처로 담은 상품은 다이소몰 번호가 없을 수 있습니다.
const listOf = (rows) => JSON.stringify(rows.map(({ pdNo, name, quantity }) => ({ pdNo, name, quantity })))

// 콘솔 방식: 상품 목록까지 붙여, 콘솔에 넣으면 바로 실행되게 합니다.
const scriptFor = (rows) => `(${script.trim()})(${listOf(rows)})`

// 북마크 방식: 한 번만 등록하는 북마크 주소입니다. 주소를 2048자까지만 받는 브라우저가 있어서,
// 실제 코드는 우리 사이트의 /daiso-cart.js(vite.config.js가 만듦)에서 불러옵니다. 사이트 주소가 바뀌면 북마크를 다시 만들어야 합니다.
const loader = `(()=>{const s=document.createElement('script');s.src='${location.origin}/daiso-cart.js?'+Date.now();s.onerror=()=>alert('담기 코드를 불러오지 못했어요.');document.body.append(s)})()`
const BOOKMARK = `javascript:${encodeURIComponent(loader)}`
const BOOKMARK_NAME = '장바구니 자동담기'

const WAYS = { bookmark: '북마크 방식', console: '콘솔 방식(PC 전용)' }

// 다이소몰 장바구니에 상품을 한 번에 담는 스크립트와 사용법. rows는 아직 담지 않은 상품입니다.
export default function AutoCart({ rows }) {
  const [open, setOpen] = useState(false)
  const wide = useWide() // 콘솔 방식은 컴퓨터에서만 되므로 휴대폰에서는 고르는 버튼도 숨깁니다.
  const [way, setWay] = useState('bookmark')
  const ready = rows.filter(hasNumber)
  const manual = rows.filter((r) => !hasNumber(r))
  if (!ready.length) return null

  return (
    <>
      <button type="button" className="wide" aria-expanded={open} onClick={() => setOpen(!open)}>자동으로 담기</button>
      {open && (
        <section className="say stack tight" aria-label="자동 담기 사용법">
          <h3>자동 담기 사용법</h3>
          <div className="ways only-pc" role="group" aria-label="담는 방식">
            {Object.entries(WAYS).map(([key, label]) => (
              <button key={key} type="button" aria-pressed={way === key} onClick={() => setWay(key)}>{label}</button>
            ))}
          </div>
          {way === 'bookmark' || !wide ? <ByBookmark rows={ready} /> : <ByConsole rows={ready} />}
          <small>한 번만 실행해 주세요. 다시 실행하면 같은 상품이 또 담겨요. ‘담았어요’로 표시한 상품은 복사할 때 빠져요.</small>
          {manual.length > 0 && <p className="sub">상품 번호가 없어 직접 담아야 해요: {manual.map((r) => `${r.name} ${r.quantity}개`).join(', ')}</p>}
        </section>
      )}
    </>
  )
}

const DaisoLink = ({ children }) => <a href="https://www.daisomall.co.kr" target="_blank" rel="noopener noreferrer">{children}</a>

// 처음 쓰는 사람과 북마크를 만들어 둔 사람의 안내를 나눠, 고른 것만 보여 줍니다.
function ByBookmark({ rows }) {
  const [step, setStep] = useState('first') // 보고 있는 안내: 'first', 'ready'
  const pick = (key) => ({ type: 'button', 'aria-pressed': step === key, onClick: () => setStep(key) })
  return (
    <>
      <p>컴퓨터와 휴대폰 모두 돼요. <b>다이소몰에 로그인한 브라우저</b>에서 해야 하고, 다이소몰 앱에서는 쓸 수 없어요.</p>
      <p><b>삼성 인터넷에서는 북마크가 실행되지 않아요.</b> 갤럭시에서는 크롬을 써 주세요.</p>
      <div className="ways" role="group" aria-label="북마크를 만들었나요?">
        <button {...pick('first')}>처음이에요</button>
        <button {...pick('ready')}>북마크가 있어요</button>
      </div>
      {step === 'first' && (
        <>
          <ol className="guide">
            <li>아래 버튼으로 북마크 주소를 복사해 주세요.</li>
            <li>지금 이 페이지를 북마크에 추가해 주세요.</li>
            <li>추가한 북마크를 편집해서 이름은 <b>{BOOKMARK_NAME}</b>, 주소는 아래에서 복사한 주소로 바꿔 주세요.</li>
            <li>다 만들었으면 위의 <b>북마크가 있어요</b>를 눌러 주세요.</li>
          </ol>
          <CopyButton className="go wide" text={BOOKMARK}>북마크 주소 복사하기</CopyButton>
        </>
      )}
      {step === 'ready' && (
        <>
          <ol className="guide">
            <li>아래 버튼으로 상품 목록을 복사해 주세요.</li>
            <li><DaisoLink>다이소몰(daisomall.co.kr)</DaisoLink>을 열고 로그인했는지 확인해 주세요.<br /><small>⚠️ 앱이 열리면 브라우저에서 다시 열어 주세요.</small></li>
            <li>
              다이소몰 화면에서 <b>{BOOKMARK_NAME}</b> 북마크를 실행해 주세요.
              <ul>
                <li>컴퓨터: 북마크바에서 눌러요.</li>
                <li>아이폰 사파리: 책갈피에서 눌러요.</li>
                <li>안드로이드 크롬: 주소창에 <b>{BOOKMARK_NAME}</b>를 입력하고, 아래에 나온 줄 중 <b>javascript:</b>로 시작하는 것을 눌러요.<br /><small>⚠️ 삼성 인터넷은 안 돼요.</small></li>
              </ul>
            </li>
            <li>화면에 뜬 창에 상품 목록을 붙여 넣고 <b>장바구니에 담기</b>를 눌러 주세요.</li>
            <li>다이소몰 장바구니를 확인하고, 모두 담겼으면 여기에서 ‘모두 담았어요’를, 일부만 담겼으면 담긴 상품만 ‘담았어요’를 눌러 주세요.</li>
          </ol>
          <CopyButton className="go wide" text={listOf(rows)}>상품 목록 복사하기 ({rows.length}가지)</CopyButton>
        </>
      )}
    </>
  )
}

function ByConsole({ rows }) {
  return (
    <>
      <p>컴퓨터에서만 돼요. <b>다이소몰에 로그인한 브라우저</b>에서 해야 해요.</p>
      <ol className="guide">
        <li>스크립트를 복사해 주세요.</li>
        <li><DaisoLink>다이소몰(daisomall.co.kr)</DaisoLink>을 열고 로그인했는지 확인해 주세요.</li>
        <li>다이소몰 탭에서 <b>F12</b>(맥은 <b>⌥⌘I</b>)를 누르고 <b>콘솔(Console)</b>을 골라 주세요.</li>
        <li>스크립트를 붙여 넣고 <b>Enter</b>를 눌러 주세요. 처음에는 브라우저가 붙여넣기를 막을 수 있어요. 그러면 <b>allow pasting</b>을 직접 입력하고 Enter를 누른 뒤 다시 붙여 넣어 주세요.</li>
        <li>다이소몰 장바구니를 확인하고, 모두 담겼으면 여기에서 ‘모두 담았어요’를, 일부만 담겼으면 담긴 상품만 ‘담았어요’를 눌러 주세요.</li>
      </ol>
      <CopyButton className="go wide" text={scriptFor(rows)}>스크립트 복사하기 ({rows.length}가지)</CopyButton>
    </>
  )
}
