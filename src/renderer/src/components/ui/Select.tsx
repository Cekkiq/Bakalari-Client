import { useEffect, useRef, useState } from 'react'

interface Option {
  label: string
  value: string
}

interface SelectProps {
  label: string
  options: Option[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  loading?: boolean
}

export default function Select({
  label,
  options,
  value,
  onChange,
  placeholder = 'Vyberte…',
  disabled = false,
  loading = false
}: SelectProps): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const selected = options.find((option) => option.value === value)

  useEffect(() => {
    const onDoc = (event: MouseEvent): void => {
      if (root.current && !root.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const filtered = options.filter((option) =>
    option.label.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <div className="field select" ref={root}>
      <label>{label}</label>
      <button
        type="button"
        className={`select-trigger ${open ? 'open' : ''} ${disabled ? 'disabled' : ''}`}
        onClick={() => !disabled && setOpen((value) => !value)}
        disabled={disabled}
      >
        <span className={selected ? '' : 'muted'}>
          {loading ? 'Načítání…' : selected?.label || placeholder}
        </span>
        <span className="muted">▾</span>
      </button>
      {open && !disabled && (
        <div className="select-menu">
          {options.length > 6 && (
            <input
              className="select-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Hledat…"
              autoFocus
            />
          )}
          {filtered.length === 0 ? (
            <div className="select-option muted">Nic nenalezeno</div>
          ) : (
            filtered.map((option) => (
              <button
                type="button"
                key={option.value}
                className={`select-option ${option.value === value ? 'selected' : ''}`}
                onClick={() => {
                  onChange(option.value)
                  setOpen(false)
                  setQuery('')
                }}
              >
                {option.label}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}
