import { renderHook, act } from '@testing-library/react'
import {
  validators,
  validateField,
  validateSchema,
  commonSchemas,
  useFormValidation,
  fileValidators,
  ValidationRule,
  ValidationSchema
} from '../../utils/validation'

describe('Validation Utilities', () => {
  describe('validators', () => {
    describe('required', () => {
      it('should return error for null, undefined, and empty string', () => {
        expect(validators.required(null)).toBe('This field is required')
        expect(validators.required(undefined)).toBe('This field is required')
        expect(validators.required('')).toBe('This field is required')
      })

      it('should return null for valid values', () => {
        expect(validators.required('test')).toBeNull()
        expect(validators.required(0)).toBeNull()
        expect(validators.required(false)).toBeNull()
        expect(validators.required([])).toBeNull()
      })
    })

    describe('minLength', () => {
      it('should return error for strings shorter than minimum', () => {
        expect(validators.minLength('ab', 3)).toBe('Must be at least 3 characters long')
        expect(validators.minLength('', 1)).toBe('Must be at least 1 characters long')
      })

      it('should return null for valid lengths', () => {
        expect(validators.minLength('abc', 3)).toBeNull()
        expect(validators.minLength('abcd', 3)).toBeNull()
        expect(validators.minLength('', 0)).toBeNull()
      })

      it('should handle null/undefined values', () => {
        expect(validators.minLength(null as any, 3)).toBeNull()
        expect(validators.minLength(undefined as any, 3)).toBeNull()
      })
    })

    describe('maxLength', () => {
      it('should return error for strings longer than maximum', () => {
        expect(validators.maxLength('abcd', 3)).toBe('Must be no more than 3 characters long')
        expect(validators.maxLength('test', 2)).toBe('Must be no more than 2 characters long')
      })

      it('should return null for valid lengths', () => {
        expect(validators.maxLength('abc', 3)).toBeNull()
        expect(validators.maxLength('ab', 3)).toBeNull()
        expect(validators.maxLength('', 5)).toBeNull()
      })
    })

    describe('pattern', () => {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      const numberPattern = /^\d+$/

      it('should return error for non-matching patterns', () => {
        expect(validators.pattern('invalid-email', emailPattern)).toBe('Invalid format')
        expect(validators.pattern('abc123', numberPattern)).toBe('Invalid format')
      })

      it('should return null for matching patterns', () => {
        expect(validators.pattern('test@example.com', emailPattern)).toBeNull()
        expect(validators.pattern('12345', numberPattern)).toBeNull()
      })

      it('should handle empty values', () => {
        expect(validators.pattern('', emailPattern)).toBeNull()
      })
    })

    describe('email', () => {
      it('should return error for invalid email formats', () => {
        expect(validators.email('invalid')).toBe('Please enter a valid email address')
        expect(validators.email('test@')).toBe('Please enter a valid email address')
        expect(validators.email('@example.com')).toBe('Please enter a valid email address')
        expect(validators.email('test@example')).toBe('Please enter a valid email address')
        expect(validators.email('test space@example.com')).toBe('Please enter a valid email address')
      })

      it('should return null for valid email formats', () => {
        expect(validators.email('test@example.com')).toBeNull()
        expect(validators.email('user.name+tag@example.co.uk')).toBeNull()
        expect(validators.email('test123@domain-name.com')).toBeNull()
      })

      it('should handle empty values', () => {
        expect(validators.email('')).toBeNull()
      })
    })

    describe('url', () => {
      it('should return error for invalid URLs', () => {
        expect(validators.url('invalid-url')).toBe('Please enter a valid URL')
        expect(validators.url('http://')).toBe('Please enter a valid URL')
        expect(validators.url('not a url')).toBe('Please enter a valid URL')
      })

      it('should return null for valid URLs', () => {
        expect(validators.url('https://example.com')).toBeNull()
        expect(validators.url('http://localhost:3000')).toBeNull()
        expect(validators.url('ftp://files.example.com')).toBeNull()
      })

      it('should handle empty values', () => {
        expect(validators.url('')).toBeNull()
      })
    })

    describe('numeric', () => {
      it('should return error for non-numeric values', () => {
        expect(validators.numeric('abc')).toBe('Must be a valid number')
        expect(validators.numeric('12abc')).toBe('Must be a valid number')
        expect(validators.numeric('not a number')).toBe('Must be a valid number')
      })

      it('should return null for numeric values', () => {
        expect(validators.numeric('123')).toBeNull()
        expect(validators.numeric('123.45')).toBeNull()
        expect(validators.numeric('-123')).toBeNull()
        expect(validators.numeric('0')).toBeNull()
        expect(validators.numeric(123)).toBeNull()
      })

      it('should handle empty and null values', () => {
        expect(validators.numeric('')).toBeNull()
        expect(validators.numeric(null)).toBeNull()
        expect(validators.numeric(undefined)).toBeNull()
      })
    })

    describe('min', () => {
      it('should return error for values below minimum', () => {
        expect(validators.min(5, 10)).toBe('Must be at least 10')
        expect(validators.min(-1, 0)).toBe('Must be at least 0')
      })

      it('should return null for valid values', () => {
        expect(validators.min(10, 10)).toBeNull()
        expect(validators.min(15, 10)).toBeNull()
        expect(validators.min(0, -5)).toBeNull()
      })

      it('should handle null/undefined values', () => {
        expect(validators.min(null as any, 10)).toBeNull()
        expect(validators.min(undefined as any, 10)).toBeNull()
      })
    })

    describe('max', () => {
      it('should return error for values above maximum', () => {
        expect(validators.max(15, 10)).toBe('Must be no more than 10')
        expect(validators.max(1, 0)).toBe('Must be no more than 0')
      })

      it('should return null for valid values', () => {
        expect(validators.max(10, 10)).toBeNull()
        expect(validators.max(5, 10)).toBeNull()
        expect(validators.max(-5, 0)).toBeNull()
      })

      it('should handle null/undefined values', () => {
        expect(validators.max(null as any, 10)).toBeNull()
        expect(validators.max(undefined as any, 10)).toBeNull()
      })
    })
  })

  describe('validateField', () => {
    it('should validate required fields', () => {
      const rule: ValidationRule = { required: true }
      expect(validateField('', rule)).toBe('This field is required')
      expect(validateField('test', rule)).toBeNull()
    })

    it('should skip other validations for empty non-required fields', () => {
      const rule: ValidationRule = { minLength: 5, email: true }
      expect(validateField('', rule)).toBeNull()
      expect(validateField(null, rule)).toBeNull()
    })

    it('should validate multiple rules in sequence', () => {
      const rule: ValidationRule = {
        required: true,
        minLength: 3,
        maxLength: 10,
        pattern: /^[a-z]+$/
      }

      expect(validateField('', rule)).toBe('This field is required')
      expect(validateField('ab', rule)).toBe('Must be at least 3 characters long')
      expect(validateField('abcdefghijk', rule)).toBe('Must be no more than 10 characters long')
      expect(validateField('ABC', rule)).toBe('Invalid format')
      expect(validateField('abcde', rule)).toBeNull()
    })

    it('should handle custom validation', () => {
      const rule: ValidationRule = {
        custom: (value) => value === 'forbidden' ? 'This value is not allowed' : null
      }

      expect(validateField('forbidden', rule)).toBe('This value is not allowed')
      expect(validateField('allowed', rule)).toBeNull()
    })

    it('should handle numeric validations', () => {
      const rule: ValidationRule = {
        numeric: true,
        min: 0,
        max: 100
      }

      expect(validateField('abc', rule)).toBe('Must be a valid number')
      expect(validateField('-5', rule)).toBe('Must be at least 0')
      expect(validateField('150', rule)).toBe('Must be no more than 100')
      expect(validateField('50', rule)).toBeNull()
    })
  })

  describe('validateSchema', () => {
    const testSchema: ValidationSchema = {
      name: { required: true, minLength: 2 },
      email: { required: true, email: true },
      age: { numeric: true, min: 0, max: 120 }
    }

    it('should validate all fields and return errors', () => {
      const data = {
        name: '',
        email: 'invalid-email',
        age: 'not-a-number'
      }

      const result = validateSchema(data, testSchema)
      expect(result.isValid).toBe(false)
      expect(result.errors.name).toBe('This field is required')
      expect(result.errors.email).toBe('Please enter a valid email address')
      expect(result.errors.age).toBe('Must be a valid number')
    })

    it('should return valid result for correct data', () => {
      const data = {
        name: 'John Doe',
        email: 'john@example.com',
        age: '25'
      }

      const result = validateSchema(data, testSchema)
      expect(result.isValid).toBe(true)
      expect(Object.keys(result.errors)).toHaveLength(0)
    })

    it('should handle missing fields', () => {
      const data = { name: 'John' }
      const result = validateSchema(data, testSchema)
      
      expect(result.isValid).toBe(false)
      expect(result.errors.email).toBe('This field is required')
      expect(result.errors.name).toBeUndefined()
    })
  })

  describe('commonSchemas', () => {
    describe('userProfile', () => {
      it('should validate user profile data', () => {
        const validData = {
          displayName: 'John_Doe123',
          email: 'john@example.com',
          bio: 'Software developer'
        }

        const result = validateSchema(validData, commonSchemas.userProfile)
        expect(result.isValid).toBe(true)
      })

      it('should reject invalid display names', () => {
        const invalidData = {
          displayName: 'a', // too short
          email: 'john@example.com'
        }

        const result = validateSchema(invalidData, commonSchemas.userProfile)
        expect(result.isValid).toBe(false)
        expect(result.errors.displayName).toBe('Must be at least 2 characters long')
      })
    })

    describe('password', () => {
      it('should validate strong passwords', () => {
        const validData = {
          currentPassword: 'oldpass',
          newPassword: 'NewPass123!',
          confirmPassword: 'NewPass123!'
        }

        const result = validateSchema(validData, { password: commonSchemas.password })
        expect(result.isValid).toBe(true)
      })

      it('should reject weak passwords', () => {
        const weakData = {
          currentPassword: 'oldpass',
          newPassword: 'weak',
          confirmPassword: 'weak'
        }

        const result = validateSchema(weakData, { password: commonSchemas.password })
        expect(result.isValid).toBe(false)
        expect(result.errors.password).toBe('Must be at least 8 characters long')
      })

      it('should check password confirmation', () => {
        const mismatchData = {
          currentPassword: 'oldpass',
          newPassword: 'NewPass123!',
          confirmPassword: 'DifferentPass123!'
        }

        const passwordSchema = {
          currentPassword: commonSchemas.password,
          newPassword: commonSchemas.password,
          confirmPassword: {
            required: true,
            custom: (value: string, data: any) => {
              if (data && value !== data.newPassword) {
                return 'Passwords do not match'
              }
              return null
            }
          }
        }
        const result = validateSchema(mismatchData, passwordSchema)
        expect(result.isValid).toBe(false)
        expect(result.errors.confirmPassword).toBe('Passwords do not match')
      })
    })

    describe('moodEntry', () => {
      it('should validate mood entry data', () => {
        const validData = {
          emotion: 'happy',
          intensity: 4,
          notes: 'Feeling great today!',
          tags: ['work', 'success']
        }

        const result = validateSchema(validData, commonSchemas.moodEntry)
        expect(result.isValid).toBe(true)
      })

      it('should reject invalid intensity values', () => {
        const invalidData = {
          emotion: 'happy',
          intensity: 6, // out of range
          notes: 'Test'
        }

        const result = validateSchema(invalidData, commonSchemas.moodEntry)
        expect(result.isValid).toBe(false)
        expect(result.errors.intensity).toBe('Must be no more than 5')
      })

      it('should limit number of tags', () => {
        const tooManyTags = {
          emotion: 'happy',
          intensity: 4,
          tags: Array(11).fill('tag') // 11 tags, max is 10
        }

        const result = validateSchema(tooManyTags, commonSchemas.moodEntry)
        expect(result.isValid).toBe(false)
        expect(result.errors.tags).toBe('Maximum 10 tags allowed')
      })
    })
  })

  describe('useFormValidation', () => {
    const testSchema: ValidationSchema = {
      name: { required: true, minLength: 2 },
      email: { required: true, email: true }
    }

    it('should initialize with empty errors and touched', () => {
      const { result } = renderHook(() => useFormValidation(testSchema))
      
      expect(result.current.errors).toEqual({})
      expect(result.current.touched).toEqual({})
      expect(result.current.hasErrors).toBe(false)
    })

    it('should validate entire form', () => {
      const { result } = renderHook(() => useFormValidation(testSchema))
      
      act(() => {
        const validationResult = result.current.validateForm({
          name: '',
          email: 'invalid'
        })
        
        expect(validationResult.isValid).toBe(false)
        expect(validationResult.errors.name).toBe('This field is required')
        expect(validationResult.errors.email).toBe('Please enter a valid email address')
      })
      
      expect(result.current.hasErrors).toBe(true)
    })

    it('should validate single field', () => {
      const { result } = renderHook(() => useFormValidation(testSchema))
      
      act(() => {
        const error = result.current.validateSingleField('name', '')
        expect(error).toBe('This field is required')
      })
      
      expect(result.current.errors.name).toBe('This field is required')
    })

    it('should handle field touched state', () => {
      const { result } = renderHook(() => useFormValidation(testSchema))
      
      act(() => {
        result.current.markFieldTouched('name')
        result.current.validateSingleField('name', '')
      })
      
      expect(result.current.getFieldError('name')).toBe('This field is required')
      expect(result.current.getFieldError('email')).toBeUndefined()
    })

    it('should clear errors and touched state', () => {
      const { result } = renderHook(() => useFormValidation(testSchema))
      
      act(() => {
        result.current.validateForm({ name: '', email: 'invalid' })
        result.current.markFieldTouched('name')
      })
      
      expect(result.current.hasErrors).toBe(true)
      
      act(() => {
        result.current.clearErrors()
      })
      
      expect(result.current.errors).toEqual({})
      expect(result.current.touched).toEqual({})
      expect(result.current.hasErrors).toBe(false)
    })

    it('should handle custom validation with form data', () => {
      const schemaWithCustom: ValidationSchema = {
        password: { required: true },
        confirmPassword: {
          required: true,
          custom: (value, data) => {
            if (data && value !== data.password) {
              return 'Passwords do not match'
            }
            return null
          }
        }
      }

      const { result } = renderHook(() => useFormValidation(schemaWithCustom))
      
      act(() => {
        const error = result.current.validateSingleField(
          'confirmPassword',
          'different',
          { password: 'original' }
        )
        expect(error).toBe('Passwords do not match')
      })
    })
  })

  describe('fileValidators', () => {
    // Mock File constructor
    const createMockFile = (name: string, size: number, type: string): File => {
      const file = new File([''], name, { type })
      Object.defineProperty(file, 'size', { value: size })
      return file
    }

    describe('maxSize', () => {
      it('should return error for files exceeding size limit', () => {
        const largeFile = createMockFile('large.jpg', 6 * 1024 * 1024, 'image/jpeg') // 6MB
        const error = fileValidators.maxSize(largeFile, 5) // 5MB limit
        expect(error).toBe('File size must be less than 5MB')
      })

      it('should return null for files within size limit', () => {
        const smallFile = createMockFile('small.jpg', 2 * 1024 * 1024, 'image/jpeg') // 2MB
        const error = fileValidators.maxSize(smallFile, 5) // 5MB limit
        expect(error).toBeNull()
      })
    })

    describe('allowedTypes', () => {
      it('should return error for disallowed file types', () => {
        const textFile = createMockFile('document.txt', 1024, 'text/plain')
        const error = fileValidators.allowedTypes(textFile, ['image/jpeg', 'image/png'])
        expect(error).toBe('File type must be one of: image/jpeg, image/png')
      })

      it('should return null for allowed file types', () => {
        const imageFile = createMockFile('photo.jpg', 1024, 'image/jpeg')
        const error = fileValidators.allowedTypes(imageFile, ['image/jpeg', 'image/png'])
        expect(error).toBeNull()
      })
    })

    describe('imageDimensions', () => {
      // Mock Image constructor
      const mockImage = {
        width: 0,
        height: 0,
        onload: null as (() => void) | null,
        onerror: null as (() => void) | null,
        src: ''
      }

      beforeEach(() => {
        global.Image = jest.fn(() => mockImage) as any
        global.URL.createObjectURL = jest.fn(() => 'mock-url')
      })

      it('should return null for non-image files', async () => {
        const textFile = createMockFile('document.txt', 1024, 'text/plain')
        const error = await fileValidators.imageDimensions(textFile, 1000, 1000)
        expect(error).toBeNull()
      })

      it('should return error for oversized images', async () => {
        const imageFile = createMockFile('large.jpg', 1024, 'image/jpeg')
        
        const promise = fileValidators.imageDimensions(imageFile, 500, 500)
        
        // Simulate image load with large dimensions
        mockImage.width = 1000
        mockImage.height = 800
        if (mockImage.onload) mockImage.onload()
        
        const error = await promise
        expect(error).toBe('Image dimensions must be no larger than 500x500px')
      })

      it('should return null for properly sized images', async () => {
        const imageFile = createMockFile('small.jpg', 1024, 'image/jpeg')
        
        const promise = fileValidators.imageDimensions(imageFile, 1000, 1000)
        
        // Simulate image load with acceptable dimensions
        mockImage.width = 800
        mockImage.height = 600
        if (mockImage.onload) mockImage.onload()
        
        const error = await promise
        expect(error).toBeNull()
      })

      it('should handle image load errors', async () => {
        const imageFile = createMockFile('corrupt.jpg', 1024, 'image/jpeg')
        
        const promise = fileValidators.imageDimensions(imageFile, 1000, 1000)
        
        // Simulate image load error
        if (mockImage.onerror) mockImage.onerror()
        
        const error = await promise
        expect(error).toBe('Invalid image file')
      })
    })
  })

  describe('Edge Cases and Error Handling', () => {
    it('should handle circular references in custom validators', () => {
      const circularData: any = { name: 'test' }
      circularData.self = circularData

      const schema: ValidationSchema = {
        name: {
          custom: (value, data) => {
            // This should not throw even with circular reference
            return data ? null : 'No data provided'
          }
        }
      }

      expect(() => validateSchema(circularData, schema)).not.toThrow()
    })

    it('should handle extremely long strings', () => {
      const veryLongString = 'a'.repeat(10000)
      const result = validators.maxLength(veryLongString, 100)
      expect(result).toBe('Must be no more than 100 characters long')
    })

    it('should handle special characters in validation', () => {
      const specialChars = '!@#$%^&*()_+-=[]{}|;:,.<>?'
      const rule: ValidationRule = { pattern: /^[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]+$/ }
      expect(validateField(specialChars, rule)).toBeNull()
    })

    it('should handle unicode characters', () => {
      const unicodeString = '测试🎉'
      expect(validators.minLength(unicodeString, 2)).toBeNull()
      expect(validators.maxLength(unicodeString, 10)).toBeNull()
    })

    it('should handle edge numeric values', () => {
      expect(validators.numeric('Infinity')).toBeNull()
      expect(validators.numeric('-Infinity')).toBeNull()
      expect(validators.numeric('NaN')).toBe('Must be a valid number')
      expect(validators.min(Number.MAX_SAFE_INTEGER, 0)).toBeNull()
      expect(validators.max(Number.MIN_SAFE_INTEGER, 0)).toBe('Must be no more than 0')
    })
  })
})