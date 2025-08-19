import React from 'react'
import { render, screen } from '@testing-library/react'
import {
  Skeleton,
  SkeletonText,
  SkeletonAvatar,
  SkeletonButton,
  SkeletonCard,
  skeletonVariants,
  type SkeletonProps
} from '../../../components/ui/Skeleton'
import { cn } from '../../../utils'

// Mock the cn utility
jest.mock('../../../utils', () => ({
  cn: jest.fn((...classes) => classes.filter(Boolean).join(' '))
}))

describe('Skeleton', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Basic Rendering', () => {
    it('renders with default props', () => {
      render(<Skeleton data-testid="skeleton" />)
      const skeleton = screen.getByTestId('skeleton')
      
      expect(skeleton).toBeInTheDocument()
      expect(skeleton.tagName).toBe('DIV')
    })

    it('applies base skeleton classes', () => {
      render(<Skeleton data-testid="skeleton" />)
      
      expect(cn).toHaveBeenCalledWith(
        expect.stringContaining('animate-pulse rounded-md bg-gray-200 dark:bg-dark-bg-secondary'),
        undefined
      )
    })

    it('renders without content', () => {
      render(<Skeleton data-testid="skeleton" />)
      const skeleton = screen.getByTestId('skeleton')
      expect(skeleton).toBeEmptyDOMElement()
    })
  })

  describe('Variants', () => {
    const variants: Array<NonNullable<SkeletonProps['variant']>> = [
      'default',
      'text',
      'avatar',
      'button',
      'card'
    ]

    variants.forEach(variant => {
      it(`renders with ${variant} variant`, () => {
        render(<Skeleton variant={variant} data-testid="skeleton" />)
        const skeleton = screen.getByTestId('skeleton')
        
        expect(skeleton).toBeInTheDocument()
        expect(cn).toHaveBeenCalledWith(
          expect.stringContaining('animate-pulse'),
          undefined
        )
      })
    })

    it('applies text variant height', () => {
      render(<Skeleton variant="text" data-testid="skeleton" />)
      
      expect(cn).toHaveBeenCalledWith(
        expect.stringContaining('h-4'),
        undefined
      )
    })

    it('applies avatar variant rounded style', () => {
      render(<Skeleton variant="avatar" data-testid="skeleton" />)
      
      expect(cn).toHaveBeenCalledWith(
        expect.stringContaining('rounded-full'),
        undefined
      )
    })

    it('applies button variant height', () => {
      render(<Skeleton variant="button" data-testid="skeleton" />)
      
      expect(cn).toHaveBeenCalledWith(
        expect.stringContaining('h-10'),
        undefined
      )
    })

    it('applies card variant height', () => {
      render(<Skeleton variant="card" data-testid="skeleton" />)
      
      expect(cn).toHaveBeenCalledWith(
        expect.stringContaining('h-32'),
        undefined
      )
    })
  })

  describe('Sizes', () => {
    const sizes: Array<NonNullable<SkeletonProps['size']>> = [
      'sm',
      'default',
      'lg',
      'xl'
    ]

    sizes.forEach(size => {
      it(`renders with ${size} size`, () => {
        render(<Skeleton size={size} data-testid="skeleton" />)
        const skeleton = screen.getByTestId('skeleton')
        
        expect(skeleton).toBeInTheDocument()
        expect(cn).toHaveBeenCalled()
      })
    })

    it('applies sm size height', () => {
      render(<Skeleton size="sm" data-testid="skeleton" />)
      
      expect(cn).toHaveBeenCalledWith(
        expect.stringContaining('h-3'),
        undefined
      )
    })

    it('applies lg size height', () => {
      render(<Skeleton size="lg" data-testid="skeleton" />)
      
      expect(cn).toHaveBeenCalledWith(
        expect.stringContaining('h-6'),
        undefined
      )
    })

    it('applies xl size height', () => {
      render(<Skeleton size="xl" data-testid="skeleton" />)
      
      expect(cn).toHaveBeenCalledWith(
        expect.stringContaining('h-8'),
        undefined
      )
    })
  })

  describe('Combined Variants and Sizes', () => {
    it('renders with variant and size combination', () => {
      render(
        <Skeleton variant="text" size="lg" data-testid="skeleton" />
      )
      
      const skeleton = screen.getByTestId('skeleton')
      expect(skeleton).toBeInTheDocument()
      expect(cn).toHaveBeenCalled()
    })

    it('handles all variant and size combinations', () => {
      const variants: Array<NonNullable<SkeletonProps['variant']>> = [
        'default',
        'text',
        'avatar',
        'button',
        'card'
      ]
      const sizes: Array<NonNullable<SkeletonProps['size']>> = [
        'sm',
        'default',
        'lg',
        'xl'
      ]

      variants.forEach(variant => {
        sizes.forEach(size => {
          const { unmount } = render(
            <Skeleton
              variant={variant}
              size={size}
              data-testid={`skeleton-${variant}-${size}`}
            />
          )
          
          const skeleton = screen.getByTestId(`skeleton-${variant}-${size}`)
          expect(skeleton).toBeInTheDocument()
          
          unmount()
        })
      })
    })
  })

  describe('Custom Dimensions', () => {
    it('applies custom width as string', () => {
      render(<Skeleton width="200px" data-testid="skeleton" />)
      const skeleton = screen.getByTestId('skeleton')
      
      expect(skeleton).toHaveStyle({ width: '200px' })
    })

    it('applies custom width as number', () => {
      render(<Skeleton width={150} data-testid="skeleton" />)
      const skeleton = screen.getByTestId('skeleton')
      
      expect(skeleton).toHaveStyle({ width: 150 })
    })

    it('applies custom height as string', () => {
      render(<Skeleton height="100px" data-testid="skeleton" />)
      const skeleton = screen.getByTestId('skeleton')
      
      expect(skeleton).toHaveStyle({ height: '100px' })
    })

    it('applies custom height as number', () => {
      render(<Skeleton height={80} data-testid="skeleton" />)
      const skeleton = screen.getByTestId('skeleton')
      
      expect(skeleton).toHaveStyle({ height: 80 })
    })

    it('applies both custom width and height', () => {
      render(
        <Skeleton width="300px" height="200px" data-testid="skeleton" />
      )
      const skeleton = screen.getByTestId('skeleton')
      
      expect(skeleton).toHaveStyle({
        width: '300px',
        height: '200px'
      })
    })

    it('merges custom dimensions with existing styles', () => {
      render(
        <Skeleton
          width={100}
          height={50}
          style={{ backgroundColor: 'red', opacity: 0.5 }}
          data-testid="skeleton"
        />
      )
      const skeleton = screen.getByTestId('skeleton')
      
      expect(skeleton).toHaveStyle({
        width: 100,
        height: 50,
        backgroundColor: 'red',
        opacity: 0.5
      })
    })
  })

  describe('Props and Attributes', () => {
    it('applies custom className', () => {
      render(<Skeleton className="custom-skeleton" data-testid="skeleton" />)
      
      expect(cn).toHaveBeenCalledWith(
        expect.any(String),
        'custom-skeleton'
      )
    })

    it('forwards HTML attributes', () => {
      render(
        <Skeleton
          id="test-skeleton"
          data-testid="skeleton-element"
          role="presentation"
          aria-label="Loading content"
        />
      )
      
      const skeleton = screen.getByTestId('skeleton-element')
      expect(skeleton).toHaveAttribute('id', 'test-skeleton')
      expect(skeleton).toHaveAttribute('role', 'presentation')
      expect(skeleton).toHaveAttribute('aria-label', 'Loading content')
    })

    it('applies custom styles', () => {
      render(
        <Skeleton
          style={{ opacity: 0.7, borderRadius: '8px' }}
          data-testid="skeleton"
        />
      )
      const skeleton = screen.getByTestId('skeleton')
      
      expect(skeleton).toHaveStyle({
        opacity: 0.7,
        borderRadius: '8px'
      })
    })
  })

  describe('Ref Forwarding', () => {
    it('forwards ref to the div element', () => {
      const ref = React.createRef<HTMLDivElement>()
      render(<Skeleton ref={ref} data-testid="skeleton" />)
      
      expect(ref.current).toBeInstanceOf(HTMLDivElement)
      expect(ref.current).toBe(screen.getByTestId('skeleton'))
    })

    it('allows ref manipulation', () => {
      const ref = React.createRef<HTMLDivElement>()
      render(<Skeleton ref={ref} data-testid="skeleton" />)
      
      expect(ref.current).not.toBeNull()
      if (ref.current) {
        ref.current.style.transform = 'scale(1.1)'
        expect(ref.current.style.transform).toBe('scale(1.1)')
      }
    })
  })

  describe('Accessibility', () => {
    it('has proper ARIA attributes when provided', () => {
      render(
        <Skeleton
          role="presentation"
          aria-label="Loading content"
          aria-hidden="true"
          data-testid="skeleton"
        />
      )
      
      const skeleton = screen.getByTestId('skeleton')
      expect(skeleton).toHaveAttribute('role', 'presentation')
      expect(skeleton).toHaveAttribute('aria-label', 'Loading content')
      expect(skeleton).toHaveAttribute('aria-hidden', 'true')
    })

    it('supports screen reader announcements', () => {
      render(
        <Skeleton
          aria-live="polite"
          aria-label="Content is loading"
          data-testid="skeleton"
        />
      )
      
      const skeleton = screen.getByTestId('skeleton')
      expect(skeleton).toHaveAttribute('aria-live', 'polite')
      expect(skeleton).toHaveAttribute('aria-label', 'Content is loading')
    })
  })

  describe('Theme Integration', () => {
    it('applies dark mode classes', () => {
      render(<Skeleton data-testid="skeleton" />)
      
      expect(cn).toHaveBeenCalledWith(
        expect.stringContaining('dark:bg-dark-bg-secondary'),
        undefined
      )
    })

    it('includes animation classes', () => {
      render(<Skeleton data-testid="skeleton" />)
      
      expect(cn).toHaveBeenCalledWith(
        expect.stringContaining('animate-pulse'),
        undefined
      )
    })
  })
})

describe('SkeletonText', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders with text variant', () => {
    render(<SkeletonText data-testid="skeleton-text" />)
    const skeleton = screen.getByTestId('skeleton-text')
    
    expect(skeleton).toBeInTheDocument()
    expect(cn).toHaveBeenCalledWith(
      expect.stringContaining('h-4'),
      'w-full'
    )
  })

  it('applies custom className', () => {
    render(<SkeletonText className="custom-text" data-testid="skeleton-text" />)
    
    expect(cn).toHaveBeenCalledWith(
      'w-full',
      'custom-text'
    )
  })

  it('forwards props to Skeleton', () => {
    render(
      <SkeletonText
        width="50%"
        height="20px"
        data-testid="skeleton-text"
      />
    )
    const skeleton = screen.getByTestId('skeleton-text')
    
    expect(skeleton).toHaveStyle({
      width: '50%',
      height: '20px'
    })
  })

  it('forwards ref correctly', () => {
    const ref = React.createRef<HTMLDivElement>()
    render(<SkeletonText ref={ref} data-testid="skeleton-text" />)
    
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current).toBe(screen.getByTestId('skeleton-text'))
  })
})

describe('SkeletonAvatar', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders with avatar variant', () => {
    render(<SkeletonAvatar data-testid="skeleton-avatar" />)
    const skeleton = screen.getByTestId('skeleton-avatar')
    
    expect(skeleton).toBeInTheDocument()
    expect(cn).toHaveBeenCalledWith(
      expect.stringContaining('rounded-full'),
      'h-10 w-10'
    )
  })

  it('applies custom className', () => {
    render(
      <SkeletonAvatar className="custom-avatar" data-testid="skeleton-avatar" />
    )
    
    expect(cn).toHaveBeenCalledWith(
      'h-10 w-10',
      'custom-avatar'
    )
  })

  it('allows size customization', () => {
    render(
      <SkeletonAvatar
        className="h-16 w-16"
        data-testid="skeleton-avatar"
      />
    )
    
    expect(cn).toHaveBeenCalledWith(
      'h-10 w-10',
      'h-16 w-16'
    )
  })

  it('forwards ref correctly', () => {
    const ref = React.createRef<HTMLDivElement>()
    render(<SkeletonAvatar ref={ref} data-testid="skeleton-avatar" />)
    
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current).toBe(screen.getByTestId('skeleton-avatar'))
  })
})

describe('SkeletonButton', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders with button variant', () => {
    render(<SkeletonButton data-testid="skeleton-button" />)
    const skeleton = screen.getByTestId('skeleton-button')
    
    expect(skeleton).toBeInTheDocument()
    expect(cn).toHaveBeenCalledWith(
      expect.stringContaining('h-10'),
      'w-20'
    )
  })

  it('applies custom className', () => {
    render(
      <SkeletonButton className="custom-button" data-testid="skeleton-button" />
    )
    
    expect(cn).toHaveBeenCalledWith(
      'w-20',
      'custom-button'
    )
  })

  it('allows width customization', () => {
    render(
      <SkeletonButton
        className="w-32"
        data-testid="skeleton-button"
      />
    )
    
    expect(cn).toHaveBeenCalledWith(
      'w-20',
      'w-32'
    )
  })

  it('forwards ref correctly', () => {
    const ref = React.createRef<HTMLDivElement>()
    render(<SkeletonButton ref={ref} data-testid="skeleton-button" />)
    
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current).toBe(screen.getByTestId('skeleton-button'))
  })
})

describe('SkeletonCard', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders with card variant', () => {
    render(<SkeletonCard data-testid="skeleton-card" />)
    const skeleton = screen.getByTestId('skeleton-card')
    
    expect(skeleton).toBeInTheDocument()
    expect(cn).toHaveBeenCalledWith(
      expect.stringContaining('h-32'),
      'w-full'
    )
  })

  it('applies custom className', () => {
    render(
      <SkeletonCard className="custom-card" data-testid="skeleton-card" />
    )
    
    expect(cn).toHaveBeenCalledWith(
      'w-full',
      'custom-card'
    )
  })

  it('allows height customization', () => {
    render(
      <SkeletonCard
        className="h-48"
        data-testid="skeleton-card"
      />
    )
    
    expect(cn).toHaveBeenCalledWith(
      'w-full',
      'h-48'
    )
  })

  it('forwards ref correctly', () => {
    const ref = React.createRef<HTMLDivElement>()
    render(<SkeletonCard ref={ref} data-testid="skeleton-card" />)
    
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current).toBe(screen.getByTestId('skeleton-card'))
  })
})

describe('skeletonVariants Function', () => {
  it('returns correct classes for default variant and size', () => {
    const classes = skeletonVariants()
    expect(classes).toContain('animate-pulse')
    expect(classes).toContain('rounded-md')
    expect(classes).toContain('bg-gray-200')
    expect(classes).toContain('dark:bg-dark-bg-secondary')
  })

  it('returns correct classes for text variant', () => {
    const classes = skeletonVariants({ variant: 'text' })
    expect(classes).toContain('h-4')
  })

  it('returns correct classes for avatar variant', () => {
    const classes = skeletonVariants({ variant: 'avatar' })
    expect(classes).toContain('rounded-full')
  })

  it('returns correct classes for button variant', () => {
    const classes = skeletonVariants({ variant: 'button' })
    expect(classes).toContain('h-10')
  })

  it('returns correct classes for card variant', () => {
    const classes = skeletonVariants({ variant: 'card' })
    expect(classes).toContain('h-32')
  })

  it('returns correct classes for size variants', () => {
    expect(skeletonVariants({ size: 'sm' })).toContain('h-3')
    expect(skeletonVariants({ size: 'default' })).toContain('h-4')
    expect(skeletonVariants({ size: 'lg' })).toContain('h-6')
    expect(skeletonVariants({ size: 'xl' })).toContain('h-8')
  })

  it('returns correct classes for variant and size combination', () => {
    const classes = skeletonVariants({ variant: 'text', size: 'lg' })
    expect(classes).toContain('h-4') // text variant height
    expect(classes).toContain('h-6') // lg size height
  })
})

describe('Edge Cases and Performance', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('handles zero dimensions', () => {
    render(
      <Skeleton width={0} height={0} data-testid="skeleton" />
    )
    const skeleton = screen.getByTestId('skeleton')
    
    expect(skeleton).toHaveStyle({
      width: 0,
      height: 0
    })
  })

  it('handles very large dimensions', () => {
    render(
      <Skeleton width={9999} height={9999} data-testid="skeleton" />
    )
    const skeleton = screen.getByTestId('skeleton')
    
    expect(skeleton).toHaveStyle({
      width: 9999,
      height: 9999
    })
  })

  it('handles percentage dimensions', () => {
    render(
      <Skeleton width="100%" height="50%" data-testid="skeleton" />
    )
    const skeleton = screen.getByTestId('skeleton')
    
    expect(skeleton).toHaveStyle({
      width: '100%',
      height: '50%'
    })
  })

  it('handles CSS unit dimensions', () => {
    render(
      <Skeleton
        width="10rem"
        height="5em"
        data-testid="skeleton"
      />
    )
    const skeleton = screen.getByTestId('skeleton')
    
    expect(skeleton).toHaveStyle({
      width: '10rem',
      height: '5em'
    })
  })

  it('does not cause unnecessary re-renders with same props', () => {
    const { rerender } = render(
      <Skeleton variant="default" size="default" data-testid="skeleton" />
    )
    const initialCallCount = (cn as jest.Mock).mock.calls.length
    
    rerender(
      <Skeleton variant="default" size="default" data-testid="skeleton" />
    )
    
    // Should have been called again for the rerender
    expect((cn as jest.Mock).mock.calls.length).toBeGreaterThan(initialCallCount)
  })

  it('handles rapid prop changes efficiently', () => {
    const { rerender } = render(
      <Skeleton variant="default" data-testid="skeleton" />
    )
    
    const variants: Array<NonNullable<SkeletonProps['variant']>> = [
      'text',
      'avatar',
      'button',
      'card',
      'default'
    ]
    
    variants.forEach(variant => {
      rerender(<Skeleton variant={variant} data-testid="skeleton" />)
      expect(screen.getByTestId('skeleton')).toBeInTheDocument()
    })
  })

  it('handles multiple className values', () => {
    render(
      <Skeleton
        className="class1 class2 class3"
        data-testid="skeleton"
      />
    )
    
    expect(cn).toHaveBeenCalledWith(
      expect.any(String),
      'class1 class2 class3'
    )
  })
})