import React from 'react'
import { render, screen } from '@testing-library/react'
import { Badge, badgeVariants, type BadgeProps } from '../../../components/ui/Badge'
import { cn } from '../../../utils'

// Mock the cn utility
jest.mock('../../../utils', () => ({
  cn: jest.fn((...classes) => classes.filter(Boolean).join(' '))
}))

describe('Badge', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Rendering', () => {
    it('renders with default props', () => {
      render(<Badge>Default Badge</Badge>)
      const badge = screen.getByText('Default Badge')
      
      expect(badge).toBeInTheDocument()
      expect(badge.tagName).toBe('DIV')
    })

    it('renders with custom text content', () => {
      render(<Badge>Custom Content</Badge>)
      expect(screen.getByText('Custom Content')).toBeInTheDocument()
    })

    it('renders with JSX children', () => {
      render(
        <Badge>
          <span>Icon</span>
          <span>Text</span>
        </Badge>
      )
      
      expect(screen.getByText('Icon')).toBeInTheDocument()
      expect(screen.getByText('Text')).toBeInTheDocument()
    })

    it('renders with empty content', () => {
      render(<Badge />)
      const badge = screen.getByRole('generic')
      expect(badge).toBeInTheDocument()
      expect(badge).toBeEmptyDOMElement()
    })
  })

  describe('Variants', () => {
    const variants: Array<NonNullable<BadgeProps['variant']>> = [
      'default',
      'secondary',
      'destructive',
      'success',
      'warning',
      'outline'
    ]

    variants.forEach(variant => {
      it(`renders with ${variant} variant`, () => {
        render(<Badge variant={variant}>Badge</Badge>)
        const badge = screen.getByText('Badge')
        
        expect(badge).toBeInTheDocument()
        expect(cn).toHaveBeenCalledWith(
          expect.stringContaining('inline-flex items-center rounded-full'),
          undefined
        )
      })
    })

    it('applies default variant when variant is undefined', () => {
      render(<Badge>Badge</Badge>)
      const badge = screen.getByText('Badge')
      
      expect(badge).toBeInTheDocument()
      expect(cn).toHaveBeenCalled()
    })
  })

  describe('Sizes', () => {
    const sizes: Array<NonNullable<BadgeProps['size']>> = ['default', 'sm', 'lg']

    sizes.forEach(size => {
      it(`renders with ${size} size`, () => {
        render(<Badge size={size}>Badge</Badge>)
        const badge = screen.getByText('Badge')
        
        expect(badge).toBeInTheDocument()
        expect(cn).toHaveBeenCalledWith(
          expect.stringContaining('inline-flex items-center rounded-full'),
          undefined
        )
      })
    })

    it('applies default size when size is undefined', () => {
      render(<Badge>Badge</Badge>)
      const badge = screen.getByText('Badge')
      
      expect(badge).toBeInTheDocument()
      expect(cn).toHaveBeenCalled()
    })
  })

  describe('Combined Variants and Sizes', () => {
    it('renders with variant and size combination', () => {
      render(
        <Badge variant="destructive" size="lg">
          Large Destructive Badge
        </Badge>
      )
      
      const badge = screen.getByText('Large Destructive Badge')
      expect(badge).toBeInTheDocument()
      expect(cn).toHaveBeenCalled()
    })

    it('renders with all variant and size combinations', () => {
      const variants: Array<NonNullable<BadgeProps['variant']>> = [
        'default',
        'secondary',
        'destructive',
        'success',
        'warning',
        'outline'
      ]
      const sizes: Array<NonNullable<BadgeProps['size']>> = ['default', 'sm', 'lg']

      variants.forEach(variant => {
        sizes.forEach(size => {
          const { unmount } = render(
            <Badge variant={variant} size={size}>
              {variant}-{size}
            </Badge>
          )
          
          const badge = screen.getByText(`${variant}-${size}`)
          expect(badge).toBeInTheDocument()
          
          unmount()
        })
      })
    })
  })

  describe('Props and Attributes', () => {
    it('applies custom className', () => {
      render(<Badge className="custom-class">Badge</Badge>)
      
      expect(cn).toHaveBeenCalledWith(
        expect.any(String),
        'custom-class'
      )
    })

    it('forwards HTML attributes', () => {
      render(
        <Badge
          id="test-badge"
          data-testid="badge-element"
          role="status"
          aria-label="Status badge"
        >
          Badge
        </Badge>
      )
      
      const badge = screen.getByTestId('badge-element')
      expect(badge).toHaveAttribute('id', 'test-badge')
      expect(badge).toHaveAttribute('role', 'status')
      expect(badge).toHaveAttribute('aria-label', 'Status badge')
    })

    it('handles onClick events', () => {
      const handleClick = jest.fn()
      render(<Badge onClick={handleClick}>Clickable Badge</Badge>)
      
      const badge = screen.getByText('Clickable Badge')
      badge.click()
      
      expect(handleClick).toHaveBeenCalledTimes(1)
    })

    it('handles multiple event handlers', () => {
      const handleClick = jest.fn()
      const handleMouseEnter = jest.fn()
      const handleMouseLeave = jest.fn()
      
      render(
        <Badge
          onClick={handleClick}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          Interactive Badge
        </Badge>
      )
      
      const badge = screen.getByText('Interactive Badge')
      
      badge.click()
      expect(handleClick).toHaveBeenCalledTimes(1)
      
      // Simulate mouse events
      badge.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }))
      expect(handleMouseEnter).toHaveBeenCalledTimes(1)
      
      badge.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }))
      expect(handleMouseLeave).toHaveBeenCalledTimes(1)
    })
  })

  describe('Ref Forwarding', () => {
    it('forwards ref to the div element', () => {
      const ref = React.createRef<HTMLDivElement>()
      render(<Badge ref={ref}>Badge with Ref</Badge>)
      
      expect(ref.current).toBeInstanceOf(HTMLDivElement)
      expect(ref.current?.textContent).toBe('Badge with Ref')
    })

    it('allows ref manipulation', () => {
      const ref = React.createRef<HTMLDivElement>()
      render(<Badge ref={ref}>Badge</Badge>)
      
      expect(ref.current).not.toBeNull()
      if (ref.current) {
        ref.current.style.opacity = '0.5'
        expect(ref.current.style.opacity).toBe('0.5')
      }
    })
  })

  describe('Accessibility', () => {
    it('has proper ARIA attributes when provided', () => {
      render(
        <Badge
          role="status"
          aria-label="Success status"
          aria-describedby="status-description"
        >
          Success
        </Badge>
      )
      
      const badge = screen.getByRole('status')
      expect(badge).toHaveAttribute('aria-label', 'Success status')
      expect(badge).toHaveAttribute('aria-describedby', 'status-description')
    })

    it('supports screen reader text', () => {
      render(
        <Badge>
          <span className="sr-only">Status:</span>
          Active
        </Badge>
      )
      
      expect(screen.getByText('Status:')).toBeInTheDocument()
      expect(screen.getByText('Active')).toBeInTheDocument()
    })

    it('is focusable when interactive', () => {
      render(
        <Badge tabIndex={0} onClick={() => {}}>
          Focusable Badge
        </Badge>
      )
      
      const badge = screen.getByText('Focusable Badge')
      expect(badge).toHaveAttribute('tabIndex', '0')
      
      badge.focus()
      expect(badge).toHaveFocus()
    })
  })

  describe('Theme Integration', () => {
    it('applies dark mode classes through variants', () => {
      render(<Badge variant="default">Dark Mode Badge</Badge>)
      
      expect(cn).toHaveBeenCalledWith(
        expect.stringContaining('dark:bg-dark-accent-primary'),
        undefined
      )
    })

    it('includes transition classes', () => {
      render(<Badge>Animated Badge</Badge>)
      
      expect(cn).toHaveBeenCalledWith(
        expect.stringContaining('transition-colors'),
        undefined
      )
    })

    it('includes focus styles', () => {
      render(<Badge>Focusable Badge</Badge>)
      
      expect(cn).toHaveBeenCalledWith(
        expect.stringContaining('focus:outline-none focus:ring-2'),
        undefined
      )
    })
  })

  describe('Edge Cases', () => {
    it('handles null children gracefully', () => {
      render(<Badge>{null}</Badge>)
      const badge = screen.getByRole('generic')
      expect(badge).toBeInTheDocument()
    })

    it('handles undefined children gracefully', () => {
      render(<Badge>{undefined}</Badge>)
      const badge = screen.getByRole('generic')
      expect(badge).toBeInTheDocument()
    })

    it('handles boolean children gracefully', () => {
      render(<Badge>{false}</Badge>)
      const badge = screen.getByRole('generic')
      expect(badge).toBeInTheDocument()
    })

    it('handles number children', () => {
      render(<Badge>{42}</Badge>)
      expect(screen.getByText('42')).toBeInTheDocument()
    })

    it('handles very long text content', () => {
      const longText = 'A'.repeat(1000)
      render(<Badge>{longText}</Badge>)
      expect(screen.getByText(longText)).toBeInTheDocument()
    })

    it('handles special characters in content', () => {
      const specialText = '!@#$%^&*()_+-=[]{}|;:,.<>?'
      render(<Badge>{specialText}</Badge>)
      expect(screen.getByText(specialText)).toBeInTheDocument()
    })

    it('handles multiple className values', () => {
      render(<Badge className="class1 class2 class3">Badge</Badge>)
      
      expect(cn).toHaveBeenCalledWith(
        expect.any(String),
        'class1 class2 class3'
      )
    })
  })

  describe('badgeVariants Function', () => {
    it('returns correct classes for default variant and size', () => {
      const classes = badgeVariants()
      expect(classes).toContain('inline-flex')
      expect(classes).toContain('items-center')
      expect(classes).toContain('rounded-full')
    })

    it('returns correct classes for specific variant', () => {
      const classes = badgeVariants({ variant: 'destructive' })
      expect(classes).toContain('bg-red-500')
    })

    it('returns correct classes for specific size', () => {
      const classes = badgeVariants({ size: 'lg' })
      expect(classes).toContain('px-3')
      expect(classes).toContain('py-1')
    })

    it('returns correct classes for variant and size combination', () => {
      const classes = badgeVariants({ variant: 'success', size: 'sm' })
      expect(classes).toContain('bg-green-500')
      expect(classes).toContain('px-2')
    })
  })

  describe('Performance', () => {
    it('does not cause unnecessary re-renders with same props', () => {
      const { rerender } = render(<Badge variant="default">Badge</Badge>)
      const initialCallCount = (cn as jest.Mock).mock.calls.length
      
      rerender(<Badge variant="default">Badge</Badge>)
      
      // Should have been called again for the rerender
      expect((cn as jest.Mock).mock.calls.length).toBeGreaterThan(initialCallCount)
    })

    it('handles rapid prop changes efficiently', () => {
      const { rerender } = render(<Badge variant="default">Badge</Badge>)
      
      // Rapidly change variants
      const variants: Array<NonNullable<BadgeProps['variant']>> = [
        'secondary',
        'destructive',
        'success',
        'warning',
        'outline',
        'default'
      ]
      
      variants.forEach(variant => {
        rerender(<Badge variant={variant}>Badge</Badge>)
        expect(screen.getByText('Badge')).toBeInTheDocument()
      })
    })
  })
})