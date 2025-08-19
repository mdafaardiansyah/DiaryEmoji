import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Modal, ModalHeader, ModalFooter, ModalProps } from '../../../components/ui/Modal'
import { renderWithProviders } from '../../utils/testUtils'

// Mock createPortal to render in the same container
jest.mock('react-dom', () => ({
  ...jest.requireActual('react-dom'),
  createPortal: (node: React.ReactNode) => node,
}))

describe('Modal Component', () => {
  const defaultProps: ModalProps = {
    isOpen: true,
    onClose: jest.fn(),
    children: <div>Modal Content</div>
  }

  beforeEach(() => {
    jest.clearAllMocks()
    // Reset body overflow style
    document.body.style.overflow = 'unset'
  })

  afterEach(() => {
    // Cleanup body overflow style
    document.body.style.overflow = 'unset'
  })

  describe('Rendering', () => {
    it('should render when isOpen is true', () => {
      render(<Modal {...defaultProps} />)
      
      expect(screen.getByRole('dialog')).toBeInTheDocument()
      expect(screen.getByText('Modal Content')).toBeInTheDocument()
    })

    it('should not render when isOpen is false', () => {
      render(<Modal {...defaultProps} isOpen={false} />)
      
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(screen.queryByText('Modal Content')).not.toBeInTheDocument()
    })

    it('should render with title and description', () => {
      render(
        <Modal 
          {...defaultProps} 
          title="Test Modal" 
          description="This is a test modal"
        />
      )
      
      expect(screen.getByText('Test Modal')).toBeInTheDocument()
      expect(screen.getByText('This is a test modal')).toBeInTheDocument()
    })

    it('should render close button by default', () => {
      render(<Modal {...defaultProps} title="Test Modal" />)
      
      const closeButton = screen.getByRole('button', { name: 'Close modal' })
      expect(closeButton).toBeInTheDocument()
    })

    it('should not render close button when showCloseButton is false', () => {
      render(<Modal {...defaultProps} title="Test Modal" showCloseButton={false} />)
      
      expect(screen.queryByRole('button', { name: 'Close modal' })).not.toBeInTheDocument()
    })

    it('should forward ref correctly', () => {
      const ref = React.createRef<HTMLDivElement>()
      render(<Modal {...defaultProps} ref={ref} />)
      
      expect(ref.current).toBeInstanceOf(HTMLDivElement)
      expect(ref.current).toHaveAttribute('data-modal-id')
    })
  })

  describe('Overlay Variants', () => {
    it('should apply default overlay styles', () => {
      render(<Modal {...defaultProps} overlay="default" />)
      
      const dialog = screen.getByRole('dialog')
      expect(dialog).toHaveClass('bg-black/50', 'backdrop-blur-sm')
    })

    it('should apply dark overlay styles', () => {
      render(<Modal {...defaultProps} overlay="dark" />)
      
      const dialog = screen.getByRole('dialog')
      expect(dialog).toHaveClass('bg-black/70')
    })

    it('should apply light overlay styles', () => {
      render(<Modal {...defaultProps} overlay="light" />)
      
      const dialog = screen.getByRole('dialog')
      expect(dialog).toHaveClass('bg-white/80')
    })
  })

  describe('Size Variants', () => {
    it('should apply default size styles', () => {
      render(<Modal {...defaultProps} size="default" />)
      
      const modalContent = screen.getByRole('dialog').firstChild as HTMLElement
      expect(modalContent).toHaveClass('max-w-md')
    })

    it('should apply small size styles', () => {
      render(<Modal {...defaultProps} size="sm" />)
      
      const modalContent = screen.getByRole('dialog').firstChild as HTMLElement
      expect(modalContent).toHaveClass('max-w-sm')
    })

    it('should apply large size styles', () => {
      render(<Modal {...defaultProps} size="lg" />)
      
      const modalContent = screen.getByRole('dialog').firstChild as HTMLElement
      expect(modalContent).toHaveClass('max-w-lg')
    })

    it('should apply extra large size styles', () => {
      render(<Modal {...defaultProps} size="xl" />)
      
      const modalContent = screen.getByRole('dialog').firstChild as HTMLElement
      expect(modalContent).toHaveClass('max-w-xl')
    })

    it('should apply 2xl size styles', () => {
      render(<Modal {...defaultProps} size="2xl" />)
      
      const modalContent = screen.getByRole('dialog').firstChild as HTMLElement
      expect(modalContent).toHaveClass('max-w-2xl')
    })

    it('should apply full size styles', () => {
      render(<Modal {...defaultProps} size="full" />)
      
      const modalContent = screen.getByRole('dialog').firstChild as HTMLElement
      expect(modalContent).toHaveClass('max-w-full')
    })
  })

  describe('Close Interactions', () => {
    it('should call onClose when close button is clicked', async () => {
      const onClose = jest.fn()
      const user = userEvent.setup()
      
      render(<Modal {...defaultProps} onClose={onClose} title="Test Modal" />)
      
      const closeButton = screen.getByRole('button', { name: 'Close modal' })
      await user.click(closeButton)
      
      expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('should call onClose when overlay is clicked', async () => {
      const onClose = jest.fn()
      const user = userEvent.setup()
      
      render(<Modal {...defaultProps} onClose={onClose} />)
      
      const dialog = screen.getByRole('dialog')
      await user.click(dialog)
      
      expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('should not call onClose when modal content is clicked', async () => {
      const onClose = jest.fn()
      const user = userEvent.setup()
      
      render(<Modal {...defaultProps} onClose={onClose} />)
      
      const content = screen.getByText('Modal Content')
      await user.click(content)
      
      expect(onClose).not.toHaveBeenCalled()
    })

    it('should not call onClose when overlay is clicked and closeOnOverlayClick is false', async () => {
      const onClose = jest.fn()
      const user = userEvent.setup()
      
      render(<Modal {...defaultProps} onClose={onClose} closeOnOverlayClick={false} />)
      
      const dialog = screen.getByRole('dialog')
      await user.click(dialog)
      
      expect(onClose).not.toHaveBeenCalled()
    })

    it('should call onClose when Escape key is pressed', async () => {
      const onClose = jest.fn()
      const user = userEvent.setup()
      
      render(<Modal {...defaultProps} onClose={onClose} />)
      
      await user.keyboard('{Escape}')
      
      expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('should not call onClose when Escape key is pressed and closeOnEscape is false', async () => {
      const onClose = jest.fn()
      const user = userEvent.setup()
      
      render(<Modal {...defaultProps} onClose={onClose} closeOnEscape={false} />)
      
      await user.keyboard('{Escape}')
      
      expect(onClose).not.toHaveBeenCalled()
    })

    it('should not call onClose when other keys are pressed', async () => {
      const onClose = jest.fn()
      const user = userEvent.setup()
      
      render(<Modal {...defaultProps} onClose={onClose} />)
      
      await user.keyboard('{Enter}')
      await user.keyboard('{Space}')
      await user.keyboard('a')
      
      expect(onClose).not.toHaveBeenCalled()
    })
  })

  describe('Focus Management', () => {
    it('should focus modal content when opened', async () => {
      render(<Modal {...defaultProps} />)
      
      await waitFor(() => {
        const modalContent = screen.getByRole('dialog').firstChild as HTMLElement
        expect(modalContent).toHaveFocus()
      })
    })

    it('should trap focus within modal', async () => {
      const user = userEvent.setup()
      
      render(
        <Modal {...defaultProps} title="Test Modal">
          <button>First Button</button>
          <button>Second Button</button>
        </Modal>
      )
      
      const closeButton = screen.getByRole('button', { name: 'Close modal' })
      const firstButton = screen.getByText('First Button')
      const secondButton = screen.getByText('Second Button')
      
      // Focus should start on modal content
      await waitFor(() => {
        const modalContent = screen.getByRole('dialog').firstChild as HTMLElement
        expect(modalContent).toHaveFocus()
      })
      
      // Tab to first focusable element
      await user.tab()
      expect(closeButton).toHaveFocus()
      
      // Tab to next elements
      await user.tab()
      expect(firstButton).toHaveFocus()
      
      await user.tab()
      expect(secondButton).toHaveFocus()
    })
  })

  describe('Body Scroll Management', () => {
    it('should set body overflow to hidden when modal is open', () => {
      render(<Modal {...defaultProps} />)
      
      expect(document.body.style.overflow).toBe('hidden')
    })

    it('should restore body overflow when modal is closed', () => {
      const { rerender } = render(<Modal {...defaultProps} />)
      expect(document.body.style.overflow).toBe('hidden')
      
      rerender(<Modal {...defaultProps} isOpen={false} />)
      expect(document.body.style.overflow).toBe('unset')
    })

    it('should restore body overflow on unmount', () => {
      const { unmount } = render(<Modal {...defaultProps} />)
      expect(document.body.style.overflow).toBe('hidden')
      
      unmount()
      expect(document.body.style.overflow).toBe('unset')
    })
  })

  describe('Accessibility', () => {
    it('should have proper ARIA attributes', () => {
      render(
        <Modal 
          {...defaultProps} 
          title="Test Modal" 
          description="Test description"
        />
      )
      
      const dialog = screen.getByRole('dialog')
      expect(dialog).toHaveAttribute('aria-modal', 'true')
      expect(dialog).toHaveAttribute('aria-labelledby')
      expect(dialog).toHaveAttribute('aria-describedby')
    })

    it('should not have aria-labelledby when no title', () => {
      render(<Modal {...defaultProps} />)
      
      const dialog = screen.getByRole('dialog')
      expect(dialog).not.toHaveAttribute('aria-labelledby')
    })

    it('should not have aria-describedby when no description', () => {
      render(<Modal {...defaultProps} title="Test Modal" />)
      
      const dialog = screen.getByRole('dialog')
      expect(dialog).not.toHaveAttribute('aria-describedby')
    })

    it('should have proper heading structure', () => {
      render(<Modal {...defaultProps} title="Test Modal" />)
      
      const heading = screen.getByRole('heading', { level: 2 })
      expect(heading).toHaveTextContent('Test Modal')
    })

    it('should have screen reader text for close button', () => {
      render(<Modal {...defaultProps} title="Test Modal" />)
      
      const closeButton = screen.getByRole('button', { name: 'Close modal' })
      expect(closeButton.querySelector('.sr-only')).toHaveTextContent('Close modal')
    })

    it('should have aria-hidden on close icon', () => {
      render(<Modal {...defaultProps} title="Test Modal" />)
      
      const closeIcon = screen.getByRole('button', { name: 'Close modal' }).querySelector('svg')
      expect(closeIcon).toHaveAttribute('aria-hidden', 'true')
    })
  })

  describe('Portal Rendering', () => {
    it('should render modal content in document.body', () => {
      render(<Modal {...defaultProps} />)
      
      // Since we mocked createPortal, we can still test the component renders
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })

    it('should handle multiple modals', () => {
      render(
        <>
          <Modal {...defaultProps} title="First Modal">
            <div>First Content</div>
          </Modal>
          <Modal {...defaultProps} title="Second Modal">
            <div>Second Content</div>
          </Modal>
        </>
      )
      
      expect(screen.getByText('First Modal')).toBeInTheDocument()
      expect(screen.getByText('Second Modal')).toBeInTheDocument()
      expect(screen.getByText('First Content')).toBeInTheDocument()
      expect(screen.getByText('Second Content')).toBeInTheDocument()
    })
  })

  describe('Custom Content', () => {
    it('should render custom children', () => {
      render(
        <Modal {...defaultProps}>
          <div data-testid="custom-content">
            <h3>Custom Title</h3>
            <p>Custom paragraph</p>
            <button>Custom Button</button>
          </div>
        </Modal>
      )
      
      expect(screen.getByTestId('custom-content')).toBeInTheDocument()
      expect(screen.getByText('Custom Title')).toBeInTheDocument()
      expect(screen.getByText('Custom paragraph')).toBeInTheDocument()
      expect(screen.getByText('Custom Button')).toBeInTheDocument()
    })

    it('should handle empty children', () => {
      render(<Modal {...defaultProps}>{null}</Modal>)
      
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })

    it('should handle complex JSX children', () => {
      render(
        <Modal {...defaultProps}>
          <form>
            <input type="text" placeholder="Name" />
            <textarea placeholder="Message" />
            <button type="submit">Submit</button>
          </form>
        </Modal>
      )
      
      expect(screen.getByPlaceholderText('Name')).toBeInTheDocument()
      expect(screen.getByPlaceholderText('Message')).toBeInTheDocument()
      expect(screen.getByText('Submit')).toBeInTheDocument()
    })
  })

  describe('Event Handling', () => {
    it('should handle rapid open/close cycles', async () => {
      const onClose = jest.fn()
      const { rerender } = render(<Modal {...defaultProps} onClose={onClose} />)
      
      // Rapidly toggle modal
      rerender(<Modal {...defaultProps} onClose={onClose} isOpen={false} />)
      rerender(<Modal {...defaultProps} onClose={onClose} isOpen={true} />)
      rerender(<Modal {...defaultProps} onClose={onClose} isOpen={false} />)
      
      expect(document.body.style.overflow).toBe('unset')
    })

    it('should handle keyboard events correctly', async () => {
      const onClose = jest.fn()
      const user = userEvent.setup()
      
      render(<Modal {...defaultProps} onClose={onClose} />)
      
      // Test various keyboard interactions
      await user.keyboard('{Tab}')
      await user.keyboard('{Shift>}{Tab}{/Shift}')
      await user.keyboard('{Enter}')
      
      // Only Escape should close the modal
      expect(onClose).not.toHaveBeenCalled()
      
      await user.keyboard('{Escape}')
      expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('should handle mouse events on different areas', async () => {
      const onClose = jest.fn()
      const user = userEvent.setup()
      
      render(
        <Modal {...defaultProps} onClose={onClose}>
          <div data-testid="inner-content">Inner content</div>
        </Modal>
      )
      
      // Click on inner content should not close
      await user.click(screen.getByTestId('inner-content'))
      expect(onClose).not.toHaveBeenCalled()
      
      // Click on overlay should close
      await user.click(screen.getByRole('dialog'))
      expect(onClose).toHaveBeenCalledTimes(1)
    })
  })

  describe('Edge Cases', () => {
    it('should handle missing onClose gracefully', () => {
      // @ts-expect-error Testing edge case
      expect(() => render(<Modal isOpen={true} />)).not.toThrow()
    })

    it('should handle very long content with scrolling', () => {
      const longContent = Array.from({ length: 100 }, (_, i) => (
        <p key={i}>This is paragraph {i + 1} with some content.</p>
      ))
      
      render(
        <Modal {...defaultProps}>
          <div>{longContent}</div>
        </Modal>
      )
      
      const modalContent = screen.getByRole('dialog').firstChild as HTMLElement
      expect(modalContent).toHaveClass('max-h-[90vh]', 'overflow-y-auto')
    })

    it('should handle rapid state changes', () => {
      const { rerender } = render(<Modal {...defaultProps} />)
      
      // Rapid prop changes
      rerender(<Modal {...defaultProps} title="New Title" />)
      rerender(<Modal {...defaultProps} size="lg" />)
      rerender(<Modal {...defaultProps} overlay="dark" />)
      rerender(<Modal {...defaultProps} showCloseButton={false} />)
      
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })
  })

  describe('Theme Integration', () => {
    it('should apply dark mode classes correctly', () => {
      document.documentElement.classList.add('dark')
      
      render(<Modal {...defaultProps} title="Test Modal" />)
      
      const modalContent = screen.getByRole('dialog').firstChild as HTMLElement
      expect(modalContent).toHaveClass(
        'dark:bg-dark-bg-primary',
        'dark:border-dark-border'
      )
      
      const title = screen.getByText('Test Modal')
      expect(title).toHaveClass('dark:text-dark-text-primary')
      
      document.documentElement.classList.remove('dark')
    })
  })
})

describe('ModalHeader Component', () => {
  it('should render with default styles', () => {
    render(
      <ModalHeader>
        <h2>Header Title</h2>
        <p>Header description</p>
      </ModalHeader>
    )
    
    const header = screen.getByText('Header Title').parentElement
    expect(header).toHaveClass('flex', 'flex-col', 'space-y-1.5')
  })

  it('should apply custom className', () => {
    render(
      <ModalHeader className="custom-header">
        <h2>Header Title</h2>
      </ModalHeader>
    )
    
    const header = screen.getByText('Header Title').parentElement
    expect(header).toHaveClass('custom-header')
  })

  it('should forward ref correctly', () => {
    const ref = React.createRef<HTMLDivElement>()
    render(
      <ModalHeader ref={ref}>
        <h2>Header Title</h2>
      </ModalHeader>
    )
    
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })
})

describe('ModalFooter Component', () => {
  it('should render with default styles', () => {
    render(
      <ModalFooter>
        <button>Cancel</button>
        <button>Confirm</button>
      </ModalFooter>
    )
    
    const footer = screen.getByText('Cancel').parentElement
    expect(footer).toHaveClass(
      'flex',
      'flex-col-reverse',
      'sm:flex-row',
      'sm:justify-end',
      'pt-4',
      'border-t'
    )
  })

  it('should apply custom className', () => {
    render(
      <ModalFooter className="custom-footer">
        <button>Action</button>
      </ModalFooter>
    )
    
    const footer = screen.getByText('Action').parentElement
    expect(footer).toHaveClass('custom-footer')
  })

  it('should forward ref correctly', () => {
    const ref = React.createRef<HTMLDivElement>()
    render(
      <ModalFooter ref={ref}>
        <button>Action</button>
      </ModalFooter>
    )
    
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })
})