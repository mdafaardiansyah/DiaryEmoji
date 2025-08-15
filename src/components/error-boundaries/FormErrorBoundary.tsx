import React, { Component, ErrorInfo, ReactNode } from 'react'
import { AlertTriangle, RefreshCw, Save, X } from 'lucide-react'
import { Button } from '../ui'
import { handleBoundaryError, ErrorType, AppError } from '../../utils/errorHandling'

interface Props {
  children: ReactNode
  fallback?: ReactNode
  onError?: (error: Error, errorInfo: ErrorInfo) => void
  onRetry?: () => void
  onReset?: () => void
  formName?: string
  showResetOption?: boolean
}

interface State {
  hasError: boolean
  error: Error | null
  errorInfo: ErrorInfo | null
  isRetrying: boolean
}

/**
 * Specialized error boundary for form operations, handling validation errors,
 * submission failures, and providing appropriate recovery options.
 */
export class FormErrorBoundary extends Component<Props, State> {
  private retryTimeoutId: NodeJS.Timeout | null = null

  constructor(props: Props) {
    super(props)
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      isRetrying: false
    }
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return {
      hasError: true,
      error,
      isRetrying: false
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const formContext = this.props.formName || 'Form'
    console.error(`FormErrorBoundary (${formContext}) caught an error:`, error, errorInfo)
    
    this.setState({
      error,
      errorInfo
    })

    // Use the centralized error handler
    handleBoundaryError(error, errorInfo)

    // Call optional error handler
    if (this.props.onError) {
      this.props.onError(error, errorInfo)
    }
  }

  componentWillUnmount() {
    if (this.retryTimeoutId) {
      clearTimeout(this.retryTimeoutId)
    }
  }

  handleRetry = async () => {
    this.setState({ isRetrying: true })

    try {
      // Call custom retry handler if provided
      if (this.props.onRetry) {
        await this.props.onRetry()
      }

      // Add a small delay to show loading state
      this.retryTimeoutId = setTimeout(() => {
        this.setState({
          hasError: false,
          error: null,
          errorInfo: null,
          isRetrying: false
        })
      }, 500)
    } catch (retryError) {
      console.error('Form retry failed:', retryError)
      this.setState({ isRetrying: false })
    }
  }

  handleReset = () => {
    if (this.props.onReset) {
      this.props.onReset()
    }
    
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      isRetrying: false
    })
  }

  private isValidationError(): boolean {
    if (!this.state.error) return false
    
    const error = this.state.error
    return (
      error instanceof AppError && error.type === ErrorType.VALIDATION
    ) || (
      error.message.toLowerCase().includes('validation') ||
      error.message.toLowerCase().includes('required') ||
      error.message.toLowerCase().includes('invalid')
    )
  }

  private isSubmissionError(): boolean {
    if (!this.state.error) return false
    
    const error = this.state.error
    return (
      error instanceof AppError && error.type === ErrorType.SERVER
    ) || (
      error.message.toLowerCase().includes('submit') ||
      error.message.toLowerCase().includes('save') ||
      error.message.toLowerCase().includes('update')
    )
  }

  private getErrorTitle(): string {
    if (this.isValidationError()) {
      return 'Form Validation Error'
    }
    if (this.isSubmissionError()) {
      return 'Submission Failed'
    }
    return `${this.props.formName || 'Form'} Error`
  }

  private getErrorMessage(): string {
    if (this.isValidationError()) {
      return 'Please check your input and try again. Some fields may contain invalid data.'
    }
    if (this.isSubmissionError()) {
      return 'We couldn\'t save your changes. Please try submitting again.'
    }
    return 'An error occurred while processing the form. Your data may not have been saved.'
  }

  private getActionText(): string {
    if (this.isSubmissionError()) {
      return 'Try Again'
    }
    return 'Retry'
  }

  render() {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback
      }

      const formName = this.props.formName || 'form'

      return (
        <div className="flex flex-col items-center justify-center p-6 text-center bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
          <div className="mb-4">
            <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-red-900 dark:text-red-100 mb-2">
              {this.getErrorTitle()}
            </h3>
            <p className="text-red-700 dark:text-red-200 mb-4 max-w-md text-sm">
              {this.getErrorMessage()}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm">
            <Button 
              onClick={this.handleRetry}
              disabled={this.state.isRetrying}
              className="flex-1"
              variant="default"
            >
              {this.state.isRetrying ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  Retrying...
                </>
              ) : (
                <>
                  {this.isSubmissionError() ? (
                    <Save className="w-4 h-4 mr-2" />
                  ) : (
                    <RefreshCw className="w-4 h-4 mr-2" />
                  )}
                  {this.getActionText()}
                </>
              )}
            </Button>

            {this.props.showResetOption && (
              <Button 
                onClick={this.handleReset}
                variant="outline"
                className="flex-1"
              >
                <X className="w-4 h-4 mr-2" />
                Reset {formName}
              </Button>
            )}
          </div>

          {this.isValidationError() && (
            <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded border border-yellow-200 dark:border-yellow-800 w-full max-w-md">
              <p className="text-sm text-yellow-800 dark:text-yellow-200">
                <strong>Tip:</strong> Check required fields and data formats before retrying.
              </p>
            </div>
          )}

          {process.env.NODE_ENV === 'development' && this.state.error && (
            <details className="mt-4 text-left w-full max-w-md">
              <summary className="cursor-pointer text-sm text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200">
                Error Details (Development)
              </summary>
              <div className="mt-2 p-3 bg-red-100 dark:bg-red-900/30 rounded text-xs font-mono text-red-800 dark:text-red-200 overflow-auto max-h-32">
                <div className="mb-2">
                  <strong>Form:</strong> {this.props.formName || 'Unknown'}
                </div>
                <div className="mb-2">
                  <strong>Error:</strong> {this.state.error.message}
                </div>
                {this.state.error instanceof AppError && (
                  <div className="mb-2">
                    <strong>Type:</strong> {this.state.error.type}
                  </div>
                )}
                {this.state.errorInfo && (
                  <div>
                    <strong>Component Stack:</strong>
                    <pre className="whitespace-pre-wrap text-xs">
                      {this.state.errorInfo.componentStack}
                    </pre>
                  </div>
                )}
              </div>
            </details>
          )}
        </div>
      )
    }

    return this.props.children
  }
}

/**
 * Higher-order component for wrapping forms with error boundaries
 */
export function withFormErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  formName: string,
  options?: {
    onRetry?: () => void
    onReset?: () => void
    showResetOption?: boolean
  }
) {
  const WrappedComponent = (props: P) => (
    <FormErrorBoundary 
      formName={formName}
      onRetry={options?.onRetry}
      onReset={options?.onReset}
      showResetOption={options?.showResetOption}
    >
      <Component {...props} />
    </FormErrorBoundary>
  )

  WrappedComponent.displayName = `withFormErrorBoundary(${Component.displayName || Component.name})`
  
  return WrappedComponent
}

/**
 * Hook for handling form errors in functional components
 */
export function useFormErrorHandler(formName?: string) {
  return React.useCallback((error: Error, context?: string) => {
    // Create a more descriptive error for form operations
    const formError = new AppError(
      error.message,
      ErrorType.VALIDATION,
      'FORM_ERROR',
      undefined,
      { formName, context, originalError: error }
    )
    
    // Throw the error to be caught by the nearest error boundary
    throw formError
  }, [formName])
}