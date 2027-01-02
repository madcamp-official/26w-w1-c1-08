import { useState } from 'react'
import { api } from '../api'
import { SAMPLE_CAPTURE } from '../config'
import { won } from '../format'
import { toPage } from '../images'
import { CaptureDrop } from './CaptureInput'

const STEPS = [[0, '사진을 준비하고 있어요'], [2, 'AI가 상품 이름과 가격을 읽고 있어요'], [15, '아직 읽고 있어요. 조금만 더 기다려 주세요'], [35, '조금만 더 기다려 주세요. 길면 1분 30초쯤 걸려요']]
const explain = (message) => message.replace('상품 링크로 담아 주세요', '아래 칸에 직접 적어 주세요')

// 쿠팡, 네이버 같은 쇼핑몰의 상품 화면 캡처를 읽어 팟 만들기 칸을 채웁니다. 쇼핑몰에는 접속하지 않습니다.
// onRead(product, photo): photo는 캡처에서 잘라 낸 상품 사진이고, 없으면 null입니다.
export default function ProductCapture({ open, setOpen, onRead }) {
  const [last, setLast] = useState(null) // 마지막으로 읽은 상품

  const work = async (files) => {
    const { images, crop } = await toPage(files)
    const { product } = await api.readPage(images)
    if (!product) throw new Error('상품 화면을 찾지 못했어요. 상품 이름과 가격이 보이게 다시 캡처해 주세요.')
    return { product, photo: product.photo && (await crop(product.photo).catch(() => null)) } // 사진을 못 잘라도 나머지는 채웁니다.
  }
  const done = ({ product, photo }) => {
    onRead(product, photo)
    setLast({ ...product, photo })
    setOpen(false)
  }

  if (!open) {
    return (
      <section className="box soft stack tight" aria-label="상품 캡처">
        {last && <Result product={last} />}
        <button type="button" onClick={() => setOpen(true)}>{last ? '다른 캡처로 다시 채우기' : '상품 화면 캡처로 채우기'}</button>
      </section>
    )
  }
  return (
    <section className="box soft stack" aria-label="상품 캡처">
      <div>
        <h2>캡처 한 장으로 채워요</h2>
        <p className="sub">쿠팡이나 네이버의 상품 화면을 캡처해 올리면 AI가 이름, 종류, 개수, 가격을 읽고 상품 사진도 잘라 넣어요.</p>
      </div>
      <CaptureDrop label="상품 화면 캡처를 여기에 올려요" steps={STEPS} work={work} onDone={done} explain={explain}
        hint={<>
          <span className="only-pc">Win+Shift+S로 상품 부분만 잘라 캡처한 뒤 Ctrl+V로 붙여 넣으세요. 화면 전체를 캡처하면 글자가 작아져 잘못 읽을 수 있어요. </span>
          상품 사진, 이름, 가격, 배송비가 함께 보이고 내 이름과 주소는 안 보이게 해 주세요.
        </>} />
      {SAMPLE_CAPTURE && <small>체험 모드라 사진을 읽지 않고 예시 상품을 보여 줘요.</small>}
      <button type="button" onClick={() => setOpen(false)}>{last ? '다시 채우지 않기' : '직접 적을게요'}</button>
    </section>
  )
}

// 무엇을 채웠고 무엇을 직접 적어야 하는지 알려 줍니다.
function Result({ product: p }) {
  const missing = [['품목 종류', p.category], ['전체 개수', p.count], ['전체 가격', p.price], ['배송비', p.shippingFee]].filter(([, value]) => value === null).map(([name]) => name)
  return (
    <div role="status" className="stack tight">
      <h2>칸을 채웠어요</h2>
      <p>
        {[p.count && (p.packs > 1 ? `${p.pieces}개씩 ${p.packs}묶음, 모두 ${p.count}개` : `모두 ${p.count}개`), p.price && won(p.price), p.shippingFee !== null && (p.shippingFee ? `배송비 ${won(p.shippingFee)}` : '무료배송')].filter(Boolean).join(' · ')}
      </p>
      {missing.length > 0 && <p>읽지 못한 칸: <b>{missing.join(', ')}</b><br />아래에서 직접 적어 주세요.</p>}
      <small>AI가 잘못 읽을 수 있으니 상품 화면과 같은지 확인해 주세요.{!p.photo && ' 상품 사진은 찾지 못했으니 원하면 아래에서 올려 주세요.'}</small>
    </div>
  )
}
