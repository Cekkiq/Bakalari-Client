import type { Atom, Homework, Hour, LookupItem, Mark, SubjectMarks, TimetableData } from '../types'
import { isSameDay, nowMinutes, parseApiDate, parseClock } from './format'

export function lookupName(items: LookupItem[] | undefined, id: string | null | undefined): string {
  if (!id || !items) return ''
  return items.find((item) => item.Id === id)?.Name || ''
}

export function lookupAbbrev(
  items: LookupItem[] | undefined,
  id: string | null | undefined
): string {
  if (!id || !items) return ''
  return items.find((item) => item.Id === id)?.Abbrev.trim() || ''
}

export function isHomeworkDone(homework: Homework): boolean {
  return homework.Finished ?? homework.Done ?? false
}

export function recentMarks(
  subjects: SubjectMarks[],
  limit = 6
): Array<Mark & { subject: LookupItem }> {
  return subjects
    .flatMap((subject) => subject.Marks.map((mark) => ({ ...mark, subject: subject.Subject })))
    .sort((a, b) => new Date(b.MarkDate).getTime() - new Date(a.MarkDate).getTime())
    .slice(0, limit)
}

export function todayFromTimetable(
  data: TimetableData | null,
  date = new Date()
): TimetableData['Days'][number] | null {
  if (!data) return null
  return (
    data.Days.find((day) => {
      const parsed = parseApiDate(day.Date)
      return parsed ? isSameDay(parsed, date) : false
    }) ?? null
  )
}

export interface ResolvedLesson {
  atom: Atom
  hour: Hour
  subject: string
  subjectName: string
  teacher: string
  teacherName: string
  room: string
  theme: string
}

export function resolveLessons(data: TimetableData, atoms: Atom[]): ResolvedLesson[] {
  return atoms
    .map((atom) => {
      const hour = data.Hours.find((item) => item.Id === atom.HourId)
      if (!hour) return null
      return {
        atom,
        hour,
        subject: lookupAbbrev(data.Subjects, atom.SubjectId) || '—',
        subjectName: lookupName(data.Subjects, atom.SubjectId) || 'Bez předmětu',
        teacher: lookupAbbrev(data.Teachers, atom.TeacherId),
        teacherName: lookupName(data.Teachers, atom.TeacherId),
        room: lookupAbbrev(data.Rooms, atom.RoomId),
        theme: atom.Theme || ''
      }
    })
    .filter((item): item is ResolvedLesson => item !== null)
    .sort((a, b) => a.hour.Id - b.hour.Id)
}

export function nextLesson(data: TimetableData | null, date = new Date()): ResolvedLesson | null {
  if (!data) return null
  const day = todayFromTimetable(data, date)
  if (!day || day.DayType !== 'WorkDay') return null

  const minutes = nowMinutes()
  const lessons = resolveLessons(data, day.Atoms).filter((lesson) => {
    const change = lesson.atom.Change?.ChangeType
    return change !== 'Canceled' && change !== 'Removed'
  })

  return lessons.find((lesson) => parseClock(lesson.hour.EndTime) > minutes) ?? null
}

export function remainingLessons(data: TimetableData | null, date = new Date()): ResolvedLesson[] {
  if (!data) return []
  const day = todayFromTimetable(data, date)
  if (!day) return []
  const minutes = nowMinutes()
  return resolveLessons(data, day.Atoms).filter((lesson) => {
    const change = lesson.atom.Change?.ChangeType
    if (change === 'Canceled' || change === 'Removed') return false
    return parseClock(lesson.hour.EndTime) > minutes
  })
}

export function changeLabel(type: string | undefined): string {
  switch (type) {
    case 'Canceled':
      return 'Zrušeno'
    case 'Added':
      return 'Přidáno'
    case 'Removed':
      return 'Odebráno'
    case 'RoomChanged':
      return 'Jiná učebna'
    case 'Substitution':
      return 'Suplování'
    default:
      return type || ''
  }
}

export function hasModule(modules: Array<{ Module: string }> | undefined, name: string): boolean {
  if (!modules || modules.length === 0) return true
  return modules.some((item) => item.Module.toLowerCase() === name.toLowerCase())
}

export function markTone(text: string): 'good' | 'mid' | 'bad' | 'neutral' {
  const normalized = text.replace(',', '.').trim()
  const numeric = Number.parseFloat(normalized)
  if (!Number.isNaN(numeric) && numeric > 5) return 'neutral'
  if (normalized.startsWith('1')) return 'good'
  if (normalized.startsWith('2')) return 'good'
  if (normalized.startsWith('3')) return 'mid'
  if (normalized.startsWith('4') || normalized.startsWith('5')) return 'bad'
  return 'neutral'
}
