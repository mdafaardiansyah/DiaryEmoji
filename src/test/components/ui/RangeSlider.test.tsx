import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import RangeSlider from '../../../components/ui/RangeSlider'

// Mock React.useId for consistent testing
let mockIdCounter = 0
jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useId: () => `test-id-${++mockIdCounter}`
}))

describe('RangeSlider', () => {
  const defaultProps = {
    value: 5,
    onChange: jest.fn()
  }

  beforeEach(() => {
    jest.clearAllMocks()
    mockIdCounter = 0
  })

  describe('Rendering', () => {
    it('renders with default props', () => {
      render(<RangeSlider {...defaultProps} />)
      
      const slider = screen.getByRole('slider')
      expect(slider).toBeInTheDocument()
      expect(slider).toHaveAttribute('min', '1')
      expect(slider).toHaveAttribute('max', '10')
      expect(slider).toHaveAttribute('step', '1')
      expect(slider).toHaveAttribute('value', '5')
    })

    it('renders with custom range values', () => {
      render(
        <RangeSlider
          {...defaultProps}
          min={0}
          max={100}
          step={5}
          value={25}
        />
      )
      
      const slider = screen.getByRole('slider')
      expect(slider).toHaveAttribute('min', '0')
      expect(slider).toHaveAttribute('max', '100')
      expect(slider).toHaveAttribute('step', '5')
      expect(slider).toHaveAttribute('value', '25')
    })

    it('renders with custom className', () => {
      const { container } = render(
        <RangeSlider {...defaultProps} className="custom-class" />
      )
      
      expect(container.firstChild).toHaveClass('space-y-3', 'custom-class')
    })
  })

  describe('Label and Value Display', () => {
    it('renders label when provided', () => {
      render(<RangeSlider {...defaultProps} label="Intensity" />)
      
      const label = screen.getByText('Intensity: 5/10')
      expect(label).toBeInTheDocument()
      expect(label).toHaveAttribute('for', 'test-id-1')
    })

    it('renders label without value when showValue is false', () => {
      render(
        <RangeSlider
          {...defaultProps}
          label="Intensity"
          showValue={false}
        />
      )
      
      const label = screen.getByText('Intensity')
      expect(label).toBeInTheDocument()
      expect(screen.queryByText('Intensity: 5/10')).not.toBeInTheDocument()
    })

    it('does not render label when not provided', () => {
      render(<RangeSlider {...defaultProps} />)
      
      expect(screen.queryByRole('label')).not.toBeInTheDocument()
    })

    it('renders min/max labels when showLabels is true', () => {
      render(<RangeSlider {...defaultProps} />)
      
      expect(screen.getByText('Low')).toBeInTheDocument()
      expect(screen.getByText('High')).toBeInTheDocument()
    })

    it('renders custom min/max labels', () => {
      render(
        <RangeSlider
          {...defaultProps}
          minLabel="Minimum"
          maxLabel="Maximum"
        />
      )
      
      expect(screen.getByText('Minimum')).toBeInTheDocument()
      expect(screen.getByText('Maximum')).toBeInTheDocument()
    })

    it('does not render min/max labels when showLabels is false', () => {
      render(<RangeSlider {...defaultProps} showLabels={false} />)
      
      expect(screen.queryByText('Low')).not.toBeInTheDocument()
      expect(screen.queryByText('High')).not.toBeInTheDocument()
    })
  })

  describe('User Interactions', () => {
    it('calls onChange when slider value changes', async () => {
      const user = userEvent.setup()
      const onChange = jest.fn()
      
      render(<RangeSlider value={5} onChange={onChange} />)
      
      const slider = screen.getByRole('slider')
      await user.click(slider)
      
      // Simulate changing the value
      fireEvent.change(slider, { target: { value: '7' } })
      
      expect(onChange).toHaveBeenCalledWith(7)
    })

    it('handles keyboard navigation', async () => {
      const user = userEvent.setup()
      const onChange = jest.fn()
      
      render(<RangeSlider value={5} onChange={onChange} />)
      
      const slider = screen.getByRole('slider')
      slider.focus()
      
      await user.keyboard('{ArrowRight}')
      // Note: Actual keyboard events depend on browser implementation
      // This tests that the slider can receive focus and keyboard events
      expect(slider).toHaveFocus()
    })

    it('handles mouse interactions for focus styling', () => {
      render(<RangeSlider {...defaultProps} color="#ff0000" />)
      
      const slider = screen.getByRole('slider')
      
      // Test mousedown adds focus ring
      fireEvent.mouseDown(slider)
      expect(slider.style.boxShadow).toBe('0 0 0 2px #ff000040')
      
      // Test mouseup removes focus ring
      fireEvent.mouseUp(slider)
      expect(slider.style.boxShadow).toBe('none')
      
      // Test blur removes focus ring
      fireEvent.blur(slider)
      expect(slider.style.boxShadow).toBe('none')
    })
  })

  describe('Disabled State', () => {
    it('renders as disabled when disabled prop is true', () => {
      render(<RangeSlider {...defaultProps} disabled />)
      
      const slider = screen.getByRole('slider')
      expect(slider).toBeDisabled()
      expect(slider).toHaveClass('cursor-not-allowed')
    })

    it('does not call onChange when disabled', async () => {
      const user = userEvent.setup()
      const onChange = jest.fn()
      
      render(<RangeSlider value={5} onChange={onChange} disabled />)
      
      const slider = screen.getByRole('slider')
      await user.click(slider)
      
      expect(onChange).not.toHaveBeenCalled()
    })
  })

  describe('Styling and Theming', () => {
    it('applies custom color', () => {
      render(<RangeSlider {...defaultProps} color="#ff0000" />)
      
      const slider = screen.getByRole('slider')
      const style = slider.style
      
      expect(style.background).toContain('#ff0000')
    })

    it('calculates percentage correctly', () => {
      render(<RangeSlider value={3} min={1} max={10} onChange={jest.fn()} />)
      
      const slider = screen.getByRole('slider')
      const style = slider.style
      
      // (3-1)/(10-1) * 100 = 22.22%
      expect(style.background).toContain('22.22222222222222%')
    })

    it('applies disabled styling', () => {
      render(<RangeSlider {...defaultProps} disabled />)
      
      const slider = screen.getByRole('slider')
      expect(slider.style.opacity).toBe('0.5')
      expect(slider.style.cursor).toBe('not-allowed')
    })

    it('includes dark mode CSS in style element', () => {
      render(<RangeSlider {...defaultProps} />)
      
      const styleElement = document.querySelector('style')
      expect(styleElement).toBeInTheDocument()
      expect(styleElement?.innerHTML).toContain('@media (prefers-color-scheme: dark)')
    })
  })

  describe('Accessibility', () => {
    it('has proper ARIA attributes', () => {
      render(<RangeSlider {...defaultProps} />)
      
      const slider = screen.getByRole('slider')
      expect(slider).toHaveAttribute('aria-valuemin', '1')
      expect(slider).toHaveAttribute('aria-valuemax', '10')
      expect(slider).toHaveAttribute('aria-valuenow', '5')
      expect(slider).toHaveAttribute('aria-valuetext', '5 out of 10')
    })

    it('uses custom aria-label when provided', () => {
      render(
        <RangeSlider
          {...defaultProps}
          aria-label="Custom slider label"
        />
      )
      
      const slider = screen.getByRole('slider')
      expect(slider).toHaveAttribute('aria-label', 'Custom slider label')
    })

    it('uses label for aria-label when no custom aria-label provided', () => {
      render(<RangeSlider {...defaultProps} label="Intensity" />)
      
      const slider = screen.getByRole('slider')
      expect(slider).toHaveAttribute('aria-labelledby', 'test-id-1-label')
    })

    it('uses default aria-label when no label or custom aria-label provided', () => {
      render(<RangeSlider {...defaultProps} min={0} max={100} />)
      
      const slider = screen.getByRole('slider')
      expect(slider).toHaveAttribute('aria-label', 'Range slider from 0 to 100')
    })

    it('supports aria-describedby', () => {
      render(
        <RangeSlider
          {...defaultProps}
          aria-describedby="helper-text"
        />
      )
      
      const slider = screen.getByRole('slider')
      expect(slider).toHaveAttribute('aria-describedby', 'helper-text')
    })

    it('updates aria-valuetext when value changes', () => {
      const { rerender } = render(<RangeSlider value={5} onChange={jest.fn()} />)
      
      let slider = screen.getByRole('slider')
      expect(slider).toHaveAttribute('aria-valuetext', '5 out of 10')
      
      rerender(<RangeSlider value={8} onChange={jest.fn()} />)
      
      slider = screen.getByRole('slider')
      expect(slider).toHaveAttribute('aria-valuetext', '8 out of 10')
    })
  })

  describe('Performance', () => {
    it('memoizes slider styles', () => {
      const { rerender } = render(<RangeSlider {...defaultProps} />)
      
      const slider = screen.getByRole('slider')
      const initialStyle = slider.style.background
      
      // Rerender with same props
      rerender(<RangeSlider {...defaultProps} />)
      
      expect(slider.style.background).toBe(initialStyle)
    })

    it('updates styles when relevant props change', () => {
      const { rerender } = render(<RangeSlider {...defaultProps} color="#ff0000" />)
      
      const slider = screen.getByRole('slider')
      expect(slider.style.background).toContain('#ff0000')
      
      rerender(<RangeSlider {...defaultProps} color="#00ff00" />)
      
      expect(slider.style.background).toContain('#00ff00')
    })
  })

  describe('Edge Cases', () => {
    it('handles min and max being equal', () => {
      render(<RangeSlider value={5} min={5} max={5} onChange={jest.fn()} />)
      
      const slider = screen.getByRole('slider')
      expect(slider).toHaveAttribute('min', '5')
      expect(slider).toHaveAttribute('max', '5')
      expect(slider).toHaveAttribute('value', '5')
    })

    it('handles value outside of range', () => {
      render(<RangeSlider value={15} min={1} max={10} onChange={jest.fn()} />)
      
      const slider = screen.getByRole('slider')
      expect(slider).toHaveAttribute('value', '15')
      // Browser will clamp the value, but component should handle gracefully
    })

    it('handles negative values', () => {
      render(<RangeSlider value={-5} min={-10} max={0} onChange={jest.fn()} />)
      
      const slider = screen.getByRole('slider')
      expect(slider).toHaveAttribute('min', '-10')
      expect(slider).toHaveAttribute('max', '0')
      expect(slider).toHaveAttribute('value', '-5')
    })

    it('handles decimal step values', () => {
      render(<RangeSlider {...defaultProps} step={0.5} />)
      
      const slider = screen.getByRole('slider')
      expect(slider).toHaveAttribute('step', '0.5')
    })

    it('handles very large ranges', () => {
      render(<RangeSlider value={500} min={0} max={1000} onChange={jest.fn()} />)
      
      const slider = screen.getByRole('slider')
      expect(slider).toHaveAttribute('min', '0')
      expect(slider).toHaveAttribute('max', '1000')
      expect(slider).toHaveAttribute('value', '500')
    })

    it('handles empty or invalid color values gracefully', () => {
      render(<RangeSlider {...defaultProps} color="" />)
      
      const slider = screen.getByRole('slider')
      // Should not crash and should have some background
      expect(slider.style.background).toBeDefined()
    })

    it('handles rapid value changes', async () => {
      const onChange = jest.fn()
      render(<RangeSlider value={5} onChange={onChange} />)
      
      const slider = screen.getByRole('slider')
      
      // Simulate rapid changes
      fireEvent.change(slider, { target: { value: '6' } })
      fireEvent.change(slider, { target: { value: '7' } })
      fireEvent.change(slider, { target: { value: '8' } })
      
      expect(onChange).toHaveBeenCalledTimes(3)
      expect(onChange).toHaveBeenLastCalledWith(8)
    })
  })

  describe('Cross-browser Compatibility', () => {
    it('includes webkit-specific styles', () => {
      render(<RangeSlider {...defaultProps} />)
      
      const styleElement = document.querySelector('style')
      expect(styleElement?.innerHTML).toContain('-webkit-slider-thumb')
      expect(styleElement?.innerHTML).toContain('-webkit-appearance: none')
    })

    it('includes mozilla-specific styles', () => {
      render(<RangeSlider {...defaultProps} />)
      
      const styleElement = document.querySelector('style')
      expect(styleElement?.innerHTML).toContain('-moz-range-thumb')
      expect(styleElement?.innerHTML).toContain('-moz-appearance: none')
    })

    it('includes hover effects for both webkit and moz', () => {
      render(<RangeSlider {...defaultProps} />)
      
      const styleElement = document.querySelector('style')
      expect(styleElement?.innerHTML).toContain('::-webkit-slider-thumb:hover')
      expect(styleElement?.innerHTML).toContain('::-moz-range-thumb:hover')
    })
  })

  describe('Dynamic Style Generation', () => {
    it('generates unique IDs for multiple sliders', () => {
      render(
        <div>
          <RangeSlider value={5} onChange={jest.fn()} />
          <RangeSlider value={7} onChange={jest.fn()} />
        </div>
      )
      
      const sliders = screen.getAllByRole('slider')
      expect(sliders[0]).toHaveAttribute('id', 'test-id-1')
      expect(sliders[1]).toHaveAttribute('id', 'test-id-2')
    })

    it('updates dynamic styles when percentage changes', () => {
      const { rerender } = render(<RangeSlider value={2} min={1} max={10} onChange={jest.fn()} />)
      
      let styleElement = document.querySelector('style')
      expect(styleElement?.innerHTML).toContain('11.11111111111111%')
      
      rerender(<RangeSlider value={8} min={1} max={10} onChange={jest.fn()} />)
      
      styleElement = document.querySelector('style')
      expect(styleElement?.innerHTML).toContain('77.77777777777777%')
    })
  })

  describe('Theme Integration', () => {
    it('includes dark mode styles', () => {
      render(<RangeSlider {...defaultProps} />)
      
      const styleElement = document.querySelector('style')
      expect(styleElement?.innerHTML).toContain('prefers-color-scheme: dark')
      expect(styleElement?.innerHTML).toContain('#374151')
      expect(styleElement?.innerHTML).toContain('#1f2937')
    })

    it('applies transition classes for theme changes', () => {
      render(<RangeSlider {...defaultProps} label="Test" />)
      
      const label = screen.getByText('Test: 5/10')
      expect(label).toHaveClass('transition-colors', 'duration-300')
      
      const minMaxLabels = screen.getByText('Low').parentElement
      expect(minMaxLabels).toHaveClass('transition-colors', 'duration-300')
    })
  })
})