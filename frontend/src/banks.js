// 계좌번호의 자릿수와 과목코드(통장 종류를 나타내는 자리)로 은행을 짐작합니다. 계좌가 진짜 있는지는 확인하지 않습니다.
// 규칙은 은행마다 공개된 계좌번호 체계를 정리한 자료(나무위키 '계좌번호')를 따랐습니다. 경남은행과 전북은행은 자료가 없어 추천하지 않습니다.
// [은행 이름(백엔드의 은행 목록과 같음), 전체 자릿수, 앞에서부터의 모양, 얼마나 믿을 만한지(클수록 먼저 추천)]
const RULES = [
  ['카카오뱅크', 13, /^(3333|3310|3355|3388|7777|7979)/, 6],
  ['토스뱅크', 12, /^(1000|190)/, 5],
  ['토스뱅크', 12, /^1(00|06|50)/, 3],
  ['케이뱅크', 12, /^100[125]/, 4],
  ['신한은행', 12, /^110/, 5],
  ['신한은행', 12, /^1([0-5]\d|6[01])/, 3],
  ['신한은행', 14, /^56[0-2]/, 4],
  ['우리은행', 13, /^100[2356]/, 5],
  ['NH농협은행', 13, /^3(01|02|12|17|51|52|55|56)/, 5],
  ['새마을금고', 13, /^9(00[2-5]|072|09[0-3])/, 5],
  ['iM뱅크', 12, /^50[4-8]/, 4],
  ['부산은행', 13, /^1(01|02|12|13|09)/, 4],
  ['광주은행', 13, /^\d1(07|08|2[1-4]|27)/, 2],
  ['제주은행', 12, /^7(0\d|13|14|69|7\d)/, 4],
  ['수협은행', 12, /^(10[1238]|11[34]|20[12689])/, 4],
  ['신협', 12, /^(13[1-8]|142|731)/, 4],
  ['KDB산업은행', 14, /^0(13|19|20|22)/, 4],
  // 과목코드가 지점 번호 뒤에 있어 다른 은행과 겹치기 쉬운 모양
  ['KB국민은행', 14, /^\d{4}(01|02|04|21|24|25)/, 3],
  ['하나은행', 14, /^\d{12}(02|05|08|94)$/, 2.5],
  ['IBK기업은행', 14, /^\d{9}(01|02|03|04|13)/, 2],
  ['우체국', 14, /^\d{6}(01|02|06|52|97)/, 2],
  ['NH농협은행', 14, /^\d{6}(01|02|12|51|52|55|56)/, 1.5],
  ['KB국민은행', 12, /^\d{3}(01|02|21|24|25)/, 2],
  ['IBK기업은행', 12, /^\d{3}(01|02|03|04|13)/, 2],
  ['NH농협은행', 12, /^\d{4}(01|02|12|17)/, 1],
  ['부산은행', 12, /^\d{3}(01|02|12|13)/, 1],
  ['SC제일은행', 11, /^\d{3}(10|20|30)/, 2.5],
  ['신한은행', 11, /^\d{3}(01|02|05|11|12|13)/, 2],
  ['NH농협은행', 11, /^\d{3}(01|02|12|17)/, 1.5],
  ['한국씨티은행', 13, /^\d{8}(01|05|07|11|15|21|2[4-79]|31|42|51|55|71|81)/, 1.5],
]
const MIN_DIGITS = 6 // 이만큼 적으면 추천을 시작합니다.

// 짐작한 은행 이름을 그럴듯한 차례로 세 개까지 돌려줍니다. 아직 적게 적었으면 null, 모르는 모양이면 빈 목록입니다.
export function guessBanks(text) {
  const number = text.replace(/\D/g, '')
  if (number.length < MIN_DIGITS) return null
  const scores = new Map()
  for (const [bank, length, shape, trust] of RULES) {
    if (number.length > length || !shape.test(number)) continue
    const score = trust + (number.length === length ? 2.5 : 0) // 자릿수까지 딱 맞으면 먼저 추천합니다.
    scores.set(bank, Math.max(score, scores.get(bank) ?? 0))
  }
  return [...scores].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([bank]) => bank)
}

// 은행 검색에 함께 쓰는 짧은 이름과 옛 이름. 목록에 없는 은행은 이름만으로 찾습니다.
const ALIASES = {
  KB국민은행: ['국민은행'], 신한은행: ['신한'], NH농협은행: ['농협은행'], IBK기업은행: ['기업은행'], 카카오뱅크: ['카뱅'], 토스뱅크: ['토뱅'], 케이뱅크: ['케뱅', 'K뱅크'],
  SC제일은행: ['제일은행', '스탠다드차타드'], 한국씨티은행: ['씨티은행', '시티은행', 'Citi'], iM뱅크: ['대구은행', '아이엠뱅크'], KDB산업은행: ['산업은행'],
}
const INITIALS = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
const FINALS = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ']
// 한글 한 글자를 [첫소리, 첫소리+가운뎃소리, 받침]으로 나눕니다. 한글이 아니면 null
function split(char) {
  const code = char.charCodeAt(0) - 0xac00
  return code >= 0 && code < 11172 ? [INITIALS[Math.floor(code / 588)], Math.floor(code / 28), FINALS[code % 28]] : null
}
// 적는 중인 글자까지 맞는지 봅니다: 'ㄱ'과 '구'는 '국'에, '울'은 '우리'에 맞습니다.
function startsWith(name, typed) {
  if (name.length < typed.length) return false
  return [...typed].every((char, i) => {
    if (name[i] === char) return true
    const target = split(name[i])
    if (!target) return false
    if (target[0] === char) return true
    const mine = split(char)
    if (!mine || i < typed.length - 1 || mine[1] !== target[1]) return false
    return mine[2] === '' || (target[2] === '' && name[i + 1] !== undefined && split(name[i + 1])?.[0] === mine[2])
  })
}
const tidy = (text) => text.normalize('NFC').toLowerCase().replace(/\s/g, '')
const namesOf = (bank) => [bank.name, ...(ALIASES[bank.name] ?? [])].map(tidy)

// 적은 글자로 시작하는 은행들. 두 글자부터는 이름 가운데에 있어도 찾습니다. 비어 있으면 모두 돌려줍니다.
export function searchBanks(banks, text) {
  const typed = tidy(text)
  const first = banks.filter((bank) => namesOf(bank).some((name) => startsWith(name, typed)))
  const rest = typed.length < 2 ? [] : banks.filter((bank) => !first.includes(bank) && namesOf(bank).some((name) => name.includes(typed)))
  return [...first, ...rest]
}

// 붙여 넣은 글에서 계좌번호만 남깁니다: '우리은행 1002-123-456789' → '1002-123-456789'
export function numberOnly(text) {
  if (!/[^\d\s-]/.test(text)) return text.slice(0, 25)
  const long = (parts) => parts?.find((part) => part.replace(/\D/g, '').length >= 10)
  const spaced = text.match(/\d(?:[\d\s-]*\d)?/g) ?? []
  const found = long(text.match(/\d[\d-]*\d/g)) ?? long(spaced) ?? spaced.join('') // 뒤에 적힌 금액은 따라오지 않게 붙어 있는 번호부터 찾습니다.
  return found.trim().slice(0, 25)
}
// 붙여 넣은 글에 은행 이름도 있으면 그 은행을 찾습니다: '우리은행 1002-…', '국민 123…'
export function bankIn(banks, text) {
  const typed = tidy(text)
  if (!/[가-힣a-z]{2}/.test(typed)) return undefined
  return banks.find((bank) => namesOf(bank).some((name) => typed.includes(name) || (name.length > 3 && typed.includes(name.replace(/(은행|뱅크)$/, '')))))
}
