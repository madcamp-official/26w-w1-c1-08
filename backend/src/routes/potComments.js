import { Router } from 'express'
import { findComments } from '../comments.js'
import { loadPot } from '../middleware/loadPot.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { text } from '../potInput.js'
import { withPotLock } from '../potLock.js'
import { fail } from '../utils.js'

const router = Router()

// 이 대화를 보거나 쓸 수 있는지 확인하기. 안 되면 [상태 코드, 오류 이름, 문구] 돌려주기
function checkTalk(req, visibility) {
  if (!['public', 'members'].includes(visibility)) {
    return [422, 'VALIDATION_ERROR', '대화 종류를 확인해 주세요.']
  }
  if (visibility === 'members' && req.member?.status !== 'confirmed') {
    return [403, 'FORBIDDEN', '확정된 팟원만 볼 수 있는 대화예요.']
  }
  return null
}

// 대화 보기
router.get('/:id/comments', requireAuth, loadPot, async (req, res) => {
  const { visibility = 'public' } = req.query
  const error = checkTalk(req, visibility)
  if (error) return fail(res, ...error)

  const after = Number(req.query.after ?? 0)
  if (!Number.isInteger(after) || after < 0 || after > 2147483647) {
    return fail(res, 422, 'VALIDATION_ERROR', '마지막으로 본 글 번호를 확인해 주세요.')
  }

  res.json({ comments: await findComments(req.pot.id, visibility, after) })
})

// 글이나 답글 쓰기
router.post('/:id/comments', requireAuth, loadPot, async (req, res) => {
  const { visibility, parentId = null } = req.body ?? {}
  const error = checkTalk(req, visibility)
  if (error) return fail(res, ...error)

  const body = text(req.body.body)
  if (!body || body.length > 200) {
    return fail(res, 422, 'VALIDATION_ERROR', '내용을 200자 안으로 적어 주세요.')
  }

  // 답글은 같은 대화에 있는 글에만, 한 단계까지만 달기
  if (parentId !== null) {
    const comments = await findComments(req.pot.id, visibility)
    const parent = comments.find((c) => c.id === parentId && c.parentId === null)
    if (!parent) return fail(res, 404, 'NOT_FOUND', '답글을 달 글을 찾을 수 없어요.')
  }

  // 한 팟의 글은 한 번에 하나씩 저장해서 번호 순서대로 보이게 하기
  let comment
  await withPotLock(req.pot.id, async (client, pot) => {
    const { rows } = await client.query(
      `INSERT INTO comments (pot_id, user_id, visibility, parent_id, body)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [pot.id, req.user.id, visibility, parentId, body],
    )
    const added = await findComments(pot.id, visibility, rows[0].id - 1, client)
    comment = added[0]
  })

  res.status(201).json({ comment })
})

export default router