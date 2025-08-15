/**
 * Custom hook for managing modal states and interactions
 */

import { useState, useCallback, useEffect } from 'react'

interface UseModalOptions {
  onOpen?: () => void
  onClose?: () => void
  closeOnEscape?: boolean
  closeOnOutsideClick?: boolean
}

interface UseModalReturn {
  isOpen: boolean
  open: () => void
  close: () => void
  toggle: () => void
}

/**
 * Hook for managing a single modal state
 */
export const useModal = (options: UseModalOptions = {}): UseModalReturn => {
  const {
    onOpen,
    onClose,
    closeOnEscape = true,
    closeOnOutsideClick = true
  } = options

  const [isOpen, setIsOpen] = useState(false)

  const open = useCallback(() => {
    setIsOpen(true)
    onOpen?.()
  }, [onOpen])

  const close = useCallback(() => {
    setIsOpen(false)
    onClose?.()
  }, [onClose])

  const toggle = useCallback(() => {
    if (isOpen) {
      close()
    } else {
      open()
    }
  }, [isOpen, open, close])

  // Handle escape key
  useEffect(() => {
    if (!closeOnEscape || !isOpen) return

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close()
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [isOpen, close, closeOnEscape])

  return {
    isOpen,
    open,
    close,
    toggle
  }
}

/**
 * Hook for managing multiple modal states
 */
export const useMultipleModals = <T extends string>(
  modalKeys: readonly T[]
): Record<T, UseModalReturn> => {
  const modals = {} as Record<T, UseModalReturn>

  modalKeys.forEach(key => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    modals[key] = useModal()
  })

  return modals
}

/**
 * Hook for managing modal stack (only one modal open at a time)
 */
export const useModalStack = <T extends string>(
  modalKeys: readonly T[]
) => {
  const [activeModal, setActiveModal] = useState<T | null>(null)

  const openModal = useCallback((modalKey: T) => {
    setActiveModal(modalKey)
  }, [])

  const closeModal = useCallback(() => {
    setActiveModal(null)
  }, [])

  const isModalOpen = useCallback((modalKey: T) => {
    return activeModal === modalKey
  }, [activeModal])

  const toggleModal = useCallback((modalKey: T) => {
    if (activeModal === modalKey) {
      closeModal()
    } else {
      openModal(modalKey)
    }
  }, [activeModal, openModal, closeModal])

  // Handle escape key for modal stack
  useEffect(() => {
    if (!activeModal) return

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeModal()
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [activeModal, closeModal])

  const modalStates = modalKeys.reduce((acc, key) => {
    acc[key] = {
      isOpen: isModalOpen(key),
      open: () => openModal(key),
      close: closeModal,
      toggle: () => toggleModal(key)
    }
    return acc
  }, {} as Record<T, UseModalReturn>)

  return {
    activeModal,
    modalStates,
    openModal,
    closeModal,
    isModalOpen,
    toggleModal
  }
}

/**
 * Hook for managing confirmation dialogs
 */
interface UseConfirmationOptions {
  title?: string
  message?: string
  confirmText?: string
  cancelText?: string
  onConfirm?: () => void | Promise<void>
  onCancel?: () => void
}

export const useConfirmation = () => {
  const [isOpen, setIsOpen] = useState(false)
  const [options, setOptions] = useState<UseConfirmationOptions>({})
  const [isLoading, setIsLoading] = useState(false)

  const showConfirmation = useCallback((confirmOptions: UseConfirmationOptions) => {
    setOptions(confirmOptions)
    setIsOpen(true)
  }, [])

  const handleConfirm = useCallback(async () => {
    if (options.onConfirm) {
      try {
        setIsLoading(true)
        await options.onConfirm()
      } catch (error) {
        console.error('Confirmation action failed:', error)
      } finally {
        setIsLoading(false)
      }
    }
    setIsOpen(false)
  }, [options])

  const handleCancel = useCallback(() => {
    options.onCancel?.()
    setIsOpen(false)
  }, [options])

  const close = useCallback(() => {
    setIsOpen(false)
  }, [])

  return {
    isOpen,
    options,
    isLoading,
    showConfirmation,
    handleConfirm,
    handleCancel,
    close
  }
}

/**
 * Hook for managing form modals with validation
 */
interface UseFormModalOptions<T> {
  initialValues: T
  onSubmit: (values: T) => Promise<void> | void
  onClose?: () => void
  validate?: (values: T) => Record<string, string> | null
}

export const useFormModal = <T extends Record<string, any>>(
  options: UseFormModalOptions<T>
) => {
  const { initialValues, onSubmit, onClose, validate } = options
  const [isOpen, setIsOpen] = useState(false)
  const [values, setValues] = useState<T>(initialValues)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const open = useCallback(() => {
    setIsOpen(true)
    setValues(initialValues)
    setErrors({})
  }, [initialValues])

  const close = useCallback(() => {
    setIsOpen(false)
    setValues(initialValues)
    setErrors({})
    onClose?.()
  }, [initialValues, onClose])

  const updateValue = useCallback(<K extends keyof T>(key: K, value: T[K]) => {
    setValues(prev => ({ ...prev, [key]: value }))
    // Clear error for this field when user starts typing
    if (errors[key as string]) {
      setErrors(prev => ({ ...prev, [key]: undefined }))
    }
  }, [errors])

  const handleSubmit = useCallback(async (e?: React.FormEvent) => {
    e?.preventDefault()
    
    // Validate if validator provided
    if (validate) {
      const validationErrors = validate(values)
      if (validationErrors) {
        setErrors(validationErrors)
        return
      }
    }

    try {
      setIsSubmitting(true)
      await onSubmit(values)
      close()
    } catch (error) {
      console.error('Form submission failed:', error)
      // You might want to set form-level errors here
    } finally {
      setIsSubmitting(false)
    }
  }, [values, validate, onSubmit, close])

  const reset = useCallback(() => {
    setValues(initialValues)
    setErrors({})
  }, [initialValues])

  return {
    isOpen,
    values,
    errors,
    isSubmitting,
    open,
    close,
    updateValue,
    handleSubmit,
    reset,
    setErrors
  }
}