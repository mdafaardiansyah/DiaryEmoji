import React from 'react'
import { render, screen } from '@testing-library/react'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  cardVariants,
} from '../../../components/ui/Card'

describe('Card Components', () => {
  describe('Card', () => {
    it('renders with default props', () => {
      render(<Card data-testid="card">Card content</Card>)
      
      const card = screen.getByTestId('card')
      expect(card).toBeInTheDocument()
      expect(card).toHaveTextContent('Card content')
      expect(card).toHaveClass(
        'rounded-lg',
        'border',
        'border-gray-200',
        'dark:border-dark-border',
        'bg-white',
        'dark:bg-dark-bg-primary',
        'text-gray-900',
        'dark:text-dark-text-primary',
        'shadow-sm',
        'p-6'
      )
    })

    it('renders with custom className', () => {
      render(
        <Card data-testid="card" className="custom-class">
          Card content
        </Card>
      )
      
      const card = screen.getByTestId('card')
      expect(card).toHaveClass('custom-class')
    })

    it('forwards ref correctly', () => {
      const ref = React.createRef<HTMLDivElement>()
      render(
        <Card ref={ref} data-testid="card">
          Card content
        </Card>
      )
      
      expect(ref.current).toBeInstanceOf(HTMLDivElement)
      expect(ref.current).toBe(screen.getByTestId('card'))
    })

    it('passes through HTML attributes', () => {
      render(
        <Card
          data-testid="card"
          id="test-card"
          role="region"
          aria-label="Test card"
        >
          Card content
        </Card>
      )
      
      const card = screen.getByTestId('card')
      expect(card).toHaveAttribute('id', 'test-card')
      expect(card).toHaveAttribute('role', 'region')
      expect(card).toHaveAttribute('aria-label', 'Test card')
    })

    describe('Variants', () => {
      it('renders default variant', () => {
        render(<Card data-testid="card" variant="default">Content</Card>)
        
        const card = screen.getByTestId('card')
        expect(card).toHaveClass('shadow-sm')
        expect(card).not.toHaveClass('shadow-md', 'border-2')
      })

      it('renders elevated variant', () => {
        render(<Card data-testid="card" variant="elevated">Content</Card>)
        
        const card = screen.getByTestId('card')
        expect(card).toHaveClass('shadow-md')
      })

      it('renders outlined variant', () => {
        render(<Card data-testid="card" variant="outlined">Content</Card>)
        
        const card = screen.getByTestId('card')
        expect(card).toHaveClass('border-2')
      })
    })

    describe('Padding', () => {
      it('renders with no padding', () => {
        render(<Card data-testid="card" padding="none">Content</Card>)
        
        const card = screen.getByTestId('card')
        expect(card).not.toHaveClass('p-4', 'p-6', 'p-8')
      })

      it('renders with small padding', () => {
        render(<Card data-testid="card" padding="sm">Content</Card>)
        
        const card = screen.getByTestId('card')
        expect(card).toHaveClass('p-4')
      })

      it('renders with default padding', () => {
        render(<Card data-testid="card" padding="default">Content</Card>)
        
        const card = screen.getByTestId('card')
        expect(card).toHaveClass('p-6')
      })

      it('renders with large padding', () => {
        render(<Card data-testid="card" padding="lg">Content</Card>)
        
        const card = screen.getByTestId('card')
        expect(card).toHaveClass('p-8')
      })
    })

    describe('Combined Variants', () => {
      it('combines variant and padding correctly', () => {
        render(
          <Card 
            data-testid="card" 
            variant="elevated" 
            padding="lg"
          >
            Content
          </Card>
        )
        
        const card = screen.getByTestId('card')
        expect(card).toHaveClass('shadow-md', 'p-8')
      })

      it('combines outlined variant with small padding', () => {
        render(
          <Card 
            data-testid="card" 
            variant="outlined" 
            padding="sm"
          >
            Content
          </Card>
        )
        
        const card = screen.getByTestId('card')
        expect(card).toHaveClass('border-2', 'p-4')
      })
    })
  })

  describe('CardHeader', () => {
    it('renders with default styling', () => {
      render(<CardHeader data-testid="header">Header content</CardHeader>)
      
      const header = screen.getByTestId('header')
      expect(header).toBeInTheDocument()
      expect(header).toHaveTextContent('Header content')
      expect(header).toHaveClass(
        'flex',
        'flex-col',
        'space-y-1.5',
        'p-6'
      )
    })

    it('renders with custom className', () => {
      render(
        <CardHeader data-testid="header" className="custom-header">
          Header content
        </CardHeader>
      )
      
      const header = screen.getByTestId('header')
      expect(header).toHaveClass('custom-header')
    })

    it('forwards ref correctly', () => {
      const ref = React.createRef<HTMLDivElement>()
      render(
        <CardHeader ref={ref} data-testid="header">
          Header content
        </CardHeader>
      )
      
      expect(ref.current).toBeInstanceOf(HTMLDivElement)
      expect(ref.current).toBe(screen.getByTestId('header'))
    })

    it('passes through HTML attributes', () => {
      render(
        <CardHeader
          data-testid="header"
          id="test-header"
          role="banner"
        >
          Header content
        </CardHeader>
      )
      
      const header = screen.getByTestId('header')
      expect(header).toHaveAttribute('id', 'test-header')
      expect(header).toHaveAttribute('role', 'banner')
    })
  })

  describe('CardTitle', () => {
    it('renders as h3 element with default styling', () => {
      render(<CardTitle>Card Title</CardTitle>)
      
      const title = screen.getByRole('heading', { level: 3 })
      expect(title).toBeInTheDocument()
      expect(title).toHaveTextContent('Card Title')
      expect(title).toHaveClass(
        'text-2xl',
        'font-semibold',
        'leading-none',
        'tracking-tight',
        'text-gray-900',
        'dark:text-dark-text-primary'
      )
    })

    it('renders with custom className', () => {
      render(<CardTitle className="custom-title">Card Title</CardTitle>)
      
      const title = screen.getByRole('heading', { level: 3 })
      expect(title).toHaveClass('custom-title')
    })

    it('forwards ref correctly', () => {
      const ref = React.createRef<HTMLParagraphElement>()
      render(<CardTitle ref={ref}>Card Title</CardTitle>)
      
      expect(ref.current).toBeInstanceOf(HTMLHeadingElement)
      expect(ref.current).toBe(screen.getByRole('heading', { level: 3 }))
    })

    it('passes through HTML attributes', () => {
      render(
        <CardTitle
          id="test-title"
          data-testid="title"
        >
          Card Title
        </CardTitle>
      )
      
      const title = screen.getByTestId('title')
      expect(title).toHaveAttribute('id', 'test-title')
    })

    it('handles long titles', () => {
      const longTitle = 'This is a very long card title that should wrap properly and maintain good typography'
      render(<CardTitle>{longTitle}</CardTitle>)
      
      const title = screen.getByRole('heading', { level: 3 })
      expect(title).toHaveTextContent(longTitle)
    })
  })

  describe('CardDescription', () => {
    it('renders as p element with default styling', () => {
      render(<CardDescription data-testid="description">Card description</CardDescription>)
      
      const description = screen.getByTestId('description')
      expect(description).toBeInTheDocument()
      expect(description).toHaveTextContent('Card description')
      expect(description.tagName).toBe('P')
      expect(description).toHaveClass(
        'text-sm',
        'text-gray-500',
        'dark:text-dark-text-secondary'
      )
    })

    it('renders with custom className', () => {
      render(
        <CardDescription className="custom-description" data-testid="description">
          Card description
        </CardDescription>
      )
      
      const description = screen.getByTestId('description')
      expect(description).toHaveClass('custom-description')
    })

    it('forwards ref correctly', () => {
      const ref = React.createRef<HTMLParagraphElement>()
      render(
        <CardDescription ref={ref} data-testid="description">
          Card description
        </CardDescription>
      )
      
      expect(ref.current).toBeInstanceOf(HTMLParagraphElement)
      expect(ref.current).toBe(screen.getByTestId('description'))
    })

    it('passes through HTML attributes', () => {
      render(
        <CardDescription
          id="test-description"
          data-testid="description"
          role="note"
        >
          Card description
        </CardDescription>
      )
      
      const description = screen.getByTestId('description')
      expect(description).toHaveAttribute('id', 'test-description')
      expect(description).toHaveAttribute('role', 'note')
    })

    it('handles long descriptions', () => {
      const longDescription = 'This is a very long card description that should wrap properly and maintain good readability with appropriate line height and spacing.'
      render(<CardDescription data-testid="description">{longDescription}</CardDescription>)
      
      const description = screen.getByTestId('description')
      expect(description).toHaveTextContent(longDescription)
    })
  })

  describe('CardContent', () => {
    it('renders with default styling', () => {
      render(<CardContent data-testid="content">Card content</CardContent>)
      
      const content = screen.getByTestId('content')
      expect(content).toBeInTheDocument()
      expect(content).toHaveTextContent('Card content')
      expect(content).toHaveClass('p-6', 'pt-0')
    })

    it('renders with custom className', () => {
      render(
        <CardContent className="custom-content" data-testid="content">
          Card content
        </CardContent>
      )
      
      const content = screen.getByTestId('content')
      expect(content).toHaveClass('custom-content')
    })

    it('forwards ref correctly', () => {
      const ref = React.createRef<HTMLDivElement>()
      render(
        <CardContent ref={ref} data-testid="content">
          Card content
        </CardContent>
      )
      
      expect(ref.current).toBeInstanceOf(HTMLDivElement)
      expect(ref.current).toBe(screen.getByTestId('content'))
    })

    it('passes through HTML attributes', () => {
      render(
        <CardContent
          id="test-content"
          data-testid="content"
          role="main"
        >
          Card content
        </CardContent>
      )
      
      const content = screen.getByTestId('content')
      expect(content).toHaveAttribute('id', 'test-content')
      expect(content).toHaveAttribute('role', 'main')
    })

    it('handles complex content', () => {
      render(
        <CardContent data-testid="content">
          <div>Complex content</div>
          <ul>
            <li>Item 1</li>
            <li>Item 2</li>
          </ul>
        </CardContent>
      )
      
      const content = screen.getByTestId('content')
      expect(content).toHaveTextContent('Complex content')
      expect(content).toHaveTextContent('Item 1')
      expect(content).toHaveTextContent('Item 2')
    })
  })

  describe('CardFooter', () => {
    it('renders with default styling', () => {
      render(<CardFooter data-testid="footer">Footer content</CardFooter>)
      
      const footer = screen.getByTestId('footer')
      expect(footer).toBeInTheDocument()
      expect(footer).toHaveTextContent('Footer content')
      expect(footer).toHaveClass(
        'flex',
        'items-center',
        'p-6',
        'pt-0'
      )
    })

    it('renders with custom className', () => {
      render(
        <CardFooter className="custom-footer" data-testid="footer">
          Footer content
        </CardFooter>
      )
      
      const footer = screen.getByTestId('footer')
      expect(footer).toHaveClass('custom-footer')
    })

    it('forwards ref correctly', () => {
      const ref = React.createRef<HTMLDivElement>()
      render(
        <CardFooter ref={ref} data-testid="footer">
          Footer content
        </CardFooter>
      )
      
      expect(ref.current).toBeInstanceOf(HTMLDivElement)
      expect(ref.current).toBe(screen.getByTestId('footer'))
    })

    it('passes through HTML attributes', () => {
      render(
        <CardFooter
          id="test-footer"
          data-testid="footer"
          role="contentinfo"
        >
          Footer content
        </CardFooter>
      )
      
      const footer = screen.getByTestId('footer')
      expect(footer).toHaveAttribute('id', 'test-footer')
      expect(footer).toHaveAttribute('role', 'contentinfo')
    })

    it('handles multiple footer elements', () => {
      render(
        <CardFooter data-testid="footer">
          <button>Cancel</button>
          <button>Save</button>
        </CardFooter>
      )
      
      const footer = screen.getByTestId('footer')
      expect(footer).toHaveTextContent('Cancel')
      expect(footer).toHaveTextContent('Save')
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument()
    })
  })

  describe('Complete Card Structure', () => {
    it('renders complete card with all components', () => {
      render(
        <Card data-testid="complete-card">
          <CardHeader>
            <CardTitle>Test Card</CardTitle>
            <CardDescription>This is a test card description</CardDescription>
          </CardHeader>
          <CardContent>
            <p>This is the main content of the card.</p>
          </CardContent>
          <CardFooter>
            <button>Action</button>
          </CardFooter>
        </Card>
      )
      
      const card = screen.getByTestId('complete-card')
      expect(card).toBeInTheDocument()
      
      const title = screen.getByRole('heading', { level: 3 })
      expect(title).toHaveTextContent('Test Card')
      
      const description = screen.getByText('This is a test card description')
      expect(description).toBeInTheDocument()
      
      const content = screen.getByText('This is the main content of the card.')
      expect(content).toBeInTheDocument()
      
      const button = screen.getByRole('button', { name: 'Action' })
      expect(button).toBeInTheDocument()
    })

    it('renders card with only header and content', () => {
      render(
        <Card data-testid="partial-card">
          <CardHeader>
            <CardTitle>Partial Card</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Content only</p>
          </CardContent>
        </Card>
      )
      
      const card = screen.getByTestId('partial-card')
      expect(card).toBeInTheDocument()
      
      const title = screen.getByRole('heading', { level: 3 })
      expect(title).toHaveTextContent('Partial Card')
      
      const content = screen.getByText('Content only')
      expect(content).toBeInTheDocument()
      
      // Should not have description or footer
      expect(screen.queryByText('This is a test card description')).not.toBeInTheDocument()
    })
  })

  describe('cardVariants Function', () => {
    it('generates correct classes for default variant', () => {
      const classes = cardVariants()
      expect(classes).toContain('rounded-lg')
      expect(classes).toContain('border')
      expect(classes).toContain('border-gray-200')
      expect(classes).toContain('dark:border-dark-border')
      expect(classes).toContain('bg-white')
      expect(classes).toContain('dark:bg-dark-bg-primary')
      expect(classes).toContain('text-gray-900')
      expect(classes).toContain('dark:text-dark-text-primary')
      expect(classes).toContain('shadow-sm')
      expect(classes).toContain('p-6')
    })

    it('generates correct classes for elevated variant', () => {
      const classes = cardVariants({ variant: 'elevated' })
      expect(classes).toContain('shadow-md')
    })

    it('generates correct classes for outlined variant', () => {
      const classes = cardVariants({ variant: 'outlined' })
      expect(classes).toContain('border-2')
    })

    it('generates correct classes for different padding options', () => {
      expect(cardVariants({ padding: 'none' })).not.toContain('p-')
      expect(cardVariants({ padding: 'sm' })).toContain('p-4')
      expect(cardVariants({ padding: 'default' })).toContain('p-6')
      expect(cardVariants({ padding: 'lg' })).toContain('p-8')
    })

    it('combines variant and padding correctly', () => {
      const classes = cardVariants({ variant: 'elevated', padding: 'lg' })
      expect(classes).toContain('shadow-md')
      expect(classes).toContain('p-8')
    })
  })

  describe('Theme Integration', () => {
    it('applies dark mode classes to all components', () => {
      render(
        <Card data-testid="card">
          <CardHeader data-testid="header">
            <CardTitle data-testid="title">Title</CardTitle>
            <CardDescription data-testid="description">Description</CardDescription>
          </CardHeader>
          <CardContent data-testid="content">Content</CardContent>
          <CardFooter data-testid="footer">Footer</CardFooter>
        </Card>
      )
      
      const card = screen.getByTestId('card')
      expect(card).toHaveClass(
        'dark:border-dark-border',
        'dark:bg-dark-bg-primary',
        'dark:text-dark-text-primary'
      )
      
      const title = screen.getByTestId('title')
      expect(title).toHaveClass('dark:text-dark-text-primary')
      
      const description = screen.getByTestId('description')
      expect(description).toHaveClass('dark:text-dark-text-secondary')
    })
  })

  describe('Accessibility', () => {
    it('maintains proper heading hierarchy', () => {
      render(
        <Card>
          <CardHeader>
            <CardTitle>Main Title</CardTitle>
          </CardHeader>
        </Card>
      )
      
      const title = screen.getByRole('heading', { level: 3 })
      expect(title).toBeInTheDocument()
    })

    it('supports custom ARIA attributes', () => {
      render(
        <Card
          role="article"
          aria-labelledby="card-title"
          data-testid="card"
        >
          <CardHeader>
            <CardTitle id="card-title">Accessible Card</CardTitle>
          </CardHeader>
        </Card>
      )
      
      const card = screen.getByTestId('card')
      expect(card).toHaveAttribute('role', 'article')
      expect(card).toHaveAttribute('aria-labelledby', 'card-title')
      
      const title = screen.getByRole('heading', { level: 3 })
      expect(title).toHaveAttribute('id', 'card-title')
    })
  })

  describe('Edge Cases', () => {
    it('handles empty content gracefully', () => {
      render(
        <Card data-testid="empty-card">
          <CardHeader>
            <CardTitle></CardTitle>
            <CardDescription></CardDescription>
          </CardHeader>
          <CardContent></CardContent>
          <CardFooter></CardFooter>
        </Card>
      )
      
      const card = screen.getByTestId('empty-card')
      expect(card).toBeInTheDocument()
    })

    it('handles null/undefined children', () => {
      render(
        <Card data-testid="null-card">
          {null}
          {undefined}
          <CardContent>Valid content</CardContent>
        </Card>
      )
      
      const card = screen.getByTestId('null-card')
      expect(card).toBeInTheDocument()
      expect(card).toHaveTextContent('Valid content')
    })

    it('handles very long content', () => {
      const longContent = 'Lorem ipsum '.repeat(100)
      render(
        <Card data-testid="long-card">
          <CardContent>{longContent}</CardContent>
        </Card>
      )
      
      const card = screen.getByTestId('long-card')
      expect(card).toHaveTextContent(longContent)
    })
  })
})