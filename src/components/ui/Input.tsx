import React, { forwardRef } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../utils'

const inputVariants = cva(
  'flex w-full rounded-md border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-bg-primary px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-gray-500 dark:placeholder:text-dark-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9C46A] dark:focus-visible:ring-dark-accent-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 text-gray-900 dark:text-dark-text-primary',
  {
    variants: {
      variant: {
        default: '',
        error: 'border-red-500 dark:border-red-400 focus-visible:ring-red-500 dark:focus-visible:ring-red-400',
        success: 'border-green-500 dark:border-green-400 focus-visible:ring-green-500 dark:focus-visible:ring-green-400',
      },
      size: {
        default: 'h-10',
        sm: 'h-9',
        lg: 'h-11',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>,
    VariantProps<typeof inputVariants> {
  label?: string
  error?: string
  helperText?: string
  hideLabel?: boolean
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ 
    className, 
    variant, 
    size, 
    label, 
    error, 
    helperText, 
    hideLabel = false,
    id,
    ...props 
  }, ref) => {
    const inputVariant = error ? 'error' : variant
    const inputId = id || React.useId()
    const errorId = error ? `${inputId}-error` : undefined
    const helperId = helperText && !error ? `${inputId}-helper` : undefined
    
    return (
      <div className="space-y-2">
        {label && (
          <label 
            htmlFor={inputId} 
            className={cn(
              "text-sm font-medium text-gray-700 dark:text-dark-text-primary",
              hideLabel && "sr-only"
            )}
          >
            {label}
          </label>
        )}
        <input
          id={inputId}
          className={cn(inputVariants({ variant: inputVariant, size, className }))}
          ref={ref}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={cn(
            errorId,
            helperId
          )}
          {...props}
        />
        {(error || helperText) && (
          <p 
            id={error ? errorId : helperId}
            className={cn(
              'text-sm',
              error 
                ? 'text-red-600 dark:text-red-400' 
                : 'text-gray-500 dark:text-dark-text-secondary'
            )}
            role={error ? "alert" : undefined}
          >
            {error || helperText}
          </p>
        )}
      </div>
    )
  }
)
Input.displayName = 'Input'

export { Input, inputVariants }