import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { Search, X, Filter } from 'lucide-react'

interface FilterOption {
  id: string
  label: string
  value: any
}

interface SearchInputProps {
  value: string
  onChange: (value: string) => void
  onSearch?: (value: string) => void
  placeholder?: string
  className?: string
  showClearButton?: boolean
  debounceMs?: number
  filters?: FilterOption[]
  selectedFilters?: string[]
  onFilterChange?: (filterId: string, selected: boolean) => void
  disabled?: boolean
  size?: 'sm' | 'md' | 'lg'
  'aria-label'?: string
  'aria-describedby'?: string
  id?: string
}

/**
 * SearchInput component with optional filtering capabilities
 * Supports debounced search and filter dropdown
 */
const SearchInput: React.FC<SearchInputProps> = React.memo(({
  value,
  onChange,
  onSearch,
  placeholder = 'Search...',
  className = '',
  showClearButton = true,
  debounceMs = 300,
  filters = [],
  selectedFilters = [],
  onFilterChange,
  disabled = false,
  size = 'md',
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  id
}) => {
  const [showFilters, setShowFilters] = useState(false)
  const [debouncedValue, setDebouncedValue] = useState(value)
  const filterRef = useRef<HTMLDivElement>(null)
  const debounceRef = useRef<NodeJS.Timeout>()
  const searchInputRef = useRef<HTMLInputElement>(null)
  const [filterId] = useState(() => id || `search-input-${Math.random().toString(36).substr(2, 9)}`)
  const [filterDropdownId] = useState(() => `${filterId}-filter-dropdown`)

  const sizeClasses = useMemo(() => ({
    sm: 'px-3 py-2 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-5 py-3 text-lg'
  }), [])

  // Debounce search
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }

    debounceRef.current = setTimeout(() => {
      setDebouncedValue(value)
      if (onSearch && value !== debouncedValue) {
        onSearch(value)
      }
    }, debounceMs)

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }
    }
  }, [value, debounceMs, onSearch, debouncedValue])
  
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      if (showFilters) {
        setShowFilters(false)
      } else if (value) {
        onChange('')
        if (onSearch) {
          onSearch('')
        }
        searchInputRef.current?.focus()
      }
    }
  }, [showFilters, value, onChange, onSearch])
  
  const handleFilterKeyDown = useCallback((e: React.KeyboardEvent, filterId: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (onFilterChange) {
        const isSelected = selectedFilters.includes(filterId)
        onFilterChange(filterId, !isSelected)
      }
      setShowFilters(false)
      searchInputRef.current?.focus()
    }
  }, [selectedFilters, onFilterChange])

  // Close filters when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
        setShowFilters(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const handleClear = useCallback(() => {
    onChange('')
    if (onSearch) {
      onSearch('')
    }
  }, [onChange, onSearch])

  const handleFilterToggle = useCallback((filterId: string) => {
    if (onFilterChange) {
      const isSelected = selectedFilters.includes(filterId)
      onFilterChange(filterId, !isSelected)
    }
  }, [selectedFilters, onFilterChange])

  return (
    <div className={`relative ${className}`}>
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-gray-400 dark:text-dark-text-tertiary" />
        </div>
        
        <input
          ref={searchInputRef}
          id={filterId}
          type="text"
          role="searchbox"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          aria-label={ariaLabel || placeholder || 'Search'}
          aria-describedby={ariaDescribedBy}
          aria-expanded={showFilters}
          aria-haspopup={filters.length > 0 ? 'listbox' : undefined}
          className={`font-sans block w-full pl-10 pr-12 border border-gray-300 dark:border-dark-border rounded-lg bg-white dark:bg-dark-bg-primary text-gray-900 dark:text-dark-text-primary placeholder-gray-500 dark:placeholder-dark-text-tertiary focus:outline-none focus:ring-2 focus:ring-[#E9C46A] dark:focus:ring-dark-accent-primary focus:border-transparent transition-colors duration-300 ${sizeClasses[size]} ${
            disabled ? 'opacity-50 cursor-not-allowed' : ''
          }`}
        />
        
        <div className="absolute inset-y-0 right-0 flex items-center">
          {showClearButton && value && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 mr-1 text-gray-400 dark:text-dark-text-tertiary hover:text-gray-600 dark:hover:text-dark-text-secondary transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          
          {filters.length > 0 && (
            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className={`p-2 mr-1 rounded transition-colors focus:outline-none focus:ring-2 focus:ring-[#E9C46A] dark:focus:ring-dark-accent-primary focus:ring-offset-2 ${
                selectedFilters.length > 0
                  ? 'text-[#E9C46A] dark:text-dark-accent-primary bg-[#E9C46A]/10 dark:bg-dark-accent-primary/10'
                  : 'text-gray-400 dark:text-dark-text-tertiary hover:text-gray-600 dark:hover:text-dark-text-secondary'
              }`}
              aria-label="Filter options"
              aria-expanded={showFilters}
              aria-controls={filterDropdownId}
              aria-haspopup="listbox"
            >
              <Filter className="h-4 w-4" aria-hidden="true" />
              {selectedFilters.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#E9C46A] dark:bg-dark-accent-primary text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {selectedFilters.length}
                </span>
              )}
            </button>
          )}
        </div>
      </div>
      
      {/* Filter Dropdown */}
      {showFilters && filters.length > 0 && (
        <div 
          ref={filterRef}
          id={filterDropdownId}
          className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-dark-bg-primary border border-gray-200 dark:border-dark-border rounded-lg shadow-lg z-10 max-h-60 overflow-y-auto"
          role="listbox"
          aria-label="Filter options"
        >
          <div className="p-3">
            <h4 className="text-sm font-medium text-gray-900 dark:text-dark-text-primary mb-2">
              Filters
            </h4>
            <div className="space-y-2">
              {filters.map(filter => (
                <label
                  key={filter.id}
                  className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 dark:hover:bg-dark-bg-secondary p-1 rounded transition-colors focus:outline-none focus:bg-gray-100 dark:focus:bg-dark-bg-secondary"
                  role="option"
                  aria-selected={selectedFilters.includes(filter.id)}
                  onKeyDown={(e) => handleFilterKeyDown(e, filter.id)}
                  tabIndex={0}
                >
                  <input
                    type="checkbox"
                    checked={selectedFilters.includes(filter.id)}
                    onChange={() => handleFilterToggle(filter.id)}
                    className="rounded border-gray-300 dark:border-dark-border text-[#E9C46A] dark:text-dark-accent-primary focus:ring-[#E9C46A] dark:focus:ring-dark-accent-primary"
                  />
                  <span className="text-sm text-gray-700 dark:text-dark-text-secondary">
                    {filter.label}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
})

export default SearchInput