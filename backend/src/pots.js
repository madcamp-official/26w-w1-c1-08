import { pool } from './db.js'
import { photoUrl } from './photos.js'

export async function findPot(id) {
  const { rows } = await pool.query(
    `SELECT p.id, p.category, p.title, p.description, p.scope, p.status, p.deadline,
            p.meet_place AS "meetPlace", p.max_members AS "maxMembers", p.created_at AS "createdAt",
            p.photo_paths AS "photoPaths",
            u.id AS "ownerId", u.nickname AS "ownerNickname",
            d.id AS "dormId", d.name AS "dormName",
            z.id AS "zoneId", z.name AS "zoneName",
            s.product_url AS "productUrl", s.item_price AS "itemPrice",
            s.shipping_fee AS "shippingFee", s.total_qty AS "totalQty",
            s.max_per_person AS "maxPerPerson",
            CEIL((s.item_price + s.shipping_fee)::numeric / s.total_qty)::int AS "unitPrice",
            (SELECT COUNT(*)::int FROM pot_members m
             WHERE m.pot_id = p.id AND m.status = 'confirmed') AS "memberCount",
            (SELECT COALESCE(SUM(m.quantity), 0)::int FROM pot_members m
             WHERE m.pot_id = p.id AND m.status = 'confirmed') AS "joinedQty"
     FROM pots p
     JOIN users u ON u.id = p.owner_id
     JOIN dorms d ON d.id = p.dorm_id
     JOIN zones z ON z.id = d.zone_id
     LEFT JOIN single_item_buys s ON s.pot_id = p.id
     WHERE p.id = $1`,
    [id],
  )
  if (rows.length === 0) return undefined
  const { photoPaths, ...pot } = rows[0]
  return { ...pot, photos: photoPaths.map(photoUrl) }
}