import Button from './Button'

export function SkeletonGrid({ cards = 3 }: { cards?: number }): React.JSX.Element {
  return (
    <div className="stack">
      {Array.from({ length: cards }).map((_, index) => (
        <div key={index} className="skeleton skeleton-card" />
      ))}
    </div>
  )
}

export function EmptyState({ title, text }: { title: string; text?: string }): React.JSX.Element {
  return (
    <div className="empty">
      <strong>{title}</strong>
      {text && <p>{text}</p>}
    </div>
  )
}

export function ErrorState({
  message,
  onRetry
}: {
  message: string
  onRetry?: () => void
}): React.JSX.Element {
  return (
    <div className="error-card">
      <strong>Nepodařilo se načíst data</strong>
      <p className="muted">{message}</p>
      {onRetry && (
        <Button variant="primary" onClick={onRetry}>
          Zkusit znovu
        </Button>
      )}
    </div>
  )
}

export function PageHeader({
  kicker,
  title,
  actions
}: {
  kicker?: string
  title: string
  actions?: React.ReactNode
}): React.JSX.Element {
  return (
    <header className="page-header">
      <div>
        {kicker && <div className="page-kicker">{kicker}</div>}
        <h1 className="page-title">{title}</h1>
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  )
}
