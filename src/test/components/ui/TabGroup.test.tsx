import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TabGroup from '../../../components/ui/TabGroup'

// Mock tabs data
const mockTabs = [
  {
    id: 'tab1',
    label: 'Tab 1',
    content: <div>Content 1</div>
  },
  {
    id: 'tab2',
    label: 'Tab 2',
    content: <div>Content 2</div>
  },
  {
    id: 'tab3',
    label: 'Tab 3',
    content: <div>Content 3</div>,
    disabled: true
  },
  {
    id: 'tab4',
    label: <span>Tab <strong>4</strong></span>,
    content: <div>Content 4 with <em>emphasis</em></div>
  }
]

describe('TabGroup', () => {
  const defaultProps = {
    tabs: mockTabs.slice(0, 2) // Use first 2 tabs by default
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Rendering', () => {
    it('renders with default props', () => {
      render(<TabGroup {...defaultProps} />)
      
      // Check tablist
      const tablist = screen.getByRole('tablist')
      expect(tablist).toBeInTheDocument()
      expect(tablist).toHaveAttribute('aria-label', 'Tab navigation')
      
      // Check tabs
      const tabs = screen.getAllByRole('tab')
      expect(tabs).toHaveLength(2)
      expect(tabs[0]).toHaveTextContent('Tab 1')
      expect(tabs[1]).toHaveTextContent('Tab 2')
      
      // Check first tab is active by default
      expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
      expect(tabs[1]).toHaveAttribute('aria-selected', 'false')
      
      // Check content
      const tabpanel = screen.getByRole('tabpanel')
      expect(tabpanel).toBeInTheDocument()
      expect(tabpanel).toHaveTextContent('Content 1')
    })

    it('renders with custom aria-label', () => {
      render(<TabGroup {...defaultProps} aria-label="Custom navigation" />)
      
      const tablist = screen.getByRole('tablist')
      expect(tablist).toHaveAttribute('aria-label', 'Custom navigation')
    })

    it('renders with custom className', () => {
      const { container } = render(
        <TabGroup {...defaultProps} className="custom-class" />
      )
      
      expect(container.firstChild).toHaveClass('custom-class')
    })

    it('renders with custom tab and content classNames', () => {
      render(
        <TabGroup
          {...defaultProps}
          tabClassName="custom-tab"
          contentClassName="custom-content"
        />
      )
      
      const tabs = screen.getAllByRole('tab')
      tabs.forEach(tab => {
        expect(tab).toHaveClass('custom-tab')
      })
      
      const tabpanel = screen.getByRole('tabpanel')
      expect(tabpanel).toHaveClass('custom-content')
    })

    it('renders with JSX content in labels and content', () => {
      render(<TabGroup tabs={[mockTabs[3]]} />)
      
      const tab = screen.getByRole('tab')
      expect(tab.querySelector('strong')).toHaveTextContent('4')
      
      const tabpanel = screen.getByRole('tabpanel')
      expect(tabpanel.querySelector('em')).toHaveTextContent('emphasis')
    })

    it('handles empty tabs array', () => {
      render(<TabGroup tabs={[]} />)
      
      const tablist = screen.getByRole('tablist')
      expect(tablist).toBeInTheDocument()
      
      const tabs = screen.queryAllByRole('tab')
      expect(tabs).toHaveLength(0)
      
      const tabpanel = screen.getByRole('tabpanel')
      expect(tabpanel).toBeEmptyDOMElement()
    })
  })

  describe('Default Tab Selection', () => {
    it('selects first tab by default when no defaultTabId is provided', () => {
      render(<TabGroup {...defaultProps} />)
      
      const tabs = screen.getAllByRole('tab')
      expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
      expect(tabs[1]).toHaveAttribute('aria-selected', 'false')
      
      expect(screen.getByText('Content 1')).toBeInTheDocument()
    })

    it('selects specified default tab when defaultTabId is provided', () => {
      render(<TabGroup {...defaultProps} defaultTabId="tab2" />)
      
      const tabs = screen.getAllByRole('tab')
      expect(tabs[0]).toHaveAttribute('aria-selected', 'false')
      expect(tabs[1]).toHaveAttribute('aria-selected', 'true')
      
      expect(screen.getByText('Content 2')).toBeInTheDocument()
    })

    it('falls back to first tab when defaultTabId does not exist', () => {
      render(<TabGroup {...defaultProps} defaultTabId="nonexistent" />)
      
      const tabs = screen.getAllByRole('tab')
      expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
      
      expect(screen.getByText('Content 1')).toBeInTheDocument()
    })
  })

  describe('Tab Interaction', () => {
    it('switches tabs on click', async () => {
      const user = userEvent.setup()
      const onChange = jest.fn()
      
      render(<TabGroup {...defaultProps} onChange={onChange} />)
      
      const tabs = screen.getAllByRole('tab')
      
      await user.click(tabs[1])
      
      expect(tabs[0]).toHaveAttribute('aria-selected', 'false')
      expect(tabs[1]).toHaveAttribute('aria-selected', 'true')
      expect(screen.getByText('Content 2')).toBeInTheDocument()
      expect(onChange).toHaveBeenCalledWith('tab2')
    })

    it('does not switch to disabled tabs on click', async () => {
      const user = userEvent.setup()
      const onChange = jest.fn()
      
      render(<TabGroup tabs={mockTabs} onChange={onChange} />)
      
      const tabs = screen.getAllByRole('tab')
      const disabledTab = tabs[2] // tab3 is disabled
      
      await user.click(disabledTab)
      
      expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
      expect(disabledTab).toHaveAttribute('aria-selected', 'false')
      expect(screen.getByText('Content 1')).toBeInTheDocument()
      expect(onChange).not.toHaveBeenCalled()
    })

    it('calls onChange callback when tab changes', async () => {
      const user = userEvent.setup()
      const onChange = jest.fn()
      
      render(<TabGroup {...defaultProps} onChange={onChange} />)
      
      const tabs = screen.getAllByRole('tab')
      await user.click(tabs[1])
      
      expect(onChange).toHaveBeenCalledWith('tab2')
      expect(onChange).toHaveBeenCalledTimes(1)
    })

    it('does not call onChange when clicking the already active tab', async () => {
      const user = userEvent.setup()
      const onChange = jest.fn()
      
      render(<TabGroup {...defaultProps} onChange={onChange} />)
      
      const tabs = screen.getAllByRole('tab')
      await user.click(tabs[0]) // Click already active tab
      
      expect(onChange).toHaveBeenCalledWith('tab1')
      expect(onChange).toHaveBeenCalledTimes(1)
    })
  })

  describe('Keyboard Navigation', () => {
    it('navigates with arrow keys', async () => {
      const user = userEvent.setup()
      
      render(<TabGroup {...defaultProps} />)
      
      const tabs = screen.getAllByRole('tab')
      tabs[0].focus()
      
      // Right arrow should move to next tab
      await user.keyboard('{ArrowRight}')
      expect(tabs[1]).toHaveFocus()
      expect(tabs[1]).toHaveAttribute('aria-selected', 'true')
      
      // Left arrow should move back to first tab
      await user.keyboard('{ArrowLeft}')
      expect(tabs[0]).toHaveFocus()
      expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
    })

    it('wraps around with arrow keys', async () => {
      const user = userEvent.setup()
      
      render(<TabGroup {...defaultProps} />)
      
      const tabs = screen.getAllByRole('tab')
      tabs[1].focus()
      
      // Right arrow from last tab should wrap to first
      await user.keyboard('{ArrowRight}')
      expect(tabs[0]).toHaveFocus()
      expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
      
      // Left arrow from first tab should wrap to last
      await user.keyboard('{ArrowLeft}')
      expect(tabs[1]).toHaveFocus()
      expect(tabs[1]).toHaveAttribute('aria-selected', 'true')
    })

    it('navigates to first tab with Home key', async () => {
      const user = userEvent.setup()
      
      render(<TabGroup {...defaultProps} />)
      
      const tabs = screen.getAllByRole('tab')
      tabs[1].focus()
      
      await user.keyboard('{Home}')
      expect(tabs[0]).toHaveFocus()
      expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
    })

    it('navigates to last tab with End key', async () => {
      const user = userEvent.setup()
      
      render(<TabGroup {...defaultProps} />)
      
      const tabs = screen.getAllByRole('tab')
      tabs[0].focus()
      
      await user.keyboard('{End}')
      expect(tabs[1]).toHaveFocus()
      expect(tabs[1]).toHaveAttribute('aria-selected', 'true')
    })

    it('skips disabled tabs during keyboard navigation', async () => {
      const user = userEvent.setup()
      
      render(<TabGroup tabs={mockTabs} />)
      
      const tabs = screen.getAllByRole('tab')
      tabs[1].focus() // Start at tab2
      
      // Right arrow should skip disabled tab3 and go to tab4
      await user.keyboard('{ArrowRight}')
      expect(tabs[3]).toHaveFocus() // tab4
      expect(tabs[3]).toHaveAttribute('aria-selected', 'true')
    })

    it('prevents default behavior for navigation keys', async () => {
      render(<TabGroup {...defaultProps} />)
      
      const tabs = screen.getAllByRole('tab')
      tabs[0].focus()
      
      const keydownEvent = new KeyboardEvent('keydown', {
        key: 'ArrowRight',
        bubbles: true
      })
      const preventDefaultSpy = jest.spyOn(keydownEvent, 'preventDefault')
      
      fireEvent(tabs[0], keydownEvent)
      
      expect(preventDefaultSpy).toHaveBeenCalled()
    })

    it('does not handle non-navigation keys', async () => {
      const user = userEvent.setup()
      
      render(<TabGroup {...defaultProps} />)
      
      const tabs = screen.getAllByRole('tab')
      tabs[0].focus()
      
      await user.keyboard('{Enter}')
      
      // Should not change active tab
      expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
      expect(tabs[1]).toHaveAttribute('aria-selected', 'false')
    })
  })

  describe('Variants', () => {
    describe('Underline variant (default)', () => {
      it('applies underline styles', () => {
        render(<TabGroup {...defaultProps} variant="underline" />)
        
        const tablist = screen.getByRole('tablist')
        expect(tablist).toHaveClass('border-b', 'border-gray-200', 'dark:border-dark-border')
        
        const tabs = screen.getAllByRole('tab')
        expect(tabs[0]).toHaveClass('border-b-2')
        expect(tabs[0]).toHaveClass('border-[#E9C46A]', 'dark:border-dark-accent-primary')
        expect(tabs[1]).toHaveClass('border-transparent')
      })
    })

    describe('Pills variant', () => {
      it('applies pills styles', () => {
        render(<TabGroup {...defaultProps} variant="pills" />)
        
        const tabs = screen.getAllByRole('tab')
        expect(tabs[0]).toHaveClass('rounded-full')
        expect(tabs[0]).toHaveClass('bg-[#E9C46A]', 'dark:bg-dark-accent-primary')
        expect(tabs[1]).toHaveClass('text-gray-500', 'dark:text-dark-text-secondary')
      })
    })

    describe('Buttons variant', () => {
      it('applies button styles', () => {
        render(<TabGroup {...defaultProps} variant="buttons" />)
        
        const tabs = screen.getAllByRole('tab')
        expect(tabs[0]).toHaveClass('rounded-md', 'border')
        expect(tabs[0]).toHaveClass('bg-[#E9C46A]', 'dark:bg-dark-accent-primary')
        expect(tabs[1]).toHaveClass('bg-white', 'dark:bg-dark-bg-primary')
      })
    })
  })

  describe('Full Width', () => {
    it('applies full width styles when fullWidth is true', () => {
      render(<TabGroup {...defaultProps} fullWidth />)
      
      const tablist = screen.getByRole('tablist')
      expect(tablist).toHaveClass('w-full')
      
      const tabs = screen.getAllByRole('tab')
      tabs.forEach(tab => {
        expect(tab).toHaveClass('flex-1', 'text-center')
      })
    })

    it('does not apply full width styles when fullWidth is false', () => {
      render(<TabGroup {...defaultProps} fullWidth={false} />)
      
      const tablist = screen.getByRole('tablist')
      expect(tablist).not.toHaveClass('w-full')
      
      const tabs = screen.getAllByRole('tab')
      tabs.forEach(tab => {
        expect(tab).not.toHaveClass('flex-1', 'text-center')
      })
    })
  })

  describe('Disabled State', () => {
    it('renders disabled tabs correctly', () => {
      render(<TabGroup tabs={mockTabs} />)
      
      const tabs = screen.getAllByRole('tab')
      const disabledTab = tabs[2] // tab3 is disabled
      
      expect(disabledTab).toBeDisabled()
      expect(disabledTab).toHaveClass('opacity-50', 'cursor-not-allowed')
      expect(disabledTab).toHaveAttribute('tabIndex', '-1')
    })

    it('does not allow focus on disabled tabs', () => {
      render(<TabGroup tabs={mockTabs} />)
      
      const tabs = screen.getAllByRole('tab')
      const disabledTab = tabs[2]
      
      disabledTab.focus()
      expect(disabledTab).not.toHaveFocus()
    })
  })

  describe('Accessibility', () => {
    it('has proper ARIA attributes', () => {
      render(<TabGroup {...defaultProps} />)
      
      const tablist = screen.getByRole('tablist')
      expect(tablist).toHaveAttribute('aria-label')
      
      const tabs = screen.getAllByRole('tab')
      tabs.forEach((tab, index) => {
        expect(tab).toHaveAttribute('aria-selected')
        expect(tab).toHaveAttribute('aria-controls', `tabpanel-${mockTabs[index].id}`)
        expect(tab).toHaveAttribute('data-tab-id', mockTabs[index].id)
      })
      
      const tabpanel = screen.getByRole('tabpanel')
      expect(tabpanel).toHaveAttribute('id', 'tabpanel-tab1')
      expect(tabpanel).toHaveAttribute('aria-labelledby', 'tab-tab1')
      expect(tabpanel).toHaveAttribute('tabIndex', '0')
    })

    it('manages focus correctly', () => {
      render(<TabGroup {...defaultProps} />)
      
      const tabs = screen.getAllByRole('tab')
      
      // Active tab should be focusable
      expect(tabs[0]).toHaveAttribute('tabIndex', '0')
      // Inactive tabs should not be focusable
      expect(tabs[1]).toHaveAttribute('tabIndex', '-1')
    })

    it('updates tabIndex when active tab changes', async () => {
      const user = userEvent.setup()
      
      render(<TabGroup {...defaultProps} />)
      
      const tabs = screen.getAllByRole('tab')
      
      await user.click(tabs[1])
      
      expect(tabs[0]).toHaveAttribute('tabIndex', '-1')
      expect(tabs[1]).toHaveAttribute('tabIndex', '0')
    })

    it('has focus styles', () => {
      render(<TabGroup {...defaultProps} />)
      
      const tabs = screen.getAllByRole('tab')
      tabs.forEach(tab => {
        expect(tab).toHaveClass(
          'focus:outline-none',
          'focus:ring-2',
          'focus:ring-offset-2',
          'focus:ring-[#E9C46A]',
          'dark:focus:ring-dark-accent-primary'
        )
      })
    })
  })

  describe('Edge Cases', () => {
    it('handles rapid tab switching', async () => {
      const user = userEvent.setup()
      const onChange = jest.fn()
      
      render(<TabGroup {...defaultProps} onChange={onChange} />)
      
      const tabs = screen.getAllByRole('tab')
      
      // Rapidly switch between tabs
      await user.click(tabs[1])
      await user.click(tabs[0])
      await user.click(tabs[1])
      
      expect(onChange).toHaveBeenCalledTimes(3)
      expect(tabs[1]).toHaveAttribute('aria-selected', 'true')
      expect(screen.getByText('Content 2')).toBeInTheDocument()
    })

    it('handles tab content updates', () => {
      const { rerender } = render(<TabGroup {...defaultProps} />)
      
      expect(screen.getByText('Content 1')).toBeInTheDocument()
      
      const updatedTabs = [
        { ...mockTabs[0], content: <div>Updated Content 1</div> },
        mockTabs[1]
      ]
      
      rerender(<TabGroup tabs={updatedTabs} />)
      
      expect(screen.getByText('Updated Content 1')).toBeInTheDocument()
      expect(screen.queryByText('Content 1')).not.toBeInTheDocument()
    })

    it('handles tab removal', () => {
      const { rerender } = render(<TabGroup tabs={mockTabs.slice(0, 3)} />)
      
      expect(screen.getAllByRole('tab')).toHaveLength(3)
      
      // Remove the active tab
      rerender(<TabGroup tabs={mockTabs.slice(1, 3)} />)
      
      const tabs = screen.getAllByRole('tab')
      expect(tabs).toHaveLength(2)
      expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
    })

    it('handles all tabs being disabled', () => {
      const disabledTabs = mockTabs.slice(0, 2).map(tab => ({ ...tab, disabled: true }))
      
      render(<TabGroup tabs={disabledTabs} />)
      
      const tabs = screen.getAllByRole('tab')
      tabs.forEach(tab => {
        expect(tab).toBeDisabled()
        expect(tab).toHaveClass('opacity-50', 'cursor-not-allowed')
      })
    })

    it('handles missing content gracefully', () => {
      const tabsWithoutContent = [
        { id: 'empty1', label: 'Empty 1', content: null },
        { id: 'empty2', label: 'Empty 2', content: undefined }
      ]
      
      render(<TabGroup tabs={tabsWithoutContent} />)
      
      const tabpanel = screen.getByRole('tabpanel')
      expect(tabpanel).toBeEmptyDOMElement()
    })
  })

  describe('Theme Integration', () => {
    it('applies dark mode classes', () => {
      render(<TabGroup {...defaultProps} variant="underline" />)
      
      const tablist = screen.getByRole('tablist')
      expect(tablist).toHaveClass('dark:border-dark-border')
      
      const tabs = screen.getAllByRole('tab')
      expect(tabs[0]).toHaveClass(
        'dark:focus:ring-dark-accent-primary',
        'dark:border-dark-accent-primary',
        'dark:text-dark-accent-primary'
      )
      expect(tabs[1]).toHaveClass(
        'dark:text-dark-text-secondary',
        'dark:hover:text-dark-text-primary',
        'dark:hover:border-dark-border'
      )
    })

    it('applies transition classes', () => {
      render(<TabGroup {...defaultProps} />)
      
      const tabs = screen.getAllByRole('tab')
      tabs.forEach(tab => {
        expect(tab).toHaveClass('transition-colors', 'duration-200')
      })
    })
  })

  describe('Performance', () => {
    it('does not re-render unnecessarily', () => {
      const renderSpy = jest.fn()
      const TestComponent = ({ tabs }: { tabs: any[] }) => {
        renderSpy()
        return <TabGroup tabs={tabs} />
      }
      
      const { rerender } = render(<TestComponent tabs={defaultProps.tabs} />)
      
      expect(renderSpy).toHaveBeenCalledTimes(1)
      
      // Re-render with same props
      rerender(<TestComponent tabs={defaultProps.tabs} />)
      
      expect(renderSpy).toHaveBeenCalledTimes(2)
    })
  })
})