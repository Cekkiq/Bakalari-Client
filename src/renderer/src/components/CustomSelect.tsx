import { useState, useRef, useEffect } from 'react'
import './CustomSelect.css'

interface Option {
  label: string
  value: string
}

interface CustomSelectProps {
  label: string
  options: Option[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  loading?: boolean
}

export default function CustomSelect({
  label,
  options,
  value,
  onChange,
  placeholder = 'Select...',
  disabled = false,
  loading = false
}: CustomSelectProps): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const dropdownRef = useRef<HTMLDivElement>(null)

  const selectedOption = options.find((opt) => opt.value === value)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent): void => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSelect = (optionValue: string): void => {
    onChange(optionValue)
    setIsOpen(false)
    setSearchTerm('')
  }

  const filteredOptions = options.filter((opt) =>
    opt.label.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="custom-select-container" ref={dropdownRef}>
      <label className="input-label">{label}</label>
      <div 
        className={`custom-select-trigger ${isOpen ? 'open' : ''} ${disabled ? 'disabled' : ''}`} 
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <span className={`select-value ${!selectedOption ? 'placeholder' : ''}`}>
          {loading ? 'Loading...' : (selectedOption ? selectedOption.label : placeholder)}
        </span>
        <span className="select-arrow">▼</span>
      </div>

      {isOpen && !disabled && (
        <div className="custom-select-dropdown">
            {options.length > 5 && (
                <div className="select-search-container">
                    <input 
                        type="text" 
                        className="select-search-input"
                        placeholder="Search..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        autoFocus
                        onClick={(e) => e.stopPropagation()} 
                    />
                </div>
            )}
          <div className="select-options-list">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => (
                <div
                  key={option.value}
                  className={`select-option ${option.value === value ? 'selected' : ''}`}
                  onClick={() => handleSelect(option.value)}
                >
                  {option.label}
                  {option.value === value && <span className="check-mark">✓</span>}
                </div>
              ))
            ) : (
              <div className="select-no-options">No options found</div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
