import Button from './Button'

export default function ConfirmDialog({
  title,
  text,
  confirmLabel = 'Potvrdit',
  cancelLabel = 'Zrušit',
  busy = false,
  onConfirm,
  onClose
}: {
  title: string
  text: string
  confirmLabel?: string
  cancelLabel?: string
  busy?: boolean
  onConfirm: () => void
  onClose: () => void
}): React.JSX.Element {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(event) => event.stopPropagation()}>
        <h2>{title}</h2>
        <p className="muted">{text}</p>
        <div className="page-actions" style={{ marginTop: 20, justifyContent: 'flex-end' }}>
          <Button onClick={onClose} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button variant="primary" disabled={busy} onClick={onConfirm}>
            {busy ? 'Pracuji…' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
