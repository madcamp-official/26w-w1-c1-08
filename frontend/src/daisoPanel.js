// 북마크를 누르면 다이소몰 화면 위에 뜨는 창입니다. 복사한 상품 목록을 붙여 넣고 담습니다.
// daisoScript.js처럼 글자 그대로 복사되므로 이 함수 밖의 값은 쓸 수 없습니다. addToCart: daisoScript.js의 함수
function openDaisoPanel(addToCart) {
  const old = document.getElementById('moabang-cart')
  if (old) return old.remove() // 한 번 더 누르면 닫힙니다.

  const make = (tag, text, style) => {
    const el = document.createElement(tag)
    el.textContent = text
    el.style.cssText = `box-sizing:border-box;margin:0;color:#222;font-family:sans-serif;${style}`
    return el
  }
  const box = make('div', '', 'position:fixed;top:12px;left:12px;right:12px;z-index:2147483647;max-width:420px;max-height:80vh;overflow:auto;margin:auto;padding:16px;display:grid;gap:10px;background:#fff;border:2px solid #222;border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.3)')
  box.id = 'moabang-cart'
  const input = make('textarea', '', 'width:100%;height:80px;padding:8px;background:#fff;border:1px solid #999;border-radius:8px;font-size:16px')
  input.placeholder = '복사한 상품 목록을 여기에 붙여 넣어 주세요.'
  input.setAttribute('aria-label', '상품 목록')
  const start = make('button', '장바구니에 담기', 'width:100%;min-height:44px;background:#222;color:#fff;border:0;border-radius:8px;font-size:16px;font-weight:700')
  const close = make('button', '닫기', 'width:100%;min-height:44px;background:#fff;border:1px solid #999;border-radius:8px;font-size:16px')
  const log = make('div', '', 'display:grid;gap:4px;font-size:14px;line-height:1.5')
  log.setAttribute('role', 'status')
  const say = (text) => {
    log.append(make('p', text, 'font-size:14px'))
    box.scrollTop = box.scrollHeight
  }

  // 상품 목록이 아니면 null을 돌려줍니다.
  const read = () => {
    try {
      const items = JSON.parse(input.value)
      const right = (i) => /^\d{1,20}$/.test(i?.pdNo) && Number.isInteger(i.quantity) && i.quantity > 0
      return Array.isArray(items) && items.length && items.every(right) ? items : null
    } catch {
      return null
    }
  }
  start.onclick = async () => {
    log.textContent = ''
    const items = read()
    if (!items) return say('상품 목록을 다시 복사해서 붙여 넣어 주세요.')
    start.disabled = close.disabled = true
    start.textContent = '담는 중이에요'
    if (await addToCart(items, say)) input.value = '' // 또 눌러서 두 번 담지 않게 비웁니다.
    start.disabled = close.disabled = false
    start.textContent = '장바구니에 담기'
  }
  close.onclick = () => box.remove()

  box.append(make('b', '다이소 장바구니 담기', 'font-size:17px'), input, start, close, log)
  document.body.append(box)
}
