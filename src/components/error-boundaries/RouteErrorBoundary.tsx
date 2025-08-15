import React, { Component, ErrorInfo, ReactNode } from 'react'
import { AlertTriangle, RefreshCw, ArrowLeft } from 'lucide-react'
import { Button } from '../ui'
import { handleBoundaryError } from '../../utils/errorHandling'

interface Props {
  children: ReactNode
  routeName?: string
  fallbackRoute?: string
  onError?: (error: Error, errorInfo: ErrorInfo) => void
}

interface State {
  hasError: boolean
  error: Error | null
  errorInfo: ErrorInfo | null
}

/**
 * Route-specific error boundary that provides contextual error handling
 * for different pages/routes in the application.
 */
export class RouteErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null
    }
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
      errorInfo: null
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error(`RouteErrorBoundary (${this.props.routeName || 'Unknown Route'}) caught an error:`, error, errorInfo)
    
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

  handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null
    })
  }

  handleGoBack = () => {
    const fallbackRoute = this.props.fallbackRoute || '/'
    window.location.href = fallbackRoute
  }

  render() {
    if (this.state.hasError) {
      const routeName = this.props.routeName || 'page'
      
      return (
        <div className="min-h-screen bg-gradient-to-br from-orange-50 to-yellow-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 text-center">
            <div className="mb-4">
              <AlertTriangle className="w-12 h-12 text-orange-500 mx-auto mb-4" />
              <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                {routeName} Error
              </h1>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                Something went wrong while loading this {routeName.toLowerCase()}. 
                Please try again or go back to continue using the app.
              </p>
            </div>

            <div className="space-y-3 mb-4">
              <Button 
                onClick={this.handleRetry}
                className="w-full"
                variant="default"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Retry {routeName}
              </Button>
              
              <Button 
                onClick={this.handleGoBack}
                className="w-full"
                variant="outline"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Go Back
              </Button>
            </div>

            {process.env.NODE_ENV === 'development' && this.state.error && (
              <details className="text-left">
                <summary className="cursor-pointer text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200">
                  Error Details (Development)
                </summary>
                <div className="mt-2 p-3 bg-gray-50 dark:bg-gray-700 rounded text-xs font-mono text-gray-700 dark:text-gray-300 overflow-auto max-h-32">
                  <div className="mb-2">
                    <strong>Route:</strong> {this.props.routeName || 'Unknown'}
                  </div>
                  <div className="mb-2">
                    <strong>Error:</strong> {this.state.error.message}
                  </div>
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
        </div>
      )
    }

    return this.props.children
  }
}

/**
 * Higher-order component for wrapping routes with error boundaries
 */
export function withRouteErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  routeName: string,
  fallbackRoute?: string
) {
  const WrappedComponent = (props: P) => (
    <RouteErrorBoundary routeName={routeName} fallbackRoute={fallbackRoute}>
      <Component {...props} />
    </RouteErrorBoundary>
  )

  WrappedComponent.displayName = `withRouteErrorBoundary(${Component.displayName || Component.name})`
  
  return WrappedComponent
}