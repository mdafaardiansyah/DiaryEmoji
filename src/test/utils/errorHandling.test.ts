import {
  AppError,
  ErrorType,
  handleError,
  parseError,
  getErrorMessage,
  isNetworkError,
  isAuthError,
  ValidationError,
  createFieldError,
  retryWithBackoff,
} from '../../utils/errorHandling';
// Mock console methods
const mockConsoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
const mockConsoleWarn = jest.spyOn(console, 'warn').mockImplementation(() => {});

describe('errorHandling', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('AppError', () => {
    it('should create AppError with all properties', () => {
      const error = new AppError(
        'Test error',
        ErrorType.VALIDATION,
        'VALIDATION_FAILED',
        undefined,
        { field: 'email' }
      );

      expect(error.message).toBe('Test error');
      expect(error.type).toBe(ErrorType.VALIDATION);
      expect(error.code).toBe('VALIDATION_FAILED');
      expect(error.context).toEqual({ field: 'email' });
      expect(error.timestamp).toBeInstanceOf(Date);
      expect(error.name).toBe('AppError');
    });

    it('should create AppError with minimal properties', () => {
      const error = new AppError('Simple error');

      expect(error.message).toBe('Simple error');
      expect(error.type).toBe(ErrorType.UNKNOWN);
      expect(error.code).toBeUndefined();
      expect(error.context).toBeUndefined();
    });

    it('should be instanceof Error', () => {
      const error = new AppError('Test');
      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(AppError);
    });
  });

  describe('handleError', () => {
    it('should handle AppError correctly', () => {
      const appError = new AppError(
        'Validation failed',
        ErrorType.VALIDATION,
        'INVALID_EMAIL'
      );

      const result = handleError(appError);

      expect(result.message).toBe('Validation failed');
      expect(result.type).toBe(ErrorType.VALIDATION);
      expect(result.code).toBe('INVALID_EMAIL');
      expect(mockConsoleError).toHaveBeenCalledWith(
        '[ERROR]',
        'VALIDATION:INVALID_EMAIL',
        'Validation failed',
        appError
      );
    });

    it('should handle generic Error', () => {
      const genericError = new Error('Generic error message');

      const result = handleError(genericError);

      expect(result.message).toBe('Generic error message');
      expect(result.type).toBe(ErrorType.UNKNOWN);
      expect(result.code).toBeUndefined();
    });

    it('should handle string errors', () => {
      const result = handleError('String error message');

      expect(result.message).toBe('String error message');
      expect(result.type).toBe(ErrorType.UNKNOWN);
    });

    it('should handle null/undefined errors', () => {
      const nullResult = handleError(null);
      const undefinedResult = handleError(undefined);

      expect(nullResult.message).toBe('An unknown error occurred');
      expect(undefinedResult.message).toBe('An unknown error occurred');
    });

    it('should handle object errors', () => {
      const objectError = { message: 'Object error', status: 500 };

      const result = handleError(objectError);

      expect(result.message).toBe('Object error');
      expect(result.context).toEqual(objectError);
    });

    it('should not log errors when silent is true', () => {
      const error = new Error('Silent error');

      handleError(error, { silent: true });

      expect(mockConsoleError).not.toHaveBeenCalled();
    });

    it('should use custom error type when provided', () => {
      const error = new Error('Network error');

      const result = handleError(error, { type: ErrorType.NETWORK });

      expect(result.type).toBe(ErrorType.NETWORK);
    });
  });



  describe('Error Type Checkers', () => {
    describe('isNetworkError', () => {
      it('should identify network errors correctly', () => {
        const networkError = new AppError('Network failed', ErrorType.NETWORK);
        const fetchError = new Error('fetch failed');
        const timeoutError = new Error('Request timeout');
        const validationError = new AppError('Invalid input', ErrorType.VALIDATION);

        expect(isNetworkError(networkError)).toBe(true);
        expect(isNetworkError(fetchError)).toBe(true);
        expect(isNetworkError(timeoutError)).toBe(true);
        expect(isNetworkError(validationError)).toBe(false);
      });

      it('should handle error objects with status codes', () => {
        const error404 = { status: 404, message: 'Not found' };
        const error500 = { status: 500, message: 'Server error' };
        const errorConnection = { code: 'ECONNREFUSED' };

        expect(isNetworkError(error404)).toBe(true);
        expect(isNetworkError(error500)).toBe(true);
        expect(isNetworkError(errorConnection)).toBe(true);
      });
    });

    describe('ValidationError', () => {
      it('should create validation errors correctly', () => {
        const validationError = new ValidationError('Invalid input', 'email');
        const fieldError = createFieldError('password', 'Password is required');

        expect(validationError.type).toBe(ErrorType.VALIDATION);
        expect(validationError.field).toBe('email');
        expect(fieldError.field).toBe('password');
        expect(fieldError.message).toBe('Password is required');
      });
    });

    describe('isAuthError', () => {
      it('should identify authentication errors correctly', () => {
        const authError = new AppError('Unauthorized', ErrorType.AUTH);
        const tokenError = new Error('Invalid token');
        const loginError = new Error('Login failed');
        const networkError = new AppError('Connection failed', ErrorType.NETWORK);

        expect(isAuthError(authError)).toBe(true);
        expect(isAuthError(tokenError)).toBe(true);
        expect(isAuthError(loginError)).toBe(true);
        expect(isAuthError(networkError)).toBe(false);
      });

      it('should handle HTTP status codes for auth errors', () => {
        const error401 = { status: 401, message: 'Unauthorized' };
        const error403 = { status: 403, message: 'Forbidden' };
        const error404 = { status: 404, message: 'Not found' };

        expect(isAuthError(error401)).toBe(true);
        expect(isAuthError(error403)).toBe(true);
        expect(isAuthError(error404)).toBe(false);
      });
    });
  });

  describe('retryWithBackoff', () => {
    it('should succeed on first attempt', async () => {
      const successfulOperation = jest.fn().mockResolvedValue('success');

      const result = await retryWithBackoff(successfulOperation);

      expect(result).toBe('success');
      expect(successfulOperation).toHaveBeenCalledTimes(1);
    });

    it('should retry failed operations', async () => {
      const failingOperation = jest.fn()
        .mockRejectedValueOnce(new Error('First failure'))
        .mockRejectedValueOnce(new Error('Second failure'))
        .mockResolvedValue('success');

      const result = await retryWithBackoff(failingOperation, 3, 10);

      expect(result).toBe('success');
      expect(failingOperation).toHaveBeenCalledTimes(3);
    });

    it('should throw after max retries exceeded', async () => {
      const alwaysFailingOperation = jest.fn()
        .mockRejectedValue(new Error('Always fails'));

      await expect(retryWithBackoff(alwaysFailingOperation, 2, 10))
        .rejects.toThrow('Always fails');

      expect(alwaysFailingOperation).toHaveBeenCalledTimes(3); // Initial + 2 retries
    });
  });





  describe('Edge Cases and Integration', () => {
    it('should handle concurrent error operations', async () => {
      const errors = Array(10).fill(null).map((_, i) => 
        new AppError(`Error ${i}`, ErrorType.NETWORK)
      );

      const promises = errors.map(error => 
        Promise.resolve(handleError(error))
      );

      const results = await Promise.all(promises);

      expect(results).toHaveLength(10);
      results.forEach((result, i) => {
        expect(result.message).toBe(`Error ${i}`);
      });
    });

    it('should handle memory-intensive error scenarios', () => {
      const largeError = {
        message: 'Large error',
        data: new Array(10000).fill('large data chunk'),
        nested: {
          moreData: new Array(5000).fill('nested data'),
        },
      };

      expect(() => handleError(largeError)).not.toThrow();
    });

    it('should maintain error chain integrity', () => {
      const originalError = new Error('Original error');
      const wrappedError = new AppError(
        'Wrapped error',
        ErrorType.SERVER,
        'WRAPPED_ERROR',
        undefined,
        { originalError }
      );

      const handled = handleError(wrappedError);

      expect(handled.context?.originalError).toBe(originalError);
      expect(handled.message).toBe('Wrapped error');
    });

    it('should work with async error scenarios', async () => {
      const asyncOperation = async () => {
        throw new AppError('Async error', ErrorType.NETWORK);
      };

      try {
        await asyncOperation();
      } catch (error) {
        const handled = handleError(error);
        expect(handled.type).toBe(ErrorType.NETWORK);
        expect(handled.message).toBe('Async error');
      }
    });

    it('should handle error transformation chains', () => {
      const originalError = new Error('Original');
      const networkError = handleError(originalError, { type: ErrorType.NETWORK });
      const finalError = handleError(networkError, { silent: true });

      expect(finalError.type).toBe(ErrorType.NETWORK);
      expect(finalError.message).toBe('Original');
    });
  });
});