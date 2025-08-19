import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Input, InputProps } from '../../../components/ui/Input'
import { renderWithProviders } from '../../utils/testUtils'

describe('Input Component', () => {
  const defaultProps: InputProps = {
    placeholder: 'Enter text'
  }

  describe('Rendering', () => {
    it('should render with default props', () => {
      render(<Input {...defaultProps} />)
      
      const input = screen.getByRole('textbox')
      expect(input).toBeInTheDocument()
      expect(input).toHaveClass('flex', 'w-full', 'rounded-md', 'border')
      expect(input).toHaveClass('h-10') // default size
      expect(input).toHaveAttribute('placeholder', 'Enter text')
    })

    it('should render with custom className', () => {
      render(<Input {...defaultProps} className="custom-class" />)
      
      const input = screen.getByRole('textbox')
      expect(input).toHaveClass('custom-class')
    })

    it('should forward ref correctly', () => {
      const ref = React.createRef<HTMLInputElement>()
      render(<Input {...defaultProps} ref={ref} />)
      
      expect(ref.current).toBeInstanceOf(HTMLInputElement)
      expect(ref.current).toHaveAttribute('placeholder', 'Enter text')
    })

    it('should generate unique id when not provided', () => {
      const { rerender } = render(<Input {...defaultProps} />)
      const input1 = screen.getByRole('textbox')
      const id1 = input1.getAttribute('id')
      
      rerender(<Input {...defaultProps} />)
      const input2 = screen.getByRole('textbox')
      const id2 = input2.getAttribute('id')
      
      expect(id1).toBeTruthy()
      expect(id2).toBeTruthy()
      expect(id1).not.toBe(id2)
    })

    it('should use provided id', () => {
      render(<Input {...defaultProps} id="custom-id" />)
      
      const input = screen.getByRole('textbox')
      expect(input).toHaveAttribute('id', 'custom-id')
    })
  })

  describe('Label Handling', () => {
    it('should render with label', () => {
      render(<Input {...defaultProps} label="Username" />)
      
      const label = screen.getByText('Username')
      const input = screen.getByRole('textbox')
      
      expect(label).toBeInTheDocument()
      expect(label).toHaveClass('text-sm', 'font-medium')
      expect(label).toHaveAttribute('for', input.getAttribute('id'))
    })

    it('should hide label visually when hideLabel is true', () => {
      render(<Input {...defaultProps} label="Username" hideLabel />)
      
      const label = screen.getByText('Username')
      expect(label).toHaveClass('sr-only')
    })

    it('should not render label when not provided', () => {
      render(<Input {...defaultProps} />)
      
      expect(screen.queryByRole('label')).not.toBeInTheDocument()
    })

    it('should associate label with input correctly', () => {
      render(<Input {...defaultProps} label="Email" id="email-input" />)
      
      const label = screen.getByText('Email')
      const input = screen.getByRole('textbox')
      
      expect(label).toHaveAttribute('for', 'email-input')
      expect(input).toHaveAttribute('id', 'email-input')
    })
  })

  describe('Variants', () => {
    it('should apply default variant styles', () => {
      render(<Input {...defaultProps} variant="default" />)
      
      const input = screen.getByRole('textbox')
      expect(input).toHaveClass('border-gray-200')
      expect(input).not.toHaveClass('border-red-500', 'border-green-500')
    })

    it('should apply error variant styles', () => {
      render(<Input {...defaultProps} variant="error" />)
      
      const input = screen.getByRole('textbox')
      expect(input).toHaveClass('border-red-500', 'focus-visible:ring-red-500')
    })

    it('should apply success variant styles', () => {
      render(<Input {...defaultProps} variant="success" />)
      
      const input = screen.getByRole('textbox')
      expect(input).toHaveClass('border-green-500', 'focus-visible:ring-green-500')
    })

    it('should override variant with error when error prop is provided', () => {
      render(<Input {...defaultProps} variant="success" error="This field is required" />)
      
      const input = screen.getByRole('textbox')
      expect(input).toHaveClass('border-red-500')
      expect(input).not.toHaveClass('border-green-500')
    })
  })

  describe('Sizes', () => {
    it('should apply default size styles', () => {
      render(<Input {...defaultProps} size="default" />)
      
      const input = screen.getByRole('textbox')
      expect(input).toHaveClass('h-10')
    })

    it('should apply small size styles', () => {
      render(<Input {...defaultProps} size="sm" />)
      
      const input = screen.getByRole('textbox')
      expect(input).toHaveClass('h-9')
    })

    it('should apply large size styles', () => {
      render(<Input {...defaultProps} size="lg" />)
      
      const input = screen.getByRole('textbox')
      expect(input).toHaveClass('h-11')
    })
  })

  describe('Error Handling', () => {
    it('should display error message', () => {
      render(<Input {...defaultProps} error="This field is required" />)
      
      const errorMessage = screen.getByText('This field is required')
      expect(errorMessage).toBeInTheDocument()
      expect(errorMessage).toHaveClass('text-red-600')
      expect(errorMessage).toHaveAttribute('role', 'alert')
    })

    it('should set aria-invalid when error is present', () => {
      render(<Input {...defaultProps} error="Invalid input" />)
      
      const input = screen.getByRole('textbox')
      expect(input).toHaveAttribute('aria-invalid', 'true')
    })

    it('should associate error message with input via aria-describedby', () => {
      render(<Input {...defaultProps} error="Error message" id="test-input" />)
      
      const input = screen.getByRole('textbox')
      const errorMessage = screen.getByText('Error message')
      
      expect(input).toHaveAttribute('aria-describedby', 'test-input-error')
      expect(errorMessage).toHaveAttribute('id', 'test-input-error')
    })

    it('should prioritize error over helperText', () => {
      render(
        <Input 
          {...defaultProps} 
          error="Error message" 
          helperText="Helper text"
        />
      )
      
      expect(screen.getByText('Error message')).toBeInTheDocument()
      expect(screen.queryByText('Helper text')).not.toBeInTheDocument()
    })
  })

  describe('Helper Text', () => {
    it('should display helper text when no error', () => {
      render(<Input {...defaultProps} helperText="Enter your username" />)
      
      const helperText = screen.getByText('Enter your username')
      expect(helperText).toBeInTheDocument()
      expect(helperText).toHaveClass('text-gray-500')
      expect(helperText).not.toHaveAttribute('role', 'alert')
    })

    it('should associate helper text with input via aria-describedby', () => {
      render(<Input {...defaultProps} helperText="Helper text" id="test-input" />)
      
      const input = screen.getByRole('textbox')
      const helperText = screen.getByText('Helper text')
      
      expect(input).toHaveAttribute('aria-describedby', 'test-input-helper')
      expect(helperText).toHaveAttribute('id', 'test-input-helper')
    })

    it('should not display helper text when error is present', () => {
      render(
        <Input 
          {...defaultProps} 
          helperText="Helper text" 
          error="Error message"
        />
      )
      
      expect(screen.getByText('Error message')).toBeInTheDocument()
      expect(screen.queryByText('Helper text')).not.toBeInTheDocument()
    })
  })

  describe('States', () => {
    it('should be disabled when disabled prop is true', () => {
      render(<Input {...defaultProps} disabled />)
      
      const input = screen.getByRole('textbox')
      expect(input).toBeDisabled()
      expect(input).toHaveClass('disabled:cursor-not-allowed', 'disabled:opacity-50')
    })

    it('should be readonly when readOnly prop is true', () => {
      render(<Input {...defaultProps} readOnly />)
      
      const input = screen.getByRole('textbox')
      expect(input).toHaveAttribute('readonly')
    })

    it('should be required when required prop is true', () => {
      render(<Input {...defaultProps} required />)
      
      const input = screen.getByRole('textbox')
      expect(input).toBeRequired()
    })
  })

  describe('Input Types', () => {
    it('should support different input types', () => {
      const { rerender } = render(<Input type="email" />)
      expect(screen.getByRole('textbox')).toHaveAttribute('type', 'email')
      
      rerender(<Input type="password" />)
      expect(screen.getByDisplayValue('')).toHaveAttribute('type', 'password')
      
      rerender(<Input type="number" />)
      expect(screen.getByRole('spinbutton')).toHaveAttribute('type', 'number')
      
      rerender(<Input type="tel" />)
      expect(screen.getByRole('textbox')).toHaveAttribute('type', 'tel')
    })

    it('should handle file input type', () => {
      render(<Input type="file" />)
      
      const input = screen.getByRole('textbox', { hidden: true }) // file inputs are hidden by default
      expect(input).toHaveAttribute('type', 'file')
      expect(input).toHaveClass('file:border-0', 'file:bg-transparent')
    })
  })

  describe('User Interactions', () => {
    it('should handle text input', async () => {
      const user = userEvent.setup()
      render(<Input {...defaultProps} />)
      
      const input = screen.getByRole('textbox')
      await user.type(input, 'Hello World')
      
      expect(input).toHaveValue('Hello World')
    })

    it('should call onChange handler', async () => {
      const handleChange = jest.fn()
      const user = userEvent.setup()
      
      render(<Input {...defaultProps} onChange={handleChange} />)
      
      const input = screen.getByRole('textbox')
      await user.type(input, 'test')
      
      expect(handleChange).toHaveBeenCalledTimes(4) // Once for each character
    })

    it('should call onFocus and onBlur handlers', async () => {
      const handleFocus = jest.fn()
      const handleBlur = jest.fn()
      const user = userEvent.setup()
      
      render(
        <Input 
          {...defaultProps} 
          onFocus={handleFocus}
          onBlur={handleBlur}
        />
      )
      
      const input = screen.getByRole('textbox')
      
      await user.click(input)
      expect(handleFocus).toHaveBeenCalledTimes(1)
      
      await user.tab()
      expect(handleBlur).toHaveBeenCalledTimes(1)
    })

    it('should handle keyboard events', async () => {
      const handleKeyDown = jest.fn()
      const handleKeyUp = jest.fn()
      const user = userEvent.setup()
      
      render(
        <Input 
          {...defaultProps} 
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
        />
      )
      
      const input = screen.getByRole('textbox')
      input.focus()
      
      await user.keyboard('a')
      
      expect(handleKeyDown).toHaveBeenCalled()
      expect(handleKeyUp).toHaveBeenCalled()
    })

    it('should not accept input when disabled', async () => {
      const user = userEvent.setup()
      render(<Input {...defaultProps} disabled />)
      
      const input = screen.getByRole('textbox')
      await user.type(input, 'test')
      
      expect(input).toHaveValue('')
    })

    it('should not accept input when readonly', async () => {
      const user = userEvent.setup()
      render(<Input {...defaultProps} readOnly defaultValue="readonly" />)
      
      const input = screen.getByRole('textbox')
      await user.type(input, 'test')
      
      expect(input).toHaveValue('readonly')
    })
  })

  describe('Accessibility', () => {
    it('should have proper focus styles', () => {
      render(<Input {...defaultProps} />)
      
      const input = screen.getByRole('textbox')
      expect(input).toHaveClass(
        'focus-visible:outline-none',
        'focus-visible:ring-2',
        'focus-visible:ring-[#E9C46A]',
        'focus-visible:ring-offset-2'
      )
    })

    it('should support aria-label', () => {
      render(<Input {...defaultProps} aria-label="Search input" />)
      
      const input = screen.getByRole('textbox', { name: 'Search input' })
      expect(input).toBeInTheDocument()
    })

    it('should support aria-labelledby', () => {
      render(
        <div>
          <div id="input-label">Custom Label</div>
          <Input {...defaultProps} aria-labelledby="input-label" />
        </div>
      )
      
      const input = screen.getByRole('textbox')
      expect(input).toHaveAttribute('aria-labelledby', 'input-label')
    })

    it('should combine multiple aria-describedby values', () => {
      render(
        <div>
          <div id="external-help">External help</div>
          <Input 
            {...defaultProps} 
            helperText="Internal help" 
            aria-describedby="external-help"
            id="test-input"
          />
        </div>
      )
      
      const input = screen.getByRole('textbox')
      const describedBy = input.getAttribute('aria-describedby')
      expect(describedBy).toContain('external-help')
      expect(describedBy).toContain('test-input-helper')
    })

    it('should be focusable by default', () => {
      render(<Input {...defaultProps} />)
      
      const input = screen.getByRole('textbox')
      input.focus()
      expect(input).toHaveFocus()
    })

    it('should not be focusable when disabled', () => {
      render(<Input {...defaultProps} disabled />)
      
      const input = screen.getByRole('textbox')
      input.focus()
      expect(input).not.toHaveFocus()
    })
  })

  describe('HTML Attributes', () => {
    it('should pass through standard input attributes', () => {
      render(
        <Input 
          {...defaultProps}
          name="username"
          autoComplete="username"
          maxLength={50}
          minLength={3}
          pattern="[a-zA-Z0-9]+"
        />
      )
      
      const input = screen.getByRole('textbox')
      expect(input).toHaveAttribute('name', 'username')
      expect(input).toHaveAttribute('autocomplete', 'username')
      expect(input).toHaveAttribute('maxlength', '50')
      expect(input).toHaveAttribute('minlength', '3')
      expect(input).toHaveAttribute('pattern', '[a-zA-Z0-9]+')
    })

    it('should support data attributes', () => {
      render(<Input {...defaultProps} data-testid="custom-input" data-custom="value" />)
      
      const input = screen.getByTestId('custom-input')
      expect(input).toHaveAttribute('data-custom', 'value')
    })

    it('should handle defaultValue and value props', () => {
      const { rerender } = render(<Input defaultValue="default" />)
      expect(screen.getByRole('textbox')).toHaveValue('default')
      
      rerender(<Input value="controlled" onChange={() => {}} />)
      expect(screen.getByRole('textbox')).toHaveValue('controlled')
    })
  })

  describe('Edge Cases', () => {
    it('should handle rapid state changes', () => {
      const { rerender } = render(<Input {...defaultProps} />)
      
      rerender(<Input {...defaultProps} error="Error" />)
      expect(screen.getByText('Error')).toBeInTheDocument()
      
      rerender(<Input {...defaultProps} helperText="Helper" />)
      expect(screen.getByText('Helper')).toBeInTheDocument()
      expect(screen.queryByText('Error')).not.toBeInTheDocument()
    })

    it('should handle empty string values gracefully', () => {
      render(
        <Input 
          label=""
          error=""
          helperText=""
          placeholder=""
        />
      )
      
      const input = screen.getByRole('textbox')
      expect(input).toBeInTheDocument()
      expect(input).toHaveAttribute('placeholder', '')
    })

    it('should handle special characters in text', async () => {
      const user = userEvent.setup()
      render(<Input {...defaultProps} />)
      
      const input = screen.getByRole('textbox')
      const specialText = '!@#$%^&*()_+-=[]{}|;:,.<>?'
      
      await user.type(input, specialText)
      expect(input).toHaveValue(specialText)
    })

    it('should handle very long text input', async () => {
      const user = userEvent.setup()
      render(<Input {...defaultProps} />)
      
      const input = screen.getByRole('textbox')
      const longText = 'a'.repeat(1000)
      
      await user.type(input, longText)
      expect(input).toHaveValue(longText)
    })
  })

  describe('Theme Integration', () => {
    it('should apply dark mode classes correctly', () => {
      // Mock dark mode
      document.documentElement.classList.add('dark')
      
      render(<Input {...defaultProps} />)
      
      const input = screen.getByRole('textbox')
      expect(input).toHaveClass(
        'dark:border-dark-border',
        'dark:bg-dark-bg-primary',
        'dark:text-dark-text-primary',
        'dark:placeholder:text-dark-text-secondary'
      )
      
      // Cleanup
      document.documentElement.classList.remove('dark')
    })

    it('should handle dark mode error states', () => {
      document.documentElement.classList.add('dark')
      
      render(<Input {...defaultProps} error="Error message" />)
      
      const input = screen.getByRole('textbox')
      const errorMessage = screen.getByText('Error message')
      
      expect(input).toHaveClass('dark:border-red-400')
      expect(errorMessage).toHaveClass('dark:text-red-400')
      
      document.documentElement.classList.remove('dark')
    })
  })

  describe('Performance', () => {
    it('should not re-render unnecessarily', () => {
      const renderSpy = jest.fn()
      
      const TestInput = React.memo((props: InputProps) => {
        renderSpy()
        return <Input {...props} />
      })
      
      const { rerender } = render(<TestInput {...defaultProps} />)
      expect(renderSpy).toHaveBeenCalledTimes(1)
      
      // Re-render with same props
      rerender(<TestInput {...defaultProps} />)
      expect(renderSpy).toHaveBeenCalledTimes(1)
      
      // Re-render with different props
      rerender(<TestInput {...defaultProps} error="New error" />)
      expect(renderSpy).toHaveBeenCalledTimes(2)
    })
  })
})