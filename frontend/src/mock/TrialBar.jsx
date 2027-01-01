import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../auth'
import { rememberList } from '../lastList'
import { trialLogin, trialReset, trialUsers } from './server'

// 체험 모드에서만 보입니다. 한 브라우저에서 총대와 참여자를 번갈아 볼 수 있습니다.
export default function TrialBar() {
  const { user, refresh } = useAuth()
  const [, redraw] = useState(0)
  const navigate = useNavigate()
  return (
    <div className="trial">
      <div className="wrap">
        <span>체험 모드예요. 실제 송금은 되지 않아요.</span>
        <label>
          보는 사람
          <select value={user?.id ?? ''} onChange={(e) => { trialLogin(Number(e.target.value) || null); refresh() }}>
            <option value="">로그인 안 함</option>
            {trialUsers().map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}
          </select>
        </label>
        <button type="button" onClick={async () => { trialReset(); rememberList(''); await refresh(); redraw((n) => n + 1); navigate('/') }}>예시 처음으로</button>
      </div>
    </div>
  )
}
