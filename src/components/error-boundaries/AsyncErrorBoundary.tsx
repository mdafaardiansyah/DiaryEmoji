import React, { Component, ErrorInfo, ReactNode } from 'react'
import { Wifi, WifiOff, RefreshCw, AlertCircle } from 'lucide-react'
import { Button } from '../ui'
import { handleBoundaryError, ErrorType, AppError } from '../../utils/errorHandling'

interface Props {
  children: ReactNode
  fallback?: ReactNode
  onError?: (error: Error, errorInfo: ErrorInfo) => void
  onRetry?: () => void
  retryText?: string
  context?: string
}

interface State {
  hasError: boolean
  error: Error | null
  errorInfo: ErrorInfo | null
  isRetrying: boolean
}

/**
 * Specialized error boundary for handling async operations, network errors,
 * and API failures with appropriate retry mechanisms.
 */
export class AsyncErrorBoundary extends Component<Props, State> {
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
    console.error(`AsyncErrorBoundary (${this.props.context || 'Unknown Context'}) caught an error:`, error, errorInfo)
    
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
      console.error('Retry failed:', retryError)
      this.setState({ isRetrying: false })
    }
  }

  private isNetworkError(): boolean {
    if (!this.state.error) return false
    
    const error = this.state.error
    return (
      error instanceof AppError && error.type === ErrorType.NETWORK
    ) || (
      error.message.toLowerCase().includes('network') ||
      error.message.toLowerCase().includes('fetch') ||
      error.message.toLowerCase().includes('connection')
    )
  }

  private isServerError(): boolean {
    if (!this.state.error) return false
    
    const error = this.state.error
    return (
      error instanceof AppError && error.type === ErrorType.SERVER
    ) || (
      error.message.toLowerCase().includes('server') ||
      error.message.toLowerCase().includes('500') ||
      error.message.toLowerCase().includes('503')
    )
  }

  private getErrorIcon() {
    if (this.isNetworkError()) {
      return <WifiOff className="w-12 h-12 text-red-500 mx-auto mb-4" />
    }
    if (this.isServerError()) {
      return <AlertCircle className="w-12 h-12 text-orange-500 mx-auto mb-4" />
    }
    return <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
  }

  private getErrorTitle(): string {
    if (this.isNetworkError()) {
      return 'Connection Problem'
    }
    if (this.isServerError()) {
      return 'Server Error'
    }
    return 'Something Went Wrong'
  }

  private getErrorMessage(): string {
    if (this.isNetworkError()) {
      return 'Please check your internet connection and try again.'
    }
    if (this.isServerError()) {
      return 'Our servers are experiencing issues. Please try again in a moment.'
    }
    return 'An unexpected error occurred. Please try again.'
  }

  render() {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback
      }

      const context = this.props.context || 'operation'
      const retryText = this.props.retryText || `Retry ${context}`

      return (
        <div className="flex flex-col items-center justify-center p-8 text-center bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="mb-4">
            {this.getErrorIcon()}
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              {this.getErrorTitle()}
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-6 max-w-sm">
              {this.getErrorMessage()}
            </p>
          </div>

          <div className="space-y-3">
            <Button 
              onClick={this.handleRetry}
              disabled={this.state.isRetrying}
              className="min-w-[120px]"
              variant="default"
            >
              {this.state.isRetrying ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  Retrying...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  {retryText}
                </>
              )}
            </Button>

            {this.isNetworkError() && (
              <div className="flex items-center justify-center text-sm text-gray-500 dark:text-gray-400 mt-4">
                <Wifi className="w-4 h-4 mr-1" />
                <span>Check your connection</span>
              </div>
            )}
          </div>

          {process.env.NODE_ENV === 'development' && this.state.error && (
            <details className="mt-6 text-left w-full max-w-md">
              <summary className="cursor-pointer text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200">
                Error Details (Development)
              </summary>
              <div className="mt-2 p-3 bg-gray-50 dark:bg-gray-700 rounded text-xs font-mono text-gray-700 dark:text-gray-300 overflow-auto max-h-32">
                <div className="mb-2">
                  <strong>Context:</strong> {this.props.context || 'Unknown'}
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
 * Higher-order component for wrapping async operations with error boundaries
 */
export function withAsyncErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  context: string,
  onRetry?: () => void
) {
  const WrappedComponent = (props: P) => (
    <AsyncErrorBoundary context={context} onRetry={onRetry}>
      <Component {...props} />
    </AsyncErrorBoundary>
  )

  WrappedComponent.displayName = `withAsyncErrorBoundary(${Component.displayName || Component.name})`
  
  return WrappedComponent
}

/**
 * Hook for handling async errors in functional components
 */
export function useAsyncErrorHandler(context?: string) {
  return React.useCallback((error: Error) => {
    // Create a more descriptive error for async operations
    const asyncError = new AppError(
      error.message,
      ErrorType.CLIENT,
      'ASYNC_ERROR',
      undefined,
      { context, originalError: error }
    )
    
    // Throw the error to be caught by the nearest error boundary
    throw asyncError
  }, [context])
}