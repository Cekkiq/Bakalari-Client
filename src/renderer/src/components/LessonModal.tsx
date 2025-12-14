import React, { useEffect, useRef } from 'react'
import './LessonModal.css'

interface Atom {
  HourId: number
  GroupIds: string[]
  SubjectId: string
  TeacherId: string
  RoomId: string
  CycleIds: string[]
  Change: any 
  HomeworkIds: string[]
  Theme: string
}

interface LookupItem {
  Id: string
  Abbrev: string
  Name: string
}

interface LessonModalProps {
  atom: Atom
  subjects: LookupItem[]
  teachers: LookupItem[]
  rooms: LookupItem[]
  groups: LookupItem[]
  onClose: () => void
}

export default function LessonModal({ atom, subjects, teachers, rooms, groups, onClose }: LessonModalProps): React.JSX.Element {
  const modalRef = useRef<HTMLDivElement>(null)

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent): void => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        onClose()
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [onClose])

  // Resolve Names
  const getSubject = (id: string): LookupItem | undefined => subjects.find(s => s.Id === id)
  const getTeacher = (id: string): LookupItem | undefined => teachers.find(t => t.Id === id)
  const getRoom = (id: string): LookupItem | undefined => rooms.find(r => r.Id === id)
  const getGroup = (id: string): LookupItem | undefined => groups.find(g => g.Id === id)

  const subject = getSubject(atom.SubjectId)
  const teacher = getTeacher(atom.TeacherId)
  const room = getRoom(atom.RoomId)
  const groupNames = atom.GroupIds.map(gid => getGroup(gid)?.Name || gid).join(', ')

  return (
    <div className="modal-overlay">
      <div className="modal-content" ref={modalRef}>
        <button className="modal-close-btn" onClick={onClose}>×</button>
        
        <div className="modal-header">
          <div className="modal-subject-icon">{subject?.Abbrev || '?'}</div>
          <div className="modal-title-group">
            <h2>{subject?.Name || 'Unknown Subject'}</h2>
            <span className="modal-subtitle">{groupNames}</span>
          </div>
        </div>

        <div className="modal-body">
          <div className="info-row">
            <span className="info-label">Teacher</span>
            <span className="info-value">{teacher?.Name || atom.TeacherId}</span>
          </div>
          
          <div className="info-row">
            <span className="info-label">Room</span>
            <span className="info-value">{room?.Name || atom.RoomId} ({room?.Abbrev})</span>
          </div>

          <div className="info-row">
            <span className="info-label">Theme</span>
            <span className="info-value theme">{atom.Theme || 'No theme specified'}</span>
          </div>

          {atom.Change && (
            <div className="change-box">
              <h3>Change Info</h3>
              <div className="info-row">
                <span className="info-label">Type</span>
                <span className="info-value">{atom.Change.ChangeType}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Description</span>
                <span className="info-value">{atom.Change.Description}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
