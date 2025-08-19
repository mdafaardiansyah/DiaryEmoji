export interface ErrorInfo {
  message: string;
  code?: string;
  details?: any;
}

export const handleError = (error: any): ErrorInfo => {
  // Handle Supabase errors
  if (error?.message) {
    return {
      message: error.message,
      code: error.code,
      details: error.details
    };
  }

  // Handle network errors
  if (error instanceof TypeError && error.message.includes('fetch')) {
    return {
      message: 'Network error. Please check your connection.',
      code: 'NETWORK_ERROR'
    };
  }

  // Handle generic errors
  if (error instanceof Error) {
    return {
      message: error.message,
      code: 'GENERIC_ERROR'
    };
  }

  // Handle unknown errors
  return {
    message: 'An unexpected error occurred',
    code: 'UNKNOWN_ERROR',
    details: error
  };
};

export const logError = (error: any, context?: string) => {
  const errorInfo = handleError(error);
  console.error(`Error${context ? ` in ${context}` : ''}:`, errorInfo);
};