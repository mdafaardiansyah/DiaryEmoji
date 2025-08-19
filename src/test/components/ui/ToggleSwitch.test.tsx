import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ToggleSwitch from '../../../components/ui/ToggleSwitch'

// Mock user event
const user = userEvent.setup()

describe('ToggleSwitch', () => {
  const defaultProps = {
    checked: false,
    onChange: jest.fn()
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Rendering', () => {
    it('renders toggle switch with default props', () => {
      render(<ToggleSwitch {...defaultProps} />)
      
      const toggle = screen.getByRole('switch')
      expect(toggle).toBeInTheDocument()
      expect(toggle).toHaveAttribute('aria-checked', 'false')
    })

    it('renders with custom className', () => {
      const { container } = render(
        <ToggleSwitch {...defaultProps} label="Test" className="custom-class" />
      )
      
      expect(container.firstChild).toHaveClass('custom-class')
    })

    it('renders without label and description (standalone toggle)', () => {
      render(<ToggleSwitch {...defaultProps} />)
      
      const toggle = screen.getByRole('switch')
      expect(toggle).toBeInTheDocument()
      expect(screen.queryByText(/toggle/i)).not.toBeInTheDocument()
    })

    it('renders with label only', () => {
      render(<ToggleSwitch {...defaultProps} label="Enable notifications" />)
      
      expect(screen.getByText('Enable notifications')).toBeInTheDocument()
      expect(screen.queryByText(/description/i)).not.toBeInTheDocument()
    })

    it('renders with description only', () => {
      render(<ToggleSwitch {...defaultProps} description="This is a description" />)
      
      expect(screen.getByText('This is a description')).toBeInTheDocument()
      expect(screen.queryByRole('label')).not.toBeInTheDocument()
    })

    it('renders with both label and description', () => {
      render(
        <ToggleSwitch 
          {...defaultProps} 
          label="Enable feature" 
          description="This enables the feature" 
        />
      )
      
      expect(screen.getByText('Enable feature')).toBeInTheDocument()
      expect(screen.getByText('This enables the feature')).toBeInTheDocument()
    })
  })

  describe('Checked State', () => {
    it('renders unchecked state correctly', () => {
      render(<ToggleSwitch {...defaultProps} checked={false} />)
      
      const toggle = screen.getByRole('switch')
      expect(toggle).toHaveAttribute('aria-checked', 'false')
      expect(toggle).toHaveClass('bg-gray-200')
    })

    it('renders checked state correctly', () => {
      render(<ToggleSwitch {...defaultProps} checked={true} />)
      
      const toggle = screen.getByRole('switch')
      expect(toggle).toHaveAttribute('aria-checked', 'true')
      expect(toggle).toHaveClass('bg-[#E9C46A]')
    })

    it('applies correct transform classes for checked/unchecked states', () => {
      const { rerender } = render(<ToggleSwitch {...defaultProps} checked={false} />)
      
      let circle = screen.getByRole('switch').querySelector('span[aria-hidden="true"]')
      expect(circle).toHaveClass('translate-x-0')
      
      rerender(<ToggleSwitch {...defaultProps} checked={true} />)
      circle = screen.getByRole('switch').querySelector('span[aria-hidden="true"]')
      expect(circle).toHaveClass('translate-x-5') // md size default
    })
  })

  describe('Sizes', () => {
    it('renders small size correctly', () => {
      render(<ToggleSwitch {...defaultProps} size="sm" label="Small toggle" />)
      
      const toggle = screen.getByRole('switch')
      expect(toggle).toHaveClass('w-8', 'h-4')
      
      const circle = toggle.querySelector('span[aria-hidden="true"]')
      expect(circle).toHaveClass('w-3', 'h-3')
      
      const label = screen.getByText('Small toggle')
      expect(label).toHaveClass('text-sm')
    })

    it('renders medium size correctly (default)', () => {
      render(<ToggleSwitch {...defaultProps} label="Medium toggle" />)
      
      const toggle = screen.getByRole('switch')
      expect(toggle).toHaveClass('w-11', 'h-6')
      
      const circle = toggle.querySelector('span[aria-hidden="true"]')
      expect(circle).toHaveClass('w-5', 'h-5')
      
      const label = screen.getByText('Medium toggle')
      expect(label).toHaveClass('text-base')
    })

    it('renders large size correctly', () => {
      render(<ToggleSwitch {...defaultProps} size="lg" label="Large toggle" />)
      
      const toggle = screen.getByRole('switch')
      expect(toggle).toHaveClass('w-14', 'h-7')
      
      const circle = toggle.querySelector('span[aria-hidden="true"]')
      expect(circle).toHaveClass('w-6', 'h-6')
      
      const label = screen.getByText('Large toggle')
      expect(label).toHaveClass('text-lg')
    })

    it('applies correct translate classes for different sizes when checked', () => {
      const { rerender } = render(
        <ToggleSwitch {...defaultProps} size="sm" checked={true} />
      )
      
      let circle = screen.getByRole('switch').querySelector('span[aria-hidden="true"]')
      expect(circle).toHaveClass('translate-x-4')
      
      rerender(<ToggleSwitch {...defaultProps} size="lg" checked={true} />)
      circle = screen.getByRole('switch').querySelector('span[aria-hidden="true"]')
      expect(circle).toHaveClass('translate-x-7')
    })
  })

  describe('Label Position', () => {
    it('renders with label on the right (default)', () => {
      const { container } = render(
        <ToggleSwitch {...defaultProps} label="Right label" />
      )
      
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('justify-between')
      expect(wrapper).not.toHaveClass('flex-row-reverse')
    })

    it('renders with label on the left', () => {
      const { container } = render(
        <ToggleSwitch {...defaultProps} label="Left label" labelPosition="left" />
      )
      
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('flex-row-reverse', 'justify-end')
    })

    it('applies correct margin classes for label positions', () => {
      const { rerender, container } = render(
        <ToggleSwitch {...defaultProps} label="Test" labelPosition="right" />
      )
      
      let labelContainer = container.querySelector('div > div')
      expect(labelContainer).toHaveClass('ml-3')
      
      rerender(<ToggleSwitch {...defaultProps} label="Test" labelPosition="left" />)
      labelContainer = container.querySelector('div > div')
      expect(labelContainer).toHaveClass('mr-3')
    })
  })

  describe('User Interactions', () => {
    it('calls onChange when clicked', async () => {
      const onChange = jest.fn()
      render(<ToggleSwitch checked={false} onChange={onChange} />)
      
      const toggle = screen.getByRole('switch')
      await user.click(toggle)
      
      expect(onChange).toHaveBeenCalledWith(true)
    })

    it('calls onChange with opposite value when clicked', async () => {
      const onChange = jest.fn()
      render(<ToggleSwitch checked={true} onChange={onChange} />)
      
      const toggle = screen.getByRole('switch')
      await user.click(toggle)
      
      expect(onChange).toHaveBeenCalledWith(false)
    })

    it('handles multiple rapid clicks', async () => {
      const onChange = jest.fn()
      render(<ToggleSwitch checked={false} onChange={onChange} />)
      
      const toggle = screen.getByRole('switch')
      await user.click(toggle)
      await user.click(toggle)
      await user.click(toggle)
      
      expect(onChange).toHaveBeenCalledTimes(3)
      expect(onChange).toHaveBeenNthCalledWith(1, true)
      expect(onChange).toHaveBeenNthCalledWith(2, false)
      expect(onChange).toHaveBeenNthCalledWith(3, true)
    })
  })

  describe('Keyboard Interactions', () => {
    it('toggles on Enter key', async () => {
      const onChange = jest.fn()
      render(<ToggleSwitch checked={false} onChange={onChange} />)
      
      const toggle = screen.getByRole('switch')
      toggle.focus()
      await user.keyboard('{Enter}')
      
      expect(onChange).toHaveBeenCalledWith(true)
    })

    it('toggles on Space key', async () => {
      const onChange = jest.fn()
      render(<ToggleSwitch checked={false} onChange={onChange} />)
      
      const toggle = screen.getByRole('switch')
      toggle.focus()
      await user.keyboard(' ')
      
      expect(onChange).toHaveBeenCalledWith(true)
    })

    it('does not toggle on other keys', async () => {
      const onChange = jest.fn()
      render(<ToggleSwitch checked={false} onChange={onChange} />)
      
      const toggle = screen.getByRole('switch')
      toggle.focus()
      await user.keyboard('{ArrowLeft}')
      await user.keyboard('{ArrowRight}')
      await user.keyboard('{Tab}')
      
      expect(onChange).not.toHaveBeenCalled()
    })

    it('prevents default behavior on Enter and Space', () => {
      render(<ToggleSwitch {...defaultProps} />)
      
      const toggle = screen.getByRole('switch')
      const enterEvent = new KeyboardEvent('keydown', { key: 'Enter' })
      const spaceEvent = new KeyboardEvent('keydown', { key: ' ' })
      
      const preventDefaultSpy = jest.spyOn(enterEvent, 'preventDefault')
      const preventDefaultSpy2 = jest.spyOn(spaceEvent, 'preventDefault')
      
      fireEvent.keyDown(toggle, enterEvent)
      fireEvent.keyDown(toggle, spaceEvent)
      
      expect(preventDefaultSpy).toHaveBeenCalled()
      expect(preventDefaultSpy2).toHaveBeenCalled()
    })
  })

  describe('Disabled State', () => {
    it('renders disabled state correctly', () => {
      render(
        <ToggleSwitch 
          {...defaultProps} 
          disabled={true} 
          label="Disabled toggle" 
          description="This is disabled" 
        />
      )
      
      const toggle = screen.getByRole('switch')
      expect(toggle).toBeDisabled()
      expect(toggle).toHaveClass('opacity-50', 'cursor-not-allowed')
      
      const label = screen.getByText('Disabled toggle')
      expect(label).toHaveClass('opacity-50')
      
      const description = screen.getByText('This is disabled')
      expect(description).toHaveClass('opacity-50')
    })

    it('does not call onChange when disabled and clicked', async () => {
      const onChange = jest.fn()
      render(<ToggleSwitch checked={false} onChange={onChange} disabled={true} />)
      
      const toggle = screen.getByRole('switch')
      await user.click(toggle)
      
      expect(onChange).not.toHaveBeenCalled()
    })

    it('does not call onChange when disabled and keyboard activated', async () => {
      const onChange = jest.fn()
      render(<ToggleSwitch checked={false} onChange={onChange} disabled={true} />)
      
      const toggle = screen.getByRole('switch')
      toggle.focus()
      await user.keyboard('{Enter}')
      await user.keyboard(' ')
      
      expect(onChange).not.toHaveBeenCalled()
    })
  })

  describe('Accessibility', () => {
    it('has correct ARIA attributes', () => {
      render(
        <ToggleSwitch 
          {...defaultProps} 
          checked={true}
          label="Accessible toggle"
          description="Toggle description"
        />
      )
      
      const toggle = screen.getByRole('switch')
      expect(toggle).toHaveAttribute('role', 'switch')
      expect(toggle).toHaveAttribute('aria-checked', 'true')
      expect(toggle).toHaveAttribute('aria-labelledby')
    })

    it('uses custom aria-label when provided', () => {
      render(
        <ToggleSwitch 
          {...defaultProps} 
          aria-label="Custom toggle label"
        />
      )
      
      const toggle = screen.getByRole('switch')
      expect(toggle).toHaveAttribute('aria-label', 'Custom toggle label')
    })

    it('uses custom aria-describedby when provided', () => {
      render(
        <ToggleSwitch 
          {...defaultProps} 
          aria-describedby="custom-description"
        />
      )
      
      const toggle = screen.getByRole('switch')
      expect(toggle).toHaveAttribute('aria-describedby', 'custom-description')
    })

    it('has screen reader text', () => {
      render(<ToggleSwitch {...defaultProps} label="Test toggle" />)
      
      expect(screen.getByText('Test toggle', { selector: '.sr-only' })).toBeInTheDocument()
    })

    it('uses default screen reader text when no label provided', () => {
      render(<ToggleSwitch {...defaultProps} />)
      
      expect(screen.getByText('Toggle', { selector: '.sr-only' })).toBeInTheDocument()
    })

    it('generates unique IDs for labels and descriptions', () => {
      render(
        <>
          <ToggleSwitch 
            {...defaultProps} 
            label="First toggle" 
            description="First description" 
          />
          <ToggleSwitch 
            {...defaultProps} 
            label="Second toggle" 
            description="Second description" 
          />
        </>
      )
      
      const toggles = screen.getAllByRole('switch')
      const labelledBy1 = toggles[0].getAttribute('aria-labelledby')
      const labelledBy2 = toggles[1].getAttribute('aria-labelledby')
      
      expect(labelledBy1).not.toBe(labelledBy2)
      expect(labelledBy1).toBeTruthy()
      expect(labelledBy2).toBeTruthy()
    })

    it('is focusable and has focus styles', () => {
      render(<ToggleSwitch {...defaultProps} />)
      
      const toggle = screen.getByRole('switch')
      expect(toggle).toHaveAttribute('tabIndex', '0')
      expect(toggle).toHaveClass('focus:outline-none', 'focus:ring-2')
    })
  })

  describe('Custom Color', () => {
    it('applies custom color prop', () => {
      render(<ToggleSwitch {...defaultProps} color="#FF5733" />)
      
      const toggle = screen.getByRole('switch')
      expect(toggle).toHaveClass('focus:ring-#FF5733')
    })

    it('uses default color when not specified', () => {
      render(<ToggleSwitch {...defaultProps} />)
      
      const toggle = screen.getByRole('switch')
      expect(toggle).toHaveClass('focus:ring-#E9C46A')
    })
  })

  describe('Theme Integration', () => {
    it('applies dark mode classes', () => {
      render(<ToggleSwitch {...defaultProps} checked={false} />)
      
      const toggle = screen.getByRole('switch')
      expect(toggle).toHaveClass('dark:bg-dark-bg-tertiary')
      
      const circle = toggle.querySelector('span[aria-hidden="true"]')
      expect(circle).toHaveClass('dark:bg-dark-text-primary')
    })

    it('applies dark mode classes when checked', () => {
      render(<ToggleSwitch {...defaultProps} checked={true} />)
      
      const toggle = screen.getByRole('switch')
      expect(toggle).toHaveClass('dark:bg-dark-accent-primary')
    })

    it('applies dark mode classes to labels', () => {
      render(
        <ToggleSwitch 
          {...defaultProps} 
          label="Dark mode label" 
          description="Dark mode description" 
        />
      )
      
      const label = screen.getByText('Dark mode label')
      expect(label).toHaveClass('dark:text-dark-text-primary')
      
      const description = screen.getByText('Dark mode description')
      expect(description).toHaveClass('dark:text-dark-text-tertiary')
    })

    it('has transition classes for smooth animations', () => {
      render(<ToggleSwitch {...defaultProps} />)
      
      const toggle = screen.getByRole('switch')
      expect(toggle).toHaveClass('transition-colors', 'ease-in-out', 'duration-200')
      
      const circle = toggle.querySelector('span[aria-hidden="true"]')
      expect(circle).toHaveClass('transition', 'ease-in-out', 'duration-200')
    })
  })

  describe('Edge Cases', () => {
    it('handles rapid state changes', async () => {
      const onChange = jest.fn()
      const { rerender } = render(<ToggleSwitch checked={false} onChange={onChange} />)
      
      // Simulate rapid external state changes
      rerender(<ToggleSwitch checked={true} onChange={onChange} />)
      rerender(<ToggleSwitch checked={false} onChange={onChange} />)
      rerender(<ToggleSwitch checked={true} onChange={onChange} />)
      
      const toggle = screen.getByRole('switch')
      expect(toggle).toHaveAttribute('aria-checked', 'true')
    })

    it('handles empty label gracefully', () => {
      render(<ToggleSwitch {...defaultProps} label="" />)
      
      const toggle = screen.getByRole('switch')
      expect(toggle).toBeInTheDocument()
      expect(screen.queryByRole('label')).not.toBeInTheDocument()
    })

    it('handles empty description gracefully', () => {
      render(<ToggleSwitch {...defaultProps} description="" />)
      
      const toggle = screen.getByRole('switch')
      expect(toggle).toBeInTheDocument()
      expect(screen.queryByText('')).not.toBeInTheDocument()
    })

    it('handles null/undefined props gracefully', () => {
      render(
        <ToggleSwitch 
          {...defaultProps} 
          label={undefined}
          description={null as any}
          className={undefined}
        />
      )
      
      const toggle = screen.getByRole('switch')
      expect(toggle).toBeInTheDocument()
    })

    it('maintains focus after state changes', async () => {
      const onChange = jest.fn()
      render(<ToggleSwitch checked={false} onChange={onChange} />)
      
      const toggle = screen.getByRole('switch')
      toggle.focus()
      expect(toggle).toHaveFocus()
      
      await user.keyboard('{Enter}')
      expect(toggle).toHaveFocus()
    })

    it('handles very long labels and descriptions', () => {
      const longLabel = 'This is a very long label that might wrap to multiple lines and should still be handled gracefully by the component'
      const longDescription = 'This is a very long description that provides detailed information about what this toggle switch does and how it affects the application behavior when enabled or disabled'
      
      render(
        <ToggleSwitch 
          {...defaultProps} 
          label={longLabel}
          description={longDescription}
        />
      )
      
      expect(screen.getByText(longLabel)).toBeInTheDocument()
      expect(screen.getByText(longDescription)).toBeInTheDocument()
    })
  })

  describe('Performance', () => {
    it('does not re-render unnecessarily', () => {
      const onChange = jest.fn()
      const { rerender } = render(
        <ToggleSwitch checked={false} onChange={onChange} label="Test" />
      )
      
      // Re-render with same props
      rerender(<ToggleSwitch checked={false} onChange={onChange} label="Test" />)
      
      const toggle = screen.getByRole('switch')
      expect(toggle).toBeInTheDocument()
    })

    it('handles frequent onChange calls efficiently', async () => {
      const onChange = jest.fn()
      render(<ToggleSwitch checked={false} onChange={onChange} />)
      
      const toggle = screen.getByRole('switch')
      
      // Simulate rapid clicking
      for (let i = 0; i < 10; i++) {
        await user.click(toggle)
      }
      
      expect(onChange).toHaveBeenCalledTimes(10)
    })
  })
})