import React from 'react'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SearchInput from '../../../components/ui/SearchInput'

// Mock user event
const user = userEvent.setup()

// Mock timers for debouncing tests
jest.useFakeTimers()

describe('SearchInput', () => {
  const defaultProps = {
    value: '',
    onChange: jest.fn()
  }

  const mockFilters = [
    { id: 'filter1', label: 'Filter 1', value: 'value1' },
    { id: 'filter2', label: 'Filter 2', value: 'value2' },
    { id: 'filter3', label: 'Filter 3', value: 'value3' }
  ]

  beforeEach(() => {
    jest.clearAllMocks()
    jest.clearAllTimers()
  })

  afterEach(() => {
    jest.runOnlyPendingTimers()
  })

  describe('Rendering', () => {
    it('renders search input with default props', () => {
      render(<SearchInput {...defaultProps} />)
      
      const searchInput = screen.getByRole('searchbox')
      expect(searchInput).toBeInTheDocument()
      expect(searchInput).toHaveAttribute('placeholder', 'Search...')
      expect(screen.getByTestId('search-icon') || screen.getByRole('img', { hidden: true })).toBeInTheDocument()
    })

    it('renders with custom placeholder', () => {
      render(<SearchInput {...defaultProps} placeholder="Find items..." />)
      
      const searchInput = screen.getByRole('searchbox')
      expect(searchInput).toHaveAttribute('placeholder', 'Find items...')
    })

    it('renders with custom className', () => {
      const { container } = render(
        <SearchInput {...defaultProps} className="custom-search" />
      )
      
      expect(container.firstChild).toHaveClass('custom-search')
    })

    it('renders with custom id', () => {
      render(<SearchInput {...defaultProps} id="custom-search-id" />)
      
      const searchInput = screen.getByRole('searchbox')
      expect(searchInput).toHaveAttribute('id', 'custom-search-id')
    })

    it('generates unique id when not provided', () => {
      const { rerender } = render(<SearchInput {...defaultProps} />)
      const firstInput = screen.getByRole('searchbox')
      const firstId = firstInput.getAttribute('id')
      
      rerender(<SearchInput value="" onChange={jest.fn()} />)
      const secondInput = screen.getByRole('searchbox')
      const secondId = secondInput.getAttribute('id')
      
      expect(firstId).toBeTruthy()
      expect(secondId).toBeTruthy()
      expect(firstId).not.toBe(secondId)
    })
  })

  describe('Sizes', () => {
    it('renders small size correctly', () => {
      render(<SearchInput {...defaultProps} size="sm" />)
      
      const searchInput = screen.getByRole('searchbox')
      expect(searchInput).toHaveClass('px-3', 'py-2', 'text-sm')
    })

    it('renders medium size correctly (default)', () => {
      render(<SearchInput {...defaultProps} />)
      
      const searchInput = screen.getByRole('searchbox')
      expect(searchInput).toHaveClass('px-4', 'py-2', 'text-base')
    })

    it('renders large size correctly', () => {
      render(<SearchInput {...defaultProps} size="lg" />)
      
      const searchInput = screen.getByRole('searchbox')
      expect(searchInput).toHaveClass('px-5', 'py-3', 'text-lg')
    })
  })

  describe('Value and onChange', () => {
    it('displays the current value', () => {
      render(<SearchInput value="test search" onChange={jest.fn()} />)
      
      const searchInput = screen.getByRole('searchbox')
      expect(searchInput).toHaveValue('test search')
    })

    it('calls onChange when typing', async () => {
      const onChange = jest.fn()
      render(<SearchInput value="" onChange={onChange} />)
      
      const searchInput = screen.getByRole('searchbox')
      await user.type(searchInput, 'hello')
      
      expect(onChange).toHaveBeenCalledTimes(5)
      expect(onChange).toHaveBeenLastCalledWith('hello')
    })

    it('handles rapid typing', async () => {
      const onChange = jest.fn()
      render(<SearchInput value="" onChange={onChange} />)
      
      const searchInput = screen.getByRole('searchbox')
      await user.type(searchInput, 'rapid typing test', { delay: 10 })
      
      expect(onChange).toHaveBeenCalledTimes(18) // length of 'rapid typing test'
    })
  })

  describe('Debounced Search', () => {
    it('calls onSearch after debounce delay', async () => {
      const onSearch = jest.fn()
      render(
        <SearchInput 
          value="" 
          onChange={jest.fn()} 
          onSearch={onSearch} 
          debounceMs={300} 
        />
      )
      
      const searchInput = screen.getByRole('searchbox')
      await user.type(searchInput, 'test')
      
      // Should not call immediately
      expect(onSearch).not.toHaveBeenCalled()
      
      // Fast-forward time
      act(() => {
        jest.advanceTimersByTime(300)
      })
      
      expect(onSearch).toHaveBeenCalledWith('test')
    })

    it('debounces multiple rapid changes', async () => {
      const onSearch = jest.fn()
      const onChange = jest.fn()
      const { rerender } = render(
        <SearchInput 
          value="" 
          onChange={onChange} 
          onSearch={onSearch} 
          debounceMs={300} 
        />
      )
      
      // Simulate rapid value changes
      rerender(<SearchInput value="a" onChange={onChange} onSearch={onSearch} debounceMs={300} />)
      rerender(<SearchInput value="ab" onChange={onChange} onSearch={onSearch} debounceMs={300} />)
      rerender(<SearchInput value="abc" onChange={onChange} onSearch={onSearch} debounceMs={300} />)
      
      // Should not call during rapid changes
      expect(onSearch).not.toHaveBeenCalled()
      
      // Fast-forward time
      act(() => {
        jest.advanceTimersByTime(300)
      })
      
      // Should only call once with final value
      expect(onSearch).toHaveBeenCalledTimes(1)
      expect(onSearch).toHaveBeenCalledWith('abc')
    })

    it('uses custom debounce delay', async () => {
      const onSearch = jest.fn()
      render(
        <SearchInput 
          value="test" 
          onChange={jest.fn()} 
          onSearch={onSearch} 
          debounceMs={500} 
        />
      )
      
      // Should not call before custom delay
      act(() => {
        jest.advanceTimersByTime(300)
      })
      expect(onSearch).not.toHaveBeenCalled()
      
      // Should call after custom delay
      act(() => {
        jest.advanceTimersByTime(200)
      })
      expect(onSearch).toHaveBeenCalledWith('test')
    })

    it('clears timeout on unmount', () => {
      const onSearch = jest.fn()
      const { unmount } = render(
        <SearchInput 
          value="test" 
          onChange={jest.fn()} 
          onSearch={onSearch} 
          debounceMs={300} 
        />
      )
      
      unmount()
      
      act(() => {
        jest.advanceTimersByTime(300)
      })
      
      expect(onSearch).not.toHaveBeenCalled()
    })
  })

  describe('Clear Button', () => {
    it('shows clear button when value exists and showClearButton is true', () => {
      render(
        <SearchInput 
          value="test" 
          onChange={jest.fn()} 
          showClearButton={true} 
        />
      )
      
      const clearButton = screen.getByRole('button')
      expect(clearButton).toBeInTheDocument()
    })

    it('hides clear button when value is empty', () => {
      render(
        <SearchInput 
          value="" 
          onChange={jest.fn()} 
          showClearButton={true} 
        />
      )
      
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })

    it('hides clear button when showClearButton is false', () => {
      render(
        <SearchInput 
          value="test" 
          onChange={jest.fn()} 
          showClearButton={false} 
        />
      )
      
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })

    it('clears value when clear button is clicked', async () => {
      const onChange = jest.fn()
      const onSearch = jest.fn()
      render(
        <SearchInput 
          value="test" 
          onChange={onChange} 
          onSearch={onSearch}
          showClearButton={true} 
        />
      )
      
      const clearButton = screen.getByRole('button')
      await user.click(clearButton)
      
      expect(onChange).toHaveBeenCalledWith('')
      expect(onSearch).toHaveBeenCalledWith('')
    })
  })

  describe('Filters', () => {
    it('shows filter button when filters are provided', () => {
      render(
        <SearchInput 
          {...defaultProps} 
          filters={mockFilters}
        />
      )
      
      const filterButton = screen.getByLabelText('Filter options')
      expect(filterButton).toBeInTheDocument()
    })

    it('hides filter button when no filters provided', () => {
      render(<SearchInput {...defaultProps} />)
      
      expect(screen.queryByLabelText('Filter options')).not.toBeInTheDocument()
    })

    it('shows filter dropdown when filter button is clicked', async () => {
      render(
        <SearchInput 
          {...defaultProps} 
          filters={mockFilters}
        />
      )
      
      const filterButton = screen.getByLabelText('Filter options')
      await user.click(filterButton)
      
      expect(screen.getByText('Filters')).toBeInTheDocument()
      expect(screen.getByText('Filter 1')).toBeInTheDocument()
      expect(screen.getByText('Filter 2')).toBeInTheDocument()
      expect(screen.getByText('Filter 3')).toBeInTheDocument()
    })

    it('closes filter dropdown when clicking outside', async () => {
      render(
        <div>
          <SearchInput 
            {...defaultProps} 
            filters={mockFilters}
          />
          <div data-testid="outside">Outside element</div>
        </div>
      )
      
      const filterButton = screen.getByLabelText('Filter options')
      await user.click(filterButton)
      
      expect(screen.getByText('Filters')).toBeInTheDocument()
      
      const outsideElement = screen.getByTestId('outside')
      await user.click(outsideElement)
      
      expect(screen.queryByText('Filters')).not.toBeInTheDocument()
    })

    it('shows selected filter count badge', () => {
      render(
        <SearchInput 
          {...defaultProps} 
          filters={mockFilters}
          selectedFilters={['filter1', 'filter2']}
        />
      )
      
      expect(screen.getByText('2')).toBeInTheDocument()
    })

    it('applies active styling when filters are selected', () => {
      render(
        <SearchInput 
          {...defaultProps} 
          filters={mockFilters}
          selectedFilters={['filter1']}
        />
      )
      
      const filterButton = screen.getByLabelText('Filter options')
      expect(filterButton).toHaveClass('text-[#E9C46A]')
    })

    it('calls onFilterChange when filter is toggled', async () => {
      const onFilterChange = jest.fn()
      render(
        <SearchInput 
          {...defaultProps} 
          filters={mockFilters}
          onFilterChange={onFilterChange}
        />
      )
      
      const filterButton = screen.getByLabelText('Filter options')
      await user.click(filterButton)
      
      const filter1Checkbox = screen.getByRole('checkbox', { name: /filter 1/i })
      await user.click(filter1Checkbox)
      
      expect(onFilterChange).toHaveBeenCalledWith('filter1', true)
    })

    it('handles filter deselection', async () => {
      const onFilterChange = jest.fn()
      render(
        <SearchInput 
          {...defaultProps} 
          filters={mockFilters}
          selectedFilters={['filter1']}
          onFilterChange={onFilterChange}
        />
      )
      
      const filterButton = screen.getByLabelText('Filter options')
      await user.click(filterButton)
      
      const filter1Checkbox = screen.getByRole('checkbox', { name: /filter 1/i })
      await user.click(filter1Checkbox)
      
      expect(onFilterChange).toHaveBeenCalledWith('filter1', false)
    })
  })

  describe('Keyboard Interactions', () => {
    it('clears search on Escape when value exists', async () => {
      const onChange = jest.fn()
      const onSearch = jest.fn()
      render(
        <SearchInput 
          value="test" 
          onChange={onChange} 
          onSearch={onSearch}
        />
      )
      
      const searchInput = screen.getByRole('searchbox')
      searchInput.focus()
      await user.keyboard('{Escape}')
      
      expect(onChange).toHaveBeenCalledWith('')
      expect(onSearch).toHaveBeenCalledWith('')
    })

    it('closes filter dropdown on Escape when open', async () => {
      render(
        <SearchInput 
          {...defaultProps} 
          filters={mockFilters}
        />
      )
      
      const filterButton = screen.getByLabelText('Filter options')
      await user.click(filterButton)
      
      expect(screen.getByText('Filters')).toBeInTheDocument()
      
      const searchInput = screen.getByRole('searchbox')
      searchInput.focus()
      await user.keyboard('{Escape}')
      
      expect(screen.queryByText('Filters')).not.toBeInTheDocument()
    })

    it('handles Enter and Space on filter options', async () => {
      const onFilterChange = jest.fn()
      render(
        <SearchInput 
          {...defaultProps} 
          filters={mockFilters}
          onFilterChange={onFilterChange}
        />
      )
      
      const filterButton = screen.getByLabelText('Filter options')
      await user.click(filterButton)
      
      const filter1Label = screen.getByText('Filter 1').closest('label')
      filter1Label?.focus()
      
      await user.keyboard('{Enter}')
      expect(onFilterChange).toHaveBeenCalledWith('filter1', true)
      
      // Reset mock
      onFilterChange.mockClear()
      
      // Test Space key
      await user.click(filterButton) // Reopen dropdown
      const filter2Label = screen.getByText('Filter 2').closest('label')
      filter2Label?.focus()
      
      await user.keyboard(' ')
      expect(onFilterChange).toHaveBeenCalledWith('filter2', true)
    })

    it('returns focus to search input after filter selection', async () => {
      const onFilterChange = jest.fn()
      render(
        <SearchInput 
          {...defaultProps} 
          filters={mockFilters}
          onFilterChange={onFilterChange}
        />
      )
      
      const searchInput = screen.getByRole('searchbox')
      const filterButton = screen.getByLabelText('Filter options')
      await user.click(filterButton)
      
      const filter1Label = screen.getByText('Filter 1').closest('label')
      filter1Label?.focus()
      await user.keyboard('{Enter}')
      
      expect(searchInput).toHaveFocus()
    })
  })

  describe('Disabled State', () => {
    it('renders disabled state correctly', () => {
      render(<SearchInput {...defaultProps} disabled={true} />)
      
      const searchInput = screen.getByRole('searchbox')
      expect(searchInput).toBeDisabled()
      expect(searchInput).toHaveClass('opacity-50', 'cursor-not-allowed')
    })

    it('does not respond to user input when disabled', async () => {
      const onChange = jest.fn()
      render(<SearchInput value="" onChange={onChange} disabled={true} />)
      
      const searchInput = screen.getByRole('searchbox')
      await user.type(searchInput, 'test')
      
      expect(onChange).not.toHaveBeenCalled()
    })
  })

  describe('Accessibility', () => {
    it('has correct ARIA attributes', () => {
      render(
        <SearchInput 
          {...defaultProps} 
          filters={mockFilters}
          aria-label="Custom search label"
          aria-describedby="search-help"
        />
      )
      
      const searchInput = screen.getByRole('searchbox')
      expect(searchInput).toHaveAttribute('aria-label', 'Custom search label')
      expect(searchInput).toHaveAttribute('aria-describedby', 'search-help')
      expect(searchInput).toHaveAttribute('aria-expanded', 'false')
      expect(searchInput).toHaveAttribute('aria-haspopup', 'listbox')
    })

    it('updates aria-expanded when filter dropdown opens', async () => {
      render(
        <SearchInput 
          {...defaultProps} 
          filters={mockFilters}
        />
      )
      
      const searchInput = screen.getByRole('searchbox')
      const filterButton = screen.getByLabelText('Filter options')
      
      expect(searchInput).toHaveAttribute('aria-expanded', 'false')
      
      await user.click(filterButton)
      expect(searchInput).toHaveAttribute('aria-expanded', 'true')
    })

    it('has proper filter dropdown ARIA attributes', async () => {
      render(
        <SearchInput 
          {...defaultProps} 
          filters={mockFilters}
        />
      )
      
      const filterButton = screen.getByLabelText('Filter options')
      await user.click(filterButton)
      
      const dropdown = screen.getByRole('listbox')
      expect(dropdown).toHaveAttribute('aria-label', 'Filter options')
      
      const filterOptions = screen.getAllByRole('option')
      expect(filterOptions).toHaveLength(3)
      filterOptions.forEach(option => {
        expect(option).toHaveAttribute('aria-selected')
      })
    })

    it('uses default aria-label when not provided', () => {
      render(<SearchInput {...defaultProps} placeholder="Find items" />)
      
      const searchInput = screen.getByRole('searchbox')
      expect(searchInput).toHaveAttribute('aria-label', 'Find items')
    })

    it('falls back to "Search" aria-label', () => {
      render(<SearchInput {...defaultProps} />)
      
      const searchInput = screen.getByRole('searchbox')
      expect(searchInput).toHaveAttribute('aria-label', 'Search')
    })

    it('has proper focus management', async () => {
      render(
        <SearchInput 
          {...defaultProps} 
          filters={mockFilters}
        />
      )
      
      const searchInput = screen.getByRole('searchbox')
      const filterButton = screen.getByLabelText('Filter options')
      
      // Test tab order
      await user.tab()
      expect(searchInput).toHaveFocus()
      
      await user.tab()
      expect(filterButton).toHaveFocus()
    })
  })

  describe('Theme Integration', () => {
    it('applies dark mode classes', () => {
      render(<SearchInput {...defaultProps} />)
      
      const searchInput = screen.getByRole('searchbox')
      expect(searchInput).toHaveClass(
        'dark:border-dark-border',
        'dark:bg-dark-bg-primary',
        'dark:text-dark-text-primary',
        'dark:placeholder-dark-text-tertiary',
        'dark:focus:ring-dark-accent-primary'
      )
    })

    it('applies transition classes', () => {
      render(<SearchInput {...defaultProps} />)
      
      const searchInput = screen.getByRole('searchbox')
      expect(searchInput).toHaveClass('transition-colors', 'duration-300')
    })
  })

  describe('Edge Cases', () => {
    it('handles empty filter array', () => {
      render(
        <SearchInput 
          {...defaultProps} 
          filters={[]}
        />
      )
      
      expect(screen.queryByLabelText('Filter options')).not.toBeInTheDocument()
    })

    it('handles null/undefined filter props', () => {
      render(
        <SearchInput 
          {...defaultProps} 
          filters={undefined as any}
          selectedFilters={undefined as any}
          onFilterChange={undefined}
        />
      )
      
      const searchInput = screen.getByRole('searchbox')
      expect(searchInput).toBeInTheDocument()
    })

    it('handles rapid filter dropdown open/close', async () => {
      render(
        <SearchInput 
          {...defaultProps} 
          filters={mockFilters}
        />
      )
      
      const filterButton = screen.getByLabelText('Filter options')
      
      // Rapid open/close
      await user.click(filterButton)
      await user.click(filterButton)
      await user.click(filterButton)
      
      expect(screen.getByText('Filters')).toBeInTheDocument()
    })

    it('handles very long search values', async () => {
      const onChange = jest.fn()
      const longValue = 'a'.repeat(1000)
      
      render(<SearchInput value="" onChange={onChange} />)
      
      const searchInput = screen.getByRole('searchbox')
      await user.type(searchInput, longValue)
      
      expect(onChange).toHaveBeenCalledTimes(1000)
    })

    it('handles special characters in search', async () => {
      const onChange = jest.fn()
      render(<SearchInput value="" onChange={onChange} />)
      
      const searchInput = screen.getByRole('searchbox')
      await user.type(searchInput, '!@#$%^&*()_+-=[]{}|;:,.<>?')
      
      expect(onChange).toHaveBeenCalledWith('!@#$%^&*()_+-=[]{}|;:,.<>?')
    })

    it('maintains filter state during search input changes', async () => {
      const onFilterChange = jest.fn()
      render(
        <SearchInput 
          {...defaultProps} 
          filters={mockFilters}
          selectedFilters={['filter1']}
          onFilterChange={onFilterChange}
        />
      )
      
      const searchInput = screen.getByRole('searchbox')
      await user.type(searchInput, 'test')
      
      // Filter badge should still show
      expect(screen.getByText('1')).toBeInTheDocument()
    })
  })

  describe('Performance', () => {
    it('memoizes size classes', () => {
      const { rerender } = render(<SearchInput {...defaultProps} size="md" />)
      
      // Re-render with same size
      rerender(<SearchInput {...defaultProps} size="md" />)
      
      const searchInput = screen.getByRole('searchbox')
      expect(searchInput).toHaveClass('px-4', 'py-2', 'text-base')
    })

    it('handles frequent prop changes efficiently', () => {
      const { rerender } = render(<SearchInput value="" onChange={jest.fn()} />)
      
      // Simulate frequent re-renders
      for (let i = 0; i < 100; i++) {
        rerender(<SearchInput value={`test${i}`} onChange={jest.fn()} />)
      }
      
      const searchInput = screen.getByRole('searchbox')
      expect(searchInput).toHaveValue('test99')
    })
  })
})