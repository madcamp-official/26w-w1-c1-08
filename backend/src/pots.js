import { pool } from './db.js'
import { NOT_EXPIRED } from './members.js'
import { photoUrl } from './photos.js'
import { extendHours } from './potRules.js'

const PAGE_SIZE = 20

// 팟 하나에서 꺼낼 칸들
const COLUMNS = `
  p.id, p.category, p.title, p.description, p.scope, p.status, p.deadline,
  p.meet_place AS "meetPlace", p.max_members AS "maxMembers", p.created_at AS "createdAt",
  p.photo_paths AS "photoPaths", p.decide_until AS "decideUntil",
  p.cancel_reason AS "cancelReason", p.recruit_minutes AS "recruitMinutes",
  p.receive_until AS "receiveUntil", p.split_until AS "splitUntil", p.reopened,
  u.id AS "ownerId", u.nickname AS "ownerNickname",
  d.id AS "dormId", d.name AS "dormName",
  z.id AS "zoneId", z.name AS "zoneName",
  s.product_url AS "productUrl", s.item_price AS "itemPrice",
  s.shipping_fee AS "shippingFee", s.total_qty AS "totalQty",
  s.max_per_person AS "maxPerPerson",
  CEIL((s.item_price + s.shipping_fee)::numeric / s.total_qty)::int AS "unitPrice",
  (SELECT COALESCE(SUM(i.price * i.quantity), 0)::int
   FROM daiso_items i JOIN pot_members m ON m.id = i.member_id
   WHERE m.pot_id = p.id AND m.status = 'confirmed') AS "itemAmount",
  (SELECT COUNT(*)::int FROM pot_members m
   WHERE m.pot_id = p.id AND m.status = 'confirmed') AS "memberCount",
  (SELECT COALESCE(SUM(m.quantity), 0)::int FROM pot_members m
   WHERE m.pot_id = p.id AND m.status = 'confirmed') AS "joinedQty",
  (SELECT COUNT(*)::int FROM pot_members m
   WHERE m.pot_id = p.id AND m.status IN ('holding', 'paid') AND ${NOT_EXPIRED}) AS "waitingCount",
  (SELECT COALESCE(SUM(m.quantity), 0)::int FROM pot_members m
   WHERE m.pot_id = p.id AND m.status IN ('holding', 'paid') AND ${NOT_EXPIRED}) AS "waitingQty"`

const TABLES = `
  pots p
  JOIN users u ON u.id = p.owner_id
  JOIN zones z ON z.id = p.zone_id
  LEFT JOIN dorms d ON d.id = p.dorm_id
  LEFT JOIN single_item_buys s ON s.pot_id = p.id`

// 지금 모집 중인지
const IS_OPEN = `(p.status = 'recruiting' AND p.deadline > now())`

// 고를 수 있는 조건과 그에 맞는 SQL
export const CATEGORY_FILTERS = {
  all: null,
  buy: ['single', 'daiso'],
  single: ['single'],
  daiso: ['daiso'],
  delivery: ['delivery'],
  laundry: ['laundry'],
  etc: ['etc'],
}
export const STATUS_FILTERS = {
  all: 'TRUE',
  recruiting: IS_OPEN,
  closed: `(p.status IN ('recruiting', 'waiting', 'ordering', 'shipping', 'ongoing', 'refunding') AND NOT ${IS_OPEN})`,
  done: `p.status = 'done'`,
  canceled: `p.status = 'canceled'`,
}
export const SORTS = {
  latest: 'p.id DESC',
  deadline: `${IS_OPEN} DESC, p.deadline, p.id DESC`,
}

// 사진 위치를 주소로 바꾸고, 더 연장할 수 있는 시간 붙이기
function toPot({ photoPaths, ...pot }) {
  return { ...pot, photos: photoPaths.map(photoUrl), extendHours: extendHours(pot) }
}

export async function findPot(id, db = pool) {
  const { rows } = await db.query(`SELECT ${COLUMNS} FROM ${TABLES} WHERE p.id = $1`, [id])
  return rows.length === 0 ? undefined : toPot(rows[0])
}

export async function findPots(user, { mine, category, scope, status, q, sort, page }) {
  const { rows } = await pool.query(
    `SELECT ${COLUMNS},
            (SELECT m.status FROM pot_members m
             WHERE m.pot_id = p.id AND m.user_id = $1 AND ${NOT_EXPIRED}) AS "myStatus"
     FROM ${TABLES}
     WHERE CASE
             WHEN $2::boolean THEN EXISTS (
               SELECT 1 FROM pot_members m WHERE m.pot_id = p.id AND m.user_id = $1 AND ${NOT_EXPIRED})
             ELSE (p.scope = 'dorm' AND p.dorm_id = $3)
               OR (p.scope = 'zone' AND p.zone_id = $4)
           END
       AND ($5::text[] IS NULL OR p.category = ANY($5::text[]))
       AND ($6::text IS NULL OR p.scope = $6)
       AND (strpos(lower(p.title), lower($7)) > 0
         OR strpos(lower(coalesce(p.meet_place, '')), lower($7)) > 0
         OR strpos(lower(u.nickname), lower($7)) > 0)
       AND ${STATUS_FILTERS[status]}
     ORDER BY ${SORTS[sort]}
     LIMIT ${PAGE_SIZE} OFFSET $8`,
    [user.id, mine, user.dormId, user.zoneId, CATEGORY_FILTERS[category], scope, q, (page - 1) * PAGE_SIZE],
  )
  return rows.map(toPot)
}

// 계좌와 송장. 총대와 참여자에게만 보여 줄 정보
export async function findPotSecrets(id) {
  const { rows } = await pool.query(
    `SELECT p.bank_id AS "bankId", COALESCE(b.name, p.bank_name) AS "bankName",
            p.account_number AS "number", p.account_holder AS "holder",
            p.courier, p.tracking_no AS "trackingNo"
     FROM pots p
     LEFT JOIN banks b ON b.id = p.bank_id
     WHERE p.id = $1`,
    [id],
  )
  const { courier, trackingNo, ...account } = rows[0]
  return { account: account.number ? account : null, courier, trackingNo }
}