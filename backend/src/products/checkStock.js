// 다이소몰에서 지금 택배로 살 수 있는지 상품 번호로 확인합니다. 상품 페이지가 쓰는 주소이고,
// 공개 문서가 있는 API가 아니라서 바뀌거나 막힐 수 있습니다. 확인하지 못하면 UNKNOWN으로 답합니다.
const DETAIL = process.env.DETAIL_ORIGIN || 'https://fapi.daisomall.co.kr'
const AT_ONCE = 5 // 다이소몰에 한꺼번에 묻는 상품 수

// 답: [{ pdNo, status: 'OK' | 'SOLD_OUT' | 'NO_DELIVERY' | 'UNKNOWN', left }]. left는 OK일 때만 남은 택배 재고입니다.
export async function checkStock(pdNos) {
  const results = []
  let failed = false // 한 번 실패하면 남은 상품은 묻지 않아, 오래 기다리지 않게 합니다.
  for (let n = 0; n < pdNos.length; n += AT_ONCE) {
    results.push(...await Promise.all(pdNos.slice(n, n + AT_ONCE).map(async (pdNo) => {
      if (failed) return { pdNo, status: 'UNKNOWN', left: null }
      try {
        return { pdNo, ...readStock(await ask(pdNo)) }
      } catch (e) {
        failed = true
        console.error(`재고 확인 실패 (${pdNo}):`, e.message)
        return { pdNo, status: 'UNKNOWN', left: null }
      }
    })))
  }
  return results
}

async function ask(pdNo) {
  const res = await fetch(`${DETAIL}/pd/pdr/pdDtl/selPdDtlInfo`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pdNo }),
    signal: AbortSignal.timeout(5_000),
  })
  if (!res.ok) throw new Error(`상품 정보 응답 ${res.status}`)
  return res.json()
}

// sleStsCd '03'은 판매 중, pdsOrPsblYn은 택배 가능 여부, stckQy는 택배 재고입니다.
export function readStock(body) {
  const d = body?.data
  if (d === null && body.success === false && /구매할 수 없는/.test(body.message)) return { status: 'SOLD_OUT', left: null } // 판매가 끝난 상품
  if (typeof d?.sleStsCd !== 'string' || !['Y', 'N'].includes(d.pdsOrPsblYn)) return { status: 'UNKNOWN', left: null }
  if (d.sleStsCd !== '03') return { status: 'SOLD_OUT', left: null }
  if (d.pdsOrPsblYn === 'N') return { status: 'NO_DELIVERY', left: null }
  if (!Number.isInteger(d.stckQy)) return { status: 'UNKNOWN', left: null }
  return d.stckQy > 0 ? { status: 'OK', left: d.stckQy } : { status: 'SOLD_OUT', left: null }
}
