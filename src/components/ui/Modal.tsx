import React, { forwardRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../utils'
import { Button } from './Button'

const modalVariants = cva(
  'fixed inset-0 z-50 flex items-center justify-center p-4',
  {
    variants: {
      overlay: {
        default: 'bg-black/50 backdrop-blur-sm',
        dark: 'bg-black/70',
        light: 'bg-white/80',
      },
    },
    defaultVariants: {
      overlay: 'default',
    },
  }
)

const modalContentVariants = cva(
  'relative w-full max-h-[90vh] overflow-y-auto rounded-lg bg-white dark:bg-dark-bg-primary border border-gray-200 dark:border-dark-border shadow-lg',
  {
    variants: {
      size: {
        sm: 'max-w-sm',
        default: 'max-w-md',
        lg: 'max-w-lg',
        xl: 'max-w-xl',
        '2xl': 'max-w-2xl',
        '3xl': 'max-w-3xl',
        '4xl': 'max-w-4xl',
        full: 'max-w-full',
      },
    },
    defaultVariants: {
      size: 'default',
    },
  }
)

export interface ModalProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof modalVariants>,
    VariantProps<typeof modalContentVariants> {
  isOpen: boolean
  onClose: () => void
  title?: string
  description?: string
  showCloseButton?: boolean
  closeOnOverlayClick?: boolean
  closeOnEscape?: boolean
}

const Modal = forwardRef<HTMLDivElement, ModalProps>(
  ({
    className,
    overlay,
    size,
    isOpen,
    onClose,
    title,
    description,
    showCloseButton = true,
    closeOnOverlayClick = true,
    closeOnEscape = true,
    children,
    ...props
  }, ref) => {
    const modalId = React.useId()
    const titleId = `${modalId}-title`
    const descriptionId = `${modalId}-description`
    // Handle escape key
    useEffect(() => {
      if (!isOpen || !closeOnEscape) return

      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          onClose()
        }
      }

      document.addEventListener('keydown', handleEscape)
      return () => document.removeEventListener('keydown', handleEscape)
    }, [isOpen, closeOnEscape, onClose])

    // Focus management and body scroll
    useEffect(() => {
      if (isOpen) {
        document.body.style.overflow = 'hidden'
        // Focus the modal content when opened
        const modalElement = document.querySelector(`[data-modal-id="${modalId}"]`) as HTMLElement
        if (modalElement) {
          modalElement.focus()
        }
      } else {
        document.body.style.overflow = 'unset'
      }

      return () => {
        document.body.style.overflow = 'unset'
      }
    }, [isOpen, modalId])

    if (!isOpen) return null

    const handleOverlayClick = (e: React.MouseEvent) => {
      if (closeOnOverlayClick && e.target === e.currentTarget) {
        onClose()
      }
    }

    const modalContent = (
      <div
        className={cn(modalVariants({ overlay }))}
        onClick={handleOverlayClick}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descriptionId : undefined}
      >
        <div
          ref={ref}
          className={cn(modalContentVariants({ size, className }))}
          data-modal-id={modalId}
          tabIndex={-1}
          {...props}
        >
          {/* Header */}
          {(title || showCloseButton) && (
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-dark-border">
              <div>
                {title && (
                  <h2 id={titleId} className="text-lg font-semibold text-gray-900 dark:text-dark-text-primary">
                    {title}
                  </h2>
                )}
                {description && (
                  <p id={descriptionId} className="text-sm text-gray-500 dark:text-dark-text-secondary mt-1">
                    {description}
                  </p>
                )}
              </div>
              {showCloseButton && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onClose}
                  className="h-8 w-8"
                  aria-label="Close modal"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  <span className="sr-only">Close modal</span>
                </Button>
              )}
            </div>
          )}

          {/* Content */}
          <div className="p-6">
            {children}
          </div>
        </div>
      </div>
    )

    return createPortal(modalContent, document.body)
  }
)
Modal.displayName = 'Modal'

const ModalHeader = forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'flex flex-col space-y-1.5 text-center sm:text-left',
      className
    )}
    {...props}
  />
))
ModalHeader.displayName = 'ModalHeader'

const ModalFooter = forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 pt-4 border-t border-gray-200 dark:border-dark-border mt-6',
      className
    )}
    {...props}
  />
))
ModalFooter.displayName = 'ModalFooter'

export {
  Modal,
  ModalHeader,
  ModalFooter,
  modalVariants,
  modalContentVariants,
}