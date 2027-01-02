// 다이소몰 페이지에서 실행되는 스크립트입니다. 콘솔 방식은 그대로 붙여 넣고, 북마크 방식은 북마크가 daisoPanel.js와 함께 불러옵니다.
// 글자 그대로 복사되므로 import나 이 함수 밖의 값은 쓸 수 없습니다.
// items: [{ pdNo, name, quantity }], say: 진행 상황을 보여 줄 함수
// 다이소몰이 문서로 공개한 API가 아니라서 바뀌면 여기를 고쳐야 합니다.
async function addToDaisoCart(items, say = console.log) {
  const app = window.$nuxt // 다이소몰 화면이 쓰는 앱. 로그인 정보와 요청 기능을 그대로 씁니다.
  if (!app?.$AxiosBuilder) return say('다이소몰을 연 탭에서 실행해 주세요.')
  const session = app.$store.getters
  const mbMngNo = session['session/getMbMngNo']
  if (!mbMngNo) return say('다이소몰에 로그인한 뒤 다시 실행해 주세요.')
  if (window.moabangCartRunning) return say('이미 담고 있어요. 끝날 때까지 기다려 주세요.')
  window.moabangCartRunning = true

  const mobile = location.hostname === 'prdm.daisomall.co.kr' // 휴대폰용 다이소몰은 상품 조회 주소와 화면 번호가 다릅니다.
  const post = async (path, data) => (await app.$AxiosBuilder.data(data).build({ showLoading: false }).post(path)).data
  const failed = [] // 담지 못한 상품: { name, reason }

  // 상품 하나를 담고, 못 담았으면 까닭을 돌려줍니다.
  const add = async ({ pdNo, quantity }) => {
    const product = (await post(`/pd/${mobile ? 'pdl' : 'pdr'}/pdDtl/selPdDtlInfo`, { pdNo })).data
    if (!product || product.sleStsCd !== '03' || product.stckQy <= 0) return '품절이거나 판매가 끝났어요.'
    if (product.pdsOrPsblYn !== 'Y') return '택배로 살 수 없어요.'
    if (product.optPdYn === 'Y' || product.epieceSleYn === 'N' || product.pdTy === '06') return '옵션이나 묶음을 골라야 해서 직접 담아야 해요.'
    if (product.stckQy < quantity) return `재고가 ${product.stckQy}개뿐이에요.`

    const result = await post('/or/api/insSpbk', {
      pdNo, onldPdNo: pdNo, bunPdNo: '', spbkQy: quantity,
      price: product.pdPrc, exhPdNm: product.exhPdNm, onlSclCd: product.onlSclCd ?? '', brndNm: product.brndNm ?? '',
      pkgYn: 'N', inflPath: '', lsUpdrId: mobile ? 'SCR_PDL_0001' : 'SCR_PDR_0001', mbMngNo,
      chnlCd: session['session/getUserTy'] === '40' ? '02' : '01', orMdiaCd: /iphone|ipad|ipod|android/i.test(navigator.userAgent) ? '20' : '10',
      spbkSeCd: '01', // 택배배송
    })
    const row = result.success ? result.data?.row : 0 // 담겼으면 1 이상, 살 수 있는 수량을 넘으면 음수
    if (row > 0) return null
    return row < 0 ? '한 번에 살 수 있는 수량을 넘었어요.' : result.message || '담지 못했어요.'
  }

  say(`상품 ${items.length}가지를 담을게요. 탭을 닫지 마세요.`)
  for (const [n, item] of items.entries()) {
    const label = `${item.name} ${item.quantity}개`
    try {
      const reason = await add(item)
      if (reason) failed.push({ name: item.name, reason })
      say(`${reason ? '❌' : '✅'} [${n + 1}/${items.length}] ${label}`)
    } catch (e) {
      // 답을 못 받으면 담겼는지 알 수 없고 다음 상품도 안 될 수 있어서 멈춥니다.
      console.error(e)
      say(`❌ [${n + 1}/${items.length}] ${label}: 다이소몰의 답을 받지 못해 멈췄어요.`)
      failed.push({ name: item.name, reason: '담겼는지 장바구니에서 확인해 주세요.' })
      for (const { name } of items.slice(n + 1)) failed.push({ name, reason: '아직 담지 않았어요.' })
      break
    }
    await new Promise((done) => setTimeout(done, 400)) // 요청을 한꺼번에 보내지 않습니다.
  }

  window.moabangCartRunning = false
  app.$emit('getCartNum') // 화면 위쪽의 장바구니 개수를 새로 읽게 합니다.
  if (failed.length) {
    const short = (name) => (name.length > 12 ? `${name.slice(0, 12).trim()}…` : name)
    say(`⚠️ ${items.length - failed.length}개는 담겼고 ${failed.length}개(${failed.map((f) => short(f.name)).join(' / ')}) 아이템은 확인이 필요해요.`)
    failed.forEach((f) => say(`${f.name}: ${f.reason}`))
  } else {
    say('모든 상품이 잘 담겼어요.')
  }
  return true // 담기를 끝까지 했다는 뜻
}
