// 이름과 가격으로 다이소몰 상품 번호를 찾습니다. 다이소몰 검색창이 쓰는 주소이고,
// 공개 문서가 있는 API가 아니라서 바뀌거나 막힐 수 있습니다. 실패해도 상품은 번호 없이 담깁니다.
const SEARCH = process.env.SEARCH_ORIGIN || 'https://prdm.daisomall.co.kr'
const IMAGES = 'https://cdn.daisomall.co.kr'
const REST = 60_000
let blockedUntil = 0 // 한 번 실패하면 1분 동안 쉬어, 담기가 오래 걸리지 않게 합니다.

const MAX_RETRY = 4 // 이름 그대로 찾지 못했을 때 더 검색하는 횟수

export async function findProduct(name, price) {
  if (Date.now() < blockedUntil) return null
  try {
    const exact = (await search(name)).filter((d) => Number(d.PD_PRC) === price && key(d.PDNM) === key(name))
    if (exact.length) return pickOne(exact, name, price)

    // AI가 한 글자를 잘못 읽으면 검색 결과가 비어 있습니다. 낱말을 하나씩 빼고 검색해 거의 같은 이름을 찾습니다.
    const words = name.split(/\s+/)
    for (let n = 0; n < Math.min(words.length, MAX_RETRY) && words.length > 1; n++) {
      const near = (await search(words.filter((_, i) => i !== n).join(' '))).filter((d) => Number(d.PD_PRC) === price && almostSame(d.PDNM, name))
      if (near.length) return pickOne(near, name, price)
    }
    console.log(`상품 번호 없음: '${name}' ${price}원 (이름과 가격이 같은 상품이 없음)`)
    return null
  } catch (e) {
    blockedUntil = Date.now() + REST
    throw e
  }
}

async function search(searchTerm) {
  const params = new URLSearchParams({ searchTerm, cntPerPage: 20, pageNum: 1 })
  const res = await fetch(`${SEARCH}/ssn/search/FindStoreGoods?${params}`, { signal: AbortSignal.timeout(5_000) })
  if (!res.ok) throw new Error(`검색 응답 ${res.status}`)
  const docs = (await res.json())?.resultSet?.result?.[0]?.resultDocuments
  if (!Array.isArray(docs)) throw new Error('검색 결과 모양이 바뀜')
  return docs.filter((d) => /^\d{1,20}$/.test(d.PD_NO))
}

// 후보가 여럿이면 판매 중인 것이 하나일 때만 고릅니다. 판매가 끝난 옛 상품이 같은 이름으로 남아 있기도 합니다.
function pickOne(docs, name, price) {
  const onSale = docs.filter((d) => d.SLE_STS_CD === '03')
  const d = docs.length === 1 ? docs[0] : onSale.length === 1 ? onSale[0] : null
  if (!d) {
    console.log(`상품 번호 없음: '${name}' ${price}원 (같은 상품이 여러 개: ${docs.map((x) => x.PD_NO).join(', ')})`)
    return null
  }
  const found = d.PDNM.trim()
  if (key(found) !== key(name)) console.log(`상품 이름 바로잡음: '${name}' → '${found}'`)
  return { pdNo: d.PD_NO, name: found, price, imageUrl: d.ATCH_FILE_URL?.startsWith('/') ? IMAGES + d.ATCH_FILE_URL : null }
}

const key = (s) => String(s ?? '').normalize('NFKC').replace(/\s+/g, '').toLowerCase()

// 한글 자음이나 모음이 딱 하나 다른 이름인지 봅니다(에끌라, 에꼴라). 숫자나 영어가 다르면 다른 상품입니다.
export function almostSame(a, b) {
  const [x, y] = [a, b].map((s) => [...key(s).normalize('NFD')])
  if (x.length !== y.length || key(b).length < 5) return false
  const wrong = x.flatMap((c, i) => (c === y[i] ? [] : [c + y[i]]))
  return wrong.length === 1 && /^[\u1100-\u11ff]{2}$/.test(wrong[0])
}
