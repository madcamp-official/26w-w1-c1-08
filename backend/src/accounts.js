import { pool } from './db.js'

export async function findBanks() {
  const { rows } = await pool.query('SELECT id, name FROM banks ORDER BY id')
  return rows
}

// 받은 계좌를 저장할 모양으로 정리하기
export function readAccount(account) {
  return {
    bankId: account?.bankId ?? null,
    bankName: account?.bankId == null ? String(account?.bankName ?? '').trim() : null,
    number: String(account?.number ?? '').replace(/\D/g, ''),
    holder: String(account?.holder ?? '').normalize('NFC').replace(/\s/g, ''),
  }
}

export async function checkAccount({ bankId, bankName, number, holder }) {
  if (bankId === null) {
    if (!bankName) return '은행을 고르거나 직접 적어 주세요.'
    if (bankName.length > 30) return '은행 이름은 30자까지 적을 수 있어요.'
  } else {
    const banks = await findBanks()
    if (!banks.some((bank) => bank.id === bankId)) return '은행을 다시 골라 주세요.'
  }
  if (!/^\d{10,16}$/.test(number)) return '계좌번호는 숫자 10~16자리로 적어 주세요.'
  if (!/^[가-힣]{2,20}$/.test(holder)) return '예금주는 한글 이름으로 적어 주세요.'
  return null
}

// 조수인 → 조O인, 김수 → 김O, 남궁민수 → 남OO수
export function maskName(name) {
  if (name.length === 2) return `${name[0]}O`
  return name[0] + 'O'.repeat(name.length - 2) + name.at(-1)
}
