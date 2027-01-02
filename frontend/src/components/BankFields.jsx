import { api } from '../api'
import { bankIn, guessBanks, numberOnly } from '../banks'
import { useLoad } from '../hooks'
import BankSearch from './BankSearch'
import { Field } from './ui'

export const EMPTY_BANK = { bankId: '', bankName: '', number: '', holder: '' }
const OTHER = 'other' // 목록에 없는 은행을 직접 적을 때

// 백엔드의 규칙(backend/src/accounts.js)과 같습니다. 잘못 적은 칸의 이름 → 고칠 점
export function checkBank({ bankId, number, holder }) {
  const found = {}
  if (!bankId) found.bankId = '나온 은행 가운데에서 골라 주세요.'
  if (!/^\d{10,16}$/.test(number.replace(/[\s-]/g, ''))) found.number = '숫자 10~16자리로 적어 주세요.'
  if (!/^[가-힣]{2,20}$/.test(holder.normalize('NFC').replace(/\s/g, ''))) found.holder = '한글 이름으로 적어 주세요.'
  return found
}
export const bankBody = ({ bankId, bankName, number, holder }) => ({ ...(bankId === OTHER ? { bankName } : { bankId: Number(bankId) }), number, holder })

// 은행, 계좌번호, 예금주. 총대의 입금받을 계좌와 참여자의 환불받을 계좌에 함께 씁니다.
export default function BankFields({ title = '입금받을 계좌', note = '참여한 사람에게만 보여요. 예금주 이름은 가운데를 가리고 보여 줘요.', value, errors, onChange }) {
  const { data: banks, error, reload } = useLoad(api.banks, [])
  const bind = (name) => ({ value: value[name], error: errors[name], onChange: (e) => onChange({ ...value, [name]: e.target.value }) })
  const pick = (bank) => onChange({ ...value, bankId: String(bank.id), bankName: '' })
  // '우리은행 1002-123-456789'처럼 붙여 넣으면 번호만 남기고, 적힌 은행도 골라 줍니다.
  const write = (e) => {
    const bank = bankIn(banks ?? [], e.target.value)
    const number = numberOnly(e.target.value)
    const emptied = value.number && !number // 계좌번호를 모두 지우면 고른 은행도 비웁니다.
    onChange({ ...value, number, ...((bank || emptied) && { bankId: bank ? String(bank.id) : '', bankName: '' }) })
  }
  const names = guessBanks(value.number)
  const guessed = (names ?? []).map((name) => banks?.find((bank) => bank.name === name)).filter(Boolean)
  return (
    <div className="box stack">
      <div>
        <h3>{title}</h3>
        <p className="sub">{note}</p>
      </div>
      <Field label="계좌번호" required inputMode="numeric" autoComplete="off" placeholder="숫자만 적어도 돼요" {...bind('number')} onChange={write} />
      <div className="guess" role="group" aria-label="추천 은행">
        {guessed.length > 0
          ? guessed.map((bank) => <button key={bank.id} type="button" aria-pressed={value.bankId === String(bank.id)} onClick={() => pick(bank)}>{bank.name}</button>)
          : <small>{names && banks ? '추천할 은행을 찾지 못했어요. 은행 이름으로 찾아 주세요.' : '계좌번호를 적으면 은행을 추천해 드려요.'}</small>}
      </div>
      <div className="two">
        <BankSearch banks={banks} error={errors.bankId} name={value.bankId === OTHER ? value.bankName : banks?.find((bank) => String(bank.id) === value.bankId)?.name ?? ''}
          onPick={pick} onWrite={(bankName) => onChange({ ...value, bankId: OTHER, bankName })} onClear={() => onChange({ ...value, bankId: '', bankName: '' })} />
        <Field label="예금주" required maxLength="20" autoComplete="off" {...bind('holder')} />
      </div>
      {error && <p className="error" role="alert">은행 목록을 불러오지 못했어요. <button type="button" onClick={reload}>다시 불러오기</button></p>}
    </div>
  )
}
