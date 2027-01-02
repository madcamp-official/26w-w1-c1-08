import { pool } from './db.js'
import { findMembers } from './members.js'
import { text } from './potInput.js'
import { sentShipping } from './potRules.js'
import { addRefund } from './refunds.js'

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

// 확정된 사람들의 상품을 같은 것끼리 합친 주문 목록
export async function findOrder(potId, db = pool) {
  const { rows } = await db.query(
    `SELECT i.item_key AS "key", MIN(i.pd_no) AS "pdNo", MIN(i.name) AS "name",
            MIN(i.image_url) AS "imageUrl", SUM(i.quantity)::int AS "quantity",
            SUM(i.price * i.quantity)::int AS "amount", BOOL_AND(i.in_cart) AS "inCart"
     FROM daiso_items i
     JOIN pot_members m ON m.id = i.member_id
     WHERE m.pot_id = $1 AND m.status = 'confirmed'
     GROUP BY i.item_key
     ORDER BY MIN(i.id)`,
    [potId],
  )
  return rows
}

// 품절된 상품 빼기. 남은 수량은 먼저 참여한 사람부터 갖고, 못 산 만큼은 환불 목록에 넣기
export async function cutItems(client, pot, soldOut) {
  const left = new Map(soldOut.map((item) => [item.key, item.left]))
  const members = (await findMembers(pot.id, client))
    .filter((m) => m.status === 'confirmed')
    .sort((a, b) => a.createdAt - b.createdAt)

  for (const member of members) {
    let cutAmount = 0 // 못 산 상품값
    let keptCount = 0 // 그대로 사는 개수
    for (const item of member.items) {
      const keep = left.has(item.key) ? Math.min(item.quantity, left.get(item.key)) : item.quantity
      if (left.has(item.key)) left.set(item.key, left.get(item.key) - keep)
      cutAmount += item.price * (item.quantity - keep)
      keptCount += keep

      if (keep === 0) {
        await client.query('DELETE FROM daiso_items WHERE id = $1', [item.id])
      } else if (keep < item.quantity) {
        await client.query('UPDATE daiso_items SET quantity = $1 WHERE id = $2', [keep, item.id])
      }
    }

    // 총대는 돈을 보내지 않아서 환불할 것이 없음
    if (member.userId === pot.ownerId) continue
    await addRefund(client, pot, member, cutAmount + sentShipping(member))
    if (keptCount === 0) {
      await client.query(`UPDATE pot_members SET status = 'left' WHERE id = $1`, [member.id])
    }
  }
}
