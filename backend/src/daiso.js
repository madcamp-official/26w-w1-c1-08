import { text } from './potInput.js'

const MAX_ITEMS = 50
const IMAGE_URL = 'https://cdn.daisomall.co.kr/'

// 프론트가 보낸 상품 목록에서 필요한 값만 꺼내기. 사진은 다이소몰 것만 남기기
export function readItems(list) {
  if (!Array.isArray(list)) return null
  return list.map((item) => ({
    pdNo: text(item?.pdNo) || null,
    name: text(item?.name),
    price: item?.price,
    imageUrl: text(item?.imageUrl).startsWith(IMAGE_URL) ? text(item.imageUrl) : null,
    quantity: item?.quantity,
  }))
}

// 상품 목록이 맞는지 확인하기. 틀리면 문구를, 맞으면 null을 돌려주기
export function checkItems(items) {
  if (!items) return '상품을 골라 주세요.'
  if (items.length > MAX_ITEMS) return `상품은 ${MAX_ITEMS}가지까지 담을 수 있어요.`

  for (const { pdNo, name, price, quantity } of items) {
    if (pdNo && !/^[0-9]{1,20}$/.test(pdNo)) return '상품 번호를 확인해 주세요.'
    if (!name || name.length > 200) return '상품 이름을 200자 안으로 적어 주세요.'
    if (!Number.isInteger(price) || price < 1 || price > 100000) return '가격은 1~100,000원으로 적어 주세요.'
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) return '수량은 1~99개로 적어 주세요.'
  }

  // 번호가 같으면 같은 상품. 번호가 없으면 이름과 가격으로 비교하기
  const keys = items.map((item) => item.pdNo ?? `${item.name}/${item.price}`)
  if (new Set(keys).size !== keys.length) return '같은 상품은 한 줄로 담아 주세요.'
  return null
}

// 한 사람이 담은 상품을 통째로 바꾸기
export async function saveItems(client, memberId, items) {
  await client.query('DELETE FROM daiso_items WHERE member_id = $1', [memberId])
  for (const { pdNo, name, price, imageUrl, quantity } of items) {
    await client.query(
      `INSERT INTO daiso_items (member_id, pd_no, name, price, image_url, quantity)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [memberId, pdNo, name, price, imageUrl, quantity],
    )
  }
}
