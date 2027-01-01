import { Link } from 'react-router'
import { timeAgo } from '../format'
import { useAction } from '../hooks'
import { useNotifications } from '../notifications'
import { LoadError } from '../components/ui'

export default function Notifications() {
  const { items, unreadCount, error, reload, read } = useNotifications()
  const { busy, run } = useAction()
  return (
    <div className="main middle stack">
      <div className="row">
        <h1>알림</h1>
        {unreadCount > 0 && <button type="button" disabled={busy} onClick={() => run(() => read())}>모두 읽음</button>}
      </div>
      {error && <LoadError error={error} retry={reload} />}
      {!items && !error && <p>불러오는 중이에요.</p>}
      {items?.length === 0 && <div className="box soft"><p>아직 알림이 없어요. 참여나 입금 소식이 생기면 여기에 모여요.</p></div>}
      {items?.length > 0 && (
        <ul className="notes">
          {items.map((n) => (
            <li key={n.id}>
              <Link className={n.readAt ? '' : 'new'} to={`/pots/${n.potId}`} onClick={() => { if (!n.readAt) read([n.id]).catch(() => {}) }}>
                <small>{n.potTitle}</small>
                <span>{n.message}</span>
                <small>{!n.readAt && <b>새 알림 · </b>}{timeAgo(n.createdAt)}</small>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
