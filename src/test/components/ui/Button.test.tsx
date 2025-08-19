import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Button, ButtonProps } from '../../../components/ui/Button'
import { renderWithProviders } from '../../utils/testUtils'

describe('Button Component', () => {
  const defaultProps: ButtonProps = {
    children: 'Test Button'
  }

  describe('Rendering', () => {
    it('should render with default props', () => {
      render(<Button {...defaultProps} />)
      
      const button = screen.getByRole('button', { name: 'Test Button' })
      expect(button).toBeInTheDocument()
      expect(button).toHaveClass('inline-flex', 'items-center', 'justify-center')
      expect(button).toHaveClass('h-10', 'px-4', 'py-2') // default size
    })

    it('should render with custom className', () => {
      render(<Button {...defaultProps} className="custom-class" />)
      
      const button = screen.getByRole('button')
      expect(button).toHaveClass('custom-class')
    })

    it('should render as child component when asChild is true', () => {
      render(
        <Button asChild>
          <a href="/test">Link Button</a>
        </Button>
      )
      
      const link = screen.getByRole('link', { name: 'Link Button' })
      expect(link).toBeInTheDocument()
      expect(link).toHaveAttribute('href', '/test')
    })

    it('should forward ref correctly', () => {
      const ref = React.createRef<HTMLButtonElement>()
      render(<Button {...defaultProps} ref={ref} />)
      
      expect(ref.current).toBeInstanceOf(HTMLButtonElement)
      expect(ref.current).toHaveTextContent('Test Button')
    })
  })

  describe('Variants', () => {
    it('should apply default variant styles', () => {
      render(<Button {...defaultProps} variant="default" />)
      
      const button = screen.getByRole('button')
      expect(button).toHaveClass('bg-[#E9C46A]', 'text-gray-800')
    })

    it('should apply destructive variant styles', () => {
      render(<Button {...defaultProps} variant="destructive" />)
      
      const button = screen.getByRole('button')
      expect(button).toHaveClass('bg-red-500', 'text-white')
    })

    it('should apply outline variant styles', () => {
      render(<Button {...defaultProps} variant="outline" />)
      
      const button = screen.getByRole('button')
      expect(button).toHaveClass('border', 'border-gray-200', 'bg-white')
    })

    it('should apply secondary variant styles', () => {
      render(<Button {...defaultProps} variant="secondary" />)
      
      const button = screen.getByRole('button')
      expect(button).toHaveClass('bg-gray-100', 'text-gray-900')
    })

    it('should apply ghost variant styles', () => {
      render(<Button {...defaultProps} variant="ghost" />)
      
      const button = screen.getByRole('button')
      expect(button).toHaveClass('hover:bg-gray-100', 'text-gray-900')
    })

    it('should apply link variant styles', () => {
      render(<Button {...defaultProps} variant="link" />)
      
      const button = screen.getByRole('button')
      expect(button).toHaveClass('text-[#E9C46A]', 'underline-offset-4')
    })
  })

  describe('Sizes', () => {
    it('should apply default size styles', () => {
      render(<Button {...defaultProps} size="default" />)
      
      const button = screen.getByRole('button')
      expect(button).toHaveClass('h-10', 'px-4', 'py-2')
    })

    it('should apply small size styles', () => {
      render(<Button {...defaultProps} size="sm" />)
      
      const button = screen.getByRole('button')
      expect(button).toHaveClass('h-9', 'px-3')
    })

    it('should apply large size styles', () => {
      render(<Button {...defaultProps} size="lg" />)
      
      const button = screen.getByRole('button')
      expect(button).toHaveClass('h-11', 'px-8')
    })

    it('should apply icon size styles', () => {
      render(<Button {...defaultProps} size="icon" />)
      
      const button = screen.getByRole('button')
      expect(button).toHaveClass('h-10', 'w-10')
    })
  })

  describe('States', () => {
    it('should be disabled when disabled prop is true', () => {
      render(<Button {...defaultProps} disabled />)
      
      const button = screen.getByRole('button')
      expect(button).toBeDisabled()
      expect(button).toHaveClass('disabled:pointer-events-none', 'disabled:opacity-50')
    })

    it('should not be disabled when disabled prop is false', () => {
      render(<Button {...defaultProps} disabled={false} />)
      
      const button = screen.getByRole('button')
      expect(button).not.toBeDisabled()
    })

    it('should show loading state with custom content', () => {
      render(
        <Button {...defaultProps} disabled>
          <span data-testid="loading-spinner">Loading...</span>
        </Button>
      )
      
      expect(screen.getByTestId('loading-spinner')).toBeInTheDocument()
      expect(screen.getByRole('button')).toBeDisabled()
    })
  })

  describe('Interactions', () => {
    it('should call onClick handler when clicked', async () => {
      const handleClick = jest.fn()
      const user = userEvent.setup()
      
      render(<Button {...defaultProps} onClick={handleClick} />)
      
      const button = screen.getByRole('button')
      await user.click(button)
      
      expect(handleClick).toHaveBeenCalledTimes(1)
    })

    it('should not call onClick when disabled', async () => {
      const handleClick = jest.fn()
      const user = userEvent.setup()
      
      render(<Button {...defaultProps} onClick={handleClick} disabled />)
      
      const button = screen.getByRole('button')
      await user.click(button)
      
      expect(handleClick).not.toHaveBeenCalled()
    })

    it('should handle keyboard interactions', async () => {
      const handleClick = jest.fn()
      const user = userEvent.setup()
      
      render(<Button {...defaultProps} onClick={handleClick} />)
      
      const button = screen.getByRole('button')
      button.focus()
      await user.keyboard('{Enter}')
      
      expect(handleClick).toHaveBeenCalledTimes(1)
    })

    it('should handle space key activation', async () => {
      const handleClick = jest.fn()
      const user = userEvent.setup()
      
      render(<Button {...defaultProps} onClick={handleClick} />)
      
      const button = screen.getByRole('button')
      button.focus()
      await user.keyboard(' ')
      
      expect(handleClick).toHaveBeenCalledTimes(1)
    })

    it('should handle mouse events', () => {
      const handleMouseEnter = jest.fn()
      const handleMouseLeave = jest.fn()
      
      render(
        <Button 
          {...defaultProps} 
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        />
      )
      
      const button = screen.getByRole('button')
      fireEvent.mouseEnter(button)
      expect(handleMouseEnter).toHaveBeenCalledTimes(1)
      
      fireEvent.mouseLeave(button)
      expect(handleMouseLeave).toHaveBeenCalledTimes(1)
    })
  })

  describe('Accessibility', () => {
    it('should have proper focus styles', () => {
      render(<Button {...defaultProps} />)
      
      const button = screen.getByRole('button')
      expect(button).toHaveClass(
        'focus-visible:outline-none',
        'focus-visible:ring-2',
        'focus-visible:ring-ring',
        'focus-visible:ring-offset-2'
      )
    })

    it('should support aria-label', () => {
      render(<Button {...defaultProps} aria-label="Custom label" />)
      
      const button = screen.getByRole('button', { name: 'Custom label' })
      expect(button).toBeInTheDocument()
    })

    it('should support aria-describedby', () => {
      render(
        <div>
          <Button {...defaultProps} aria-describedby="description" />
          <div id="description">Button description</div>
        </div>
      )
      
      const button = screen.getByRole('button')
      expect(button).toHaveAttribute('aria-describedby', 'description')
    })

    it('should be focusable by default', () => {
      render(<Button {...defaultProps} />)
      
      const button = screen.getByRole('button')
      button.focus()
      expect(button).toHaveFocus()
    })

    it('should not be focusable when disabled', () => {
      render(<Button {...defaultProps} disabled />)
      
      const button = screen.getByRole('button')
      button.focus()
      expect(button).not.toHaveFocus()
    })

    it('should support custom tabIndex', () => {
      render(<Button {...defaultProps} tabIndex={-1} />)
      
      const button = screen.getByRole('button')
      expect(button).toHaveAttribute('tabIndex', '-1')
    })
  })

  describe('HTML Attributes', () => {
    it('should pass through standard button attributes', () => {
      render(
        <Button 
          {...defaultProps} 
          type="submit"
          form="test-form"
          name="test-button"
          value="test-value"
        />
      )
      
      const button = screen.getByRole('button')
      expect(button).toHaveAttribute('type', 'submit')
      expect(button).toHaveAttribute('form', 'test-form')
      expect(button).toHaveAttribute('name', 'test-button')
      expect(button).toHaveAttribute('value', 'test-value')
    })

    it('should support data attributes', () => {
      render(<Button {...defaultProps} data-testid="custom-button" data-custom="value" />)
      
      const button = screen.getByTestId('custom-button')
      expect(button).toHaveAttribute('data-custom', 'value')
    })

    it('should support id attribute', () => {
      render(<Button {...defaultProps} id="unique-button" />)
      
      const button = screen.getByRole('button')
      expect(button).toHaveAttribute('id', 'unique-button')
    })
  })

  describe('Content Rendering', () => {
    it('should render text content', () => {
      render(<Button>Simple Text</Button>)
      
      expect(screen.getByRole('button', { name: 'Simple Text' })).toBeInTheDocument()
    })

    it('should render JSX content', () => {
      render(
        <Button>
          <span data-testid="icon">🚀</span>
          <span>Launch</span>
        </Button>
      )
      
      expect(screen.getByTestId('icon')).toBeInTheDocument()
      expect(screen.getByText('Launch')).toBeInTheDocument()
    })

    it('should render with icon only', () => {
      render(
        <Button size="icon" aria-label="Settings">
          <span data-testid="settings-icon">⚙️</span>
        </Button>
      )
      
      expect(screen.getByTestId('settings-icon')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Settings' })).toBeInTheDocument()
    })

    it('should handle empty content gracefully', () => {
      render(<Button />)
      
      const button = screen.getByRole('button')
      expect(button).toBeInTheDocument()
      expect(button).toBeEmptyDOMElement()
    })
  })

  describe('Edge Cases', () => {
    it('should handle rapid clicks', async () => {
      const handleClick = jest.fn()
      const user = userEvent.setup()
      
      render(<Button {...defaultProps} onClick={handleClick} />)
      
      const button = screen.getByRole('button')
      
      // Simulate rapid clicks
      await user.click(button)
      await user.click(button)
      await user.click(button)
      
      expect(handleClick).toHaveBeenCalledTimes(3)
    })

    it('should handle click during disabled state change', async () => {
      const handleClick = jest.fn()
      const user = userEvent.setup()
      
      const { rerender } = render(<Button {...defaultProps} onClick={handleClick} />)
      
      const button = screen.getByRole('button')
      await user.click(button)
      expect(handleClick).toHaveBeenCalledTimes(1)
      
      // Disable button and try to click
      rerender(<Button {...defaultProps} onClick={handleClick} disabled />)
      await user.click(button)
      expect(handleClick).toHaveBeenCalledTimes(1) // Should not increase
    })

    it('should handle variant and size changes', () => {
      const { rerender } = render(<Button {...defaultProps} variant="default" size="default" />)
      
      let button = screen.getByRole('button')
      expect(button).toHaveClass('bg-[#E9C46A]', 'h-10')
      
      rerender(<Button {...defaultProps} variant="destructive" size="lg" />)
      button = screen.getByRole('button')
      expect(button).toHaveClass('bg-red-500', 'h-11')
    })

    it('should handle complex className combinations', () => {
      render(
        <Button 
          {...defaultProps} 
          variant="outline" 
          size="sm" 
          className="custom-class another-class"
        />
      )
      
      const button = screen.getByRole('button')
      expect(button).toHaveClass('border', 'h-9', 'custom-class', 'another-class')
    })

    it('should handle null and undefined children', () => {
      const { rerender } = render(<Button>{null}</Button>)
      expect(screen.getByRole('button')).toBeInTheDocument()
      
      rerender(<Button>{undefined}</Button>)
      expect(screen.getByRole('button')).toBeInTheDocument()
    })
  })

  describe('Theme Integration', () => {
    it('should apply dark mode classes correctly', () => {
      // Mock dark mode by adding dark class to document
      document.documentElement.classList.add('dark')
      
      render(<Button {...defaultProps} variant="default" />)
      
      const button = screen.getByRole('button')
      expect(button).toHaveClass('dark:bg-dark-accent-primary', 'dark:text-dark-text-primary')
      
      // Cleanup
      document.documentElement.classList.remove('dark')
    })

    it('should handle theme transitions', () => {
      render(<Button {...defaultProps} />)
      
      const button = screen.getByRole('button')
      expect(button).toHaveClass('transition-colors')
    })
  })

  describe('Performance', () => {
    it('should not re-render unnecessarily', () => {
      const renderSpy = jest.fn()
      
      const TestButton = React.memo((props: ButtonProps) => {
        renderSpy()
        return <Button {...props} />
      })
      
      const { rerender } = render(<TestButton {...defaultProps} />)
      expect(renderSpy).toHaveBeenCalledTimes(1)
      
      // Re-render with same props
      rerender(<TestButton {...defaultProps} />)
      expect(renderSpy).toHaveBeenCalledTimes(1) // Should not re-render
      
      // Re-render with different props
      rerender(<TestButton {...defaultProps} variant="destructive" />)
      expect(renderSpy).toHaveBeenCalledTimes(2) // Should re-render
    })
  })
})