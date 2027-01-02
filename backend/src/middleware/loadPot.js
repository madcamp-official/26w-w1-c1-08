import { findMember } from '../members.js'
import { findPot } from '../pots.js'
import { fail } from '../utils.js'

export async function loadPot(req, res, next) {
  // 1) 팟 찾기
  const id = Number(req.params.id)
  const pot = Number.isInteger(id) && id > 0 && id <= 2147483647 ? await findPot(id) : undefined
  if (!pot) return fail(res, 404, 'NOT_FOUND', '없는 팟이에요.')

  // 2) 볼 수 있는 팟인지
  const member = await findMember(id, req.user.id)
  const inScope = pot.scope === 'dorm'
    ? pot.dormId === req.user.dormId
    : pot.zoneId === req.user.zoneId
  if (!member && !inScope) return fail(res, 404, 'NOT_FOUND', '없는 팟이에요.')

  // 3) 다음 함수로 넘기기
  req.pot = pot
  req.member = member
  req.isOwner = pot.ownerId === req.user.id
  next()
}