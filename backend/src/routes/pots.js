import { Router } from 'express'
import { pool } from '../db.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { removePhotos, uploadPhotos } from '../photos.js'
import { checkPot, readPot } from '../potInput.js'
import { CATEGORY_FILTERS, findPot, findPots, SORTS, STATUS_FILTERS } from '../pots.js'
import { fail } from '../utils.js'

const router = Router()

router.get('/', requireAuth, async (req, res) => {
  const mine = req.query.mine === 'true'
  const {
    category = 'all',
    scope = null,
    status = mine ? 'all' : 'recruiting',
    sort = 'latest',
  } = req.query
  const q = String(req.query.q ?? '').trim()
  const page = Number(req.query.page ?? 1)

  const valid = Object.hasOwn(CATEGORY_FILTERS, category)
    && [null, 'dorm', 'zone'].includes(scope)
    && Object.hasOwn(STATUS_FILTERS, status)
    && Object.hasOwn(SORTS, sort)
    && q.length <= 50
    && Number.isInteger(page) && page >= 1 && page <= 1000
  if (!valid) return fail(res, 422, 'VALIDATION_ERROR', '검색 조건을 확인해 주세요.')

  const pots = await findPots(req.user, { mine, category, scope, status, q, sort, page })
  res.json({ pots, page })
})

router.post('/', requireAuth, async (req, res) => {
  const pot = readPot(req.body ?? {})
  const message = checkPot(pot)
  if (message) return fail(res, 422, 'VALIDATION_ERROR', message)
  if (pot.scope === 'dorm' && req.user.dormId === null) {
    return fail(res, 422, 'VALIDATION_ERROR', '자취생은 같은 권역 팟만 만들 수 있어요.')
  }

  const photoPaths = await uploadPhotos(req.supabase, req.user.id, pot.photos)

  let client
  let potId
  try {
    client = await pool.connect()
    await client.query('BEGIN')

    // 1) 팟
    const { rows } = await client.query(
      `INSERT INTO pots (owner_id, category, title, description, dorm_id, scope, meet_place,
                         deadline, max_members, account_bank, account_number, account_holder,
                         photo_paths, zone_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       RETURNING id`,
      [req.user.id, pot.category, pot.title, pot.description, req.user.dormId, pot.scope, pot.meetPlace,
        pot.deadline, pot.maxMembers, pot.bank, pot.accountNumber, pot.accountHolder,
        photoPaths, req.user.zoneId],
    )
    potId = rows[0].id

    // 2) 단일 품목 정보
    if (pot.single) {
      await client.query(
        `INSERT INTO single_item_buys (pot_id, product_url, item_price, shipping_fee, total_qty, max_per_person)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [potId, pot.productUrl, pot.itemPrice, pot.shippingFee, pot.totalQty, pot.maxPerPerson],
      )
    }

    // 3) 총대를 첫 번째 팟원으로
    await client.query(
      `INSERT INTO pot_members (pot_id, user_id, quantity, status)
       VALUES ($1, $2, $3, 'confirmed')`,
      [potId, req.user.id, pot.ownerQuantity],
    )

    await client.query('COMMIT')
  } catch (err) {
    await client?.query('ROLLBACK')
    await removePhotos(req.supabase, photoPaths)
    throw err
  } finally {
    client?.release()
  }

  res.status(201).json({ pot: await findPot(potId) })
})

export default router