export function formatMarkValue(mark: {
  MarkText: string
  IsPoints?: boolean
  MaxPoints?: number
}): string {
  if (mark.IsPoints && mark.MaxPoints) return `${mark.MarkText}/${mark.MaxPoints}`
  return mark.MarkText
}

export function formatWeight(weight: number | null | undefined): string {
  if (weight === null || weight === undefined) return ''
  return String(weight)
}
