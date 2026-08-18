import { formatWeight } from '../../lib/marks'
import { markTone } from '../../lib/school'

export default function MarkChip({
  value,
  weight,
  isNew = false,
  hypothetical = false,
  title,
  tone
}: {
  value: string
  weight?: number | null
  isNew?: boolean
  hypothetical?: boolean
  title?: string
  tone?: string
}): React.JSX.Element {
  const resolvedTone = tone || markTone(value)
  const weightLabel = formatWeight(weight)

  return (
    <span
      className={`mark ${resolvedTone} ${isNew ? 'new' : ''} ${hypothetical ? 'hypothetical' : ''}`}
      title={title}
    >
      <span className="mark-value">{value}</span>
      {weightLabel && <span className="mark-weight">×{weightLabel}</span>}
    </span>
  )
}
