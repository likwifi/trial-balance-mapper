import { useSession } from '../session'

export function Notice() {
  const notice = useSession((state) => state.notice)
  const dismiss = useSession((state) => state.dismissNotice)
  if (!notice) return null
  return (
    <div className={`notice ${notice.kind}`} role={notice.kind === 'error' ? 'alert' : 'status'}>
      {notice.text}
      <button type="button" className="plain" onClick={dismiss}>
        Dismiss
      </button>
    </div>
  )
}
