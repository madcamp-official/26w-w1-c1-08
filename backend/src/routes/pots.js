import { Router } from 'express'
import { checkAccount, maskName } from '../accounts.js'
import { pool } from '../db.js'
import { findMembers } from '../members.js'
import { loadPot } from '../middleware/loadPot.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { removePhotos, uploadPhotos } from '../photos.js'
import { checkPot, checkTexts, readPot, text } from '../potInput.js'
import { settleDuePots } from '../potLock.js'
import { isOver } from '../potRules.js'
import { CATEGORY_FILTERS, findPot, findPots, findPotSecrets, SORTS, STATUS_FILTERS } from '../pots.js'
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

  await settleDuePots()
  const pots = await findPots(req.user, { mine, category, scope, status, q, sort, page })
  res.json({ pots, page })
})

router.post('/', requireAuth, async (req, res) => {
  const pot = readPot(req.body ?? {})
  const message = checkPot(pot) ?? (pot.buy ? await checkAccount(pot.account) : null)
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
                         deadline, max_members, bank_id, bank_name, account_number, account_holder,
                         photo_paths, zone_id, recruit_minutes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
       RETURNING id`,
      [req.user.id, pot.category, pot.title, pot.description, req.user.dormId, pot.scope, pot.meetPlace,
        pot.deadline, pot.maxMembers, pot.account?.bankId, pot.account?.bankName, pot.account?.number, pot.account?.holder,
        photoPaths, req.user.zoneId, Math.ceil((pot.deadline - Date.now()) / 60000)],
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

// 팟 상세
router.get('/:id', requireAuth, loadPot, async (req, res) => {
  const { pot, member, isOwner } = req

  // 계좌와 송장은 총대와 참여자에게만
  const isInside = ['holding', 'paid', 'confirmed'].includes(member?.status)
  const secrets = isInside
    ? await findPotSecrets(pot.id)
    : { account: null, courier: null, trackingNo: null }

  // 예금주 이름은 총대 본인에게만 다 보여 주기
  if (secrets.account && !isOwner) {
    secrets.account.holder = maskName(secrets.account.holder)
  }

  // 총대는 신청한 사람까지 모두, 나머지는 확정된 사람만
  const members = await findMembers(pot.id)
  const shown = isOwner
    ? members
    : members
        .filter((m) => m.status === 'confirmed')
        .map(({ id, userId, nickname, quantity, status }) => ({ id, userId, nickname, quantity, status }))

  res.json({ pot: { ...pot, ...secrets }, members: shown, myMembership: member })
})

// 팟 수정
router.patch('/:id', requireAuth, loadPot, async (req, res) => {
  const { pot, isOwner } = req
  if (!isOwner) return fail(res, 403, 'FORBIDDEN', '총대만 할 수 있어요.')
  if (isOver(pot)) {
    return fail(res, 409, 'CLOSED', '끝난 팟은 고칠 수 없어요.')
  }

  const { title, description, meetPlace } = req.body ?? {}
  if (title === undefined && description === undefined && meetPlace === undefined) {
    return fail(res, 422, 'VALIDATION_ERROR', '바꿀 내용을 적어 주세요.')
  }

  const changed = {
    buy: ['single', 'daiso'].includes(pot.category),
    title: title === undefined ? pot.title : text(title),
    description: description === undefined ? pot.description : text(description),
    meetPlace: meetPlace === undefined ? pot.meetPlace : text(meetPlace) || null,
  }
  const message = checkTexts(changed)
  if (message) return fail(res, 422, 'VALIDATION_ERROR', message)

  await pool.query(
    'UPDATE pots SET title = $1, description = $2, meet_place = $3 WHERE id = $4',
    [changed.title, changed.description, changed.meetPlace, pot.id],
  )
  res.json({ pot: await findPot(pot.id) })
})

export default router