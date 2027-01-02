import { checkPhotos } from './photos.js'

const CATEGORIES = ['single', 'daiso', 'delivery', 'laundry', 'etc']
const HOUR = 60 * 60 * 1000

export const text = (value) => String(value ?? '').trim()
const isInt = (value, min, max) => Number.isInteger(value) && value >= min && value <= max
const isUrl = (value) => URL.canParse(value) && ['http:', 'https:'].includes(new URL(value).protocol)

export function readPot(body) {
  const buy = body.category === 'single' || body.category === 'daiso'
  const single = body.category === 'single'
  return {
    buy,
    single,
    category: body.category,
    title: text(body.title),
    description: text(body.description),
    scope: body.scope,
    meetPlace: text(body.meetPlace) || null,
    deadline: new Date(body.deadline ?? ''),
    maxMembers: single ? null : body.maxMembers ?? null,
    bank: buy ? text(body.account?.bank) : null,
    accountNumber: buy ? text(body.account?.number) : null,
    accountHolder: buy ? text(body.account?.holder) : null,
    photos: buy ? body.photos ?? [] : [],
    productUrl: text(body.singleItem?.productUrl),
    itemPrice: body.singleItem?.itemPrice,
    shippingFee: body.singleItem?.shippingFee ?? 0,
    totalQty: body.singleItem?.totalQty,
    maxPerPerson: body.singleItem?.maxPerPerson ?? null,
    ownerQuantity: single ? body.singleItem?.ownerQuantity : 0,
  }
}

export function checkTexts(pot) {
  if (!pot.title || pot.title.length > 100) return '제목은 1~100자로 적어 주세요.'
  if (pot.description.length > 2000) return '설명은 2000자까지 적을 수 있어요.'
  if (pot.meetPlace?.length > 100) return '장소는 100자까지 적을 수 있어요.'
  if (pot.buy && !pot.meetPlace) return '나눌 장소를 적어 주세요.'
  return null
}

export function checkPot(pot) {
  if (!CATEGORIES.includes(pot.category)) return '카테고리를 골라 주세요.'

  const textMessage = checkTexts(pot)
  if (textMessage) return textMessage

  if (!['dorm', 'zone'].includes(pot.scope)) return '모집 범위를 골라 주세요.'
  if (pot.category === 'laundry' && pot.scope !== 'dorm') return '세탁은 같은 기숙사끼리만 모집할 수 있어요.'

  const left = pot.deadline.getTime() - Date.now()
  if (!(left > 0)) return '마감은 지금보다 늦은 시간으로 정해 주세요.'
  if (left > (pot.buy ? 7 * 24 : 24) * HOUR) return `마감은 지금부터 ${pot.buy ? '7일' : '24시간'} 안으로 정해 주세요.`

  const needMax = !pot.buy || pot.maxMembers !== null
  if (!pot.single && needMax && !isInt(pot.maxMembers, 2, 100)) return '최대 인원은 2~100명으로 적어 주세요.'

  if (pot.buy) {
    if (!pot.bank || pot.bank.length > 30) return '은행을 적어 주세요.'
    if (!pot.accountNumber || pot.accountNumber.length > 40) return '계좌번호를 적어 주세요.'
    if (!pot.accountHolder || pot.accountHolder.length > 30) return '예금주를 적어 주세요.'
  }

  const photoMessage = checkPhotos(pot.photos)
  if (photoMessage) return photoMessage

  if (pot.single) {
    if (!isUrl(pot.productUrl)) return '상품 링크를 적어 주세요.'
    if (!isInt(pot.itemPrice, 1, 100000000)) return '물품가를 적어 주세요.'
    if (!isInt(pot.shippingFee, 0, 1000000)) return '배송비를 확인해 주세요.'
    if (!isInt(pot.totalQty, 2, 1000)) return '전체 수량은 2~1000개로 적어 주세요.'
    if (pot.maxPerPerson !== null && !isInt(pot.maxPerPerson, 1, pot.totalQty)) return '1인 최대 개수를 확인해 주세요.'
    if (!isInt(pot.ownerQuantity, 0, pot.totalQty - 1)) return '총대가 가질 수량을 확인해 주세요.'
  }
  return null
}