// 이름과 가격으로 다이소몰 상품 번호를 찾습니다. 다이소몰 검색창이 쓰는 주소이고,
// 공개 문서가 있는 API가 아니라서 바뀌거나 막힐 수 있습니다. 실패해도 상품은 번호 없이 담깁니다.
const SEARCH = process.env.SEARCH_ORIGIN || 'https://prdm.daisomall.co.kr'
const IMAGES = 'https://cdn.daisomall.co.kr'
const REST = 60_000
let blockedUntil = 0 // 한 번 실패하면 1분 동안 쉬어, 담기가 오래 걸리지 않게 합니다.

export async function findProduct(name, price) {
  if (Date.now() < blockedUntil) return null
  try {
    const params = new URLSearchParams({ searchTerm: name, cntPerPage: 20, pageNum: 1 })
    const res = await fetch(`${SEARCH}/ssn/search/FindStoreGoods?${params}`, { signal: AbortSignal.timeout(5_000) })
    if (!res.ok) throw new Error(`검색 응답 ${res.status}`)
    const docs = (await res.json())?.resultSet?.result?.[0]?.resultDocuments
    if (!Array.isArray(docs)) throw new Error('검색 결과 모양이 바뀜')
    return pickOne(docs, name, price)
  } catch (e) {
    blockedUntil = Date.now() + REST
    throw e
  }
}

// 이름과 가격이 모두 같은 상품이 딱 하나일 때만 고릅니다.
export function pickOne(docs, name, price) {
  const key = (s) => String(s ?? '').normalize('NFKC').replace(/\s+/g, '').toLowerCase()
  const same = docs.filter((d) => key(d.PDNM) === key(name) && Number(d.PD_PRC) === price && /^\d{1,20}$/.test(d.PD_NO))
  if (same.length !== 1) return null
  const [d] = same
  return { pdNo: d.PD_NO, name: d.PDNM.trim(), price, imageUrl: d.ATCH_FILE_URL?.startsWith('/') ? IMAGES + d.ATCH_FILE_URL : null }
}
