import { findMember } from '../members.js'
import { withPotLock } from '../potLock.js'
import { isDue } from '../potRules.js'
import { findPot } from '../pots.js'
import { fail } from '../utils.js'

export async function loadPot(req, res, next) {
  // 1) 팟 찾기
  const id = Number(req.params.id)
  let pot = Number.isInteger(id) && id > 0 && id <= 2147483647 ? await findPot(id) : undefined
  if (!pot) return fail(res, 404, 'NOT_FOUND', '없는 팟이에요.')

  // 2) 시간이 지났으면 상태부터 바꾸기
  if (isDue(pot)) pot = await withPotLock(id, (client, settled) => settled)

  // 3) 볼 수 있는 팟인지
  const member = await findMember(id, req.user.id)
  const inScope = pot.scope === 'dorm'
    ? pot.dormId === req.user.dormId
    : pot.zoneId === req.user.zoneId
  if (!member && !inScope) return fail(res, 404, 'NOT_FOUND', '없는 팟이에요.')

  // 4) 다음 함수로 넘기기
  req.pot = pot
  req.member = member
  req.isOwner = pot.ownerId === req.user.id
  next()
}