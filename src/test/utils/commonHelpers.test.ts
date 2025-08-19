import {
  safeGet,
  groupBy,
  uniqueBy,
  sortBy,
  chunk,
  flatten,
  debounce,
  throttle,
  deepClone,
  deepMerge,
  capitalize,
  camelToKebab,
  kebabToCamel,
  generateId
} from '../../utils/commonHelpers'

describe('Common Helper Utilities', () => {
  describe('safeGet', () => {
    const testObj = {
      user: {
        profile: {
          name: 'John Doe',
          settings: {
            theme: 'dark',
            notifications: true
          }
        },
        posts: [
          { id: 1, title: 'First Post' },
          { id: 2, title: 'Second Post' }
        ]
      },
      count: 0,
      isActive: false
    }

    it('should get nested properties safely', () => {
      expect(safeGet(testObj, 'user.profile.name', 'Unknown')).toBe('John Doe')
      expect(safeGet(testObj, 'user.profile.settings.theme', 'light')).toBe('dark')
      expect(safeGet(testObj, 'user.posts.0.title', 'No Title')).toBe('First Post')
    })

    it('should return default value for non-existent paths', () => {
      expect(safeGet(testObj, 'user.profile.age', 25)).toBe(25)
      expect(safeGet(testObj, 'user.nonexistent.property', 'default')).toBe('default')
      expect(safeGet(testObj, 'deeply.nested.missing.path', null)).toBeNull()
    })

    it('should handle falsy values correctly', () => {
      expect(safeGet(testObj, 'count', 10)).toBe(0)
      expect(safeGet(testObj, 'isActive', true)).toBe(false)
    })

    it('should handle null and undefined objects', () => {
      expect(safeGet(null, 'any.path', 'default')).toBe('default')
      expect(safeGet(undefined, 'any.path', 'default')).toBe('default')
    })

    it('should handle empty paths', () => {
      expect(safeGet(testObj, '', 'default')).toBe('default')
    })

    it('should handle primitive values as objects', () => {
      expect(safeGet('string', 'length', 0)).toBe(6)
      expect(safeGet(123, 'toString', null)).toBeDefined()
    })
  })

  describe('groupBy', () => {
    const testData = [
      { id: 1, category: 'A', value: 10 },
      { id: 2, category: 'B', value: 20 },
      { id: 3, category: 'A', value: 30 },
      { id: 4, category: 'C', value: 40 },
      { id: 5, category: 'B', value: 50 }
    ]

    it('should group items by specified key', () => {
      const result = groupBy(testData, 'category')
      
      expect(result).toHaveProperty('A')
      expect(result).toHaveProperty('B')
      expect(result).toHaveProperty('C')
      
      expect(result.A).toHaveLength(2)
      expect(result.B).toHaveLength(2)
      expect(result.C).toHaveLength(1)
      
      expect(result.A[0].id).toBe(1)
      expect(result.A[1].id).toBe(3)
    })

    it('should handle empty arrays', () => {
      const result = groupBy([], 'category')
      expect(result).toEqual({})
    })

    it('should handle numeric keys', () => {
      const numericData = [
        { id: 1, score: 85 },
        { id: 2, score: 90 },
        { id: 3, score: 85 }
      ]
      
      const result = groupBy(numericData, 'score')
      expect(result).toHaveProperty('85')
      expect(result).toHaveProperty('90')
      expect(result['85']).toHaveLength(2)
    })

    it('should handle boolean keys', () => {
      const booleanData = [
        { id: 1, active: true },
        { id: 2, active: false },
        { id: 3, active: true }
      ]
      
      const result = groupBy(booleanData, 'active')
      expect(result).toHaveProperty('true')
      expect(result).toHaveProperty('false')
    })
  })

  describe('uniqueBy', () => {
    const testData = [
      { id: 1, name: 'John', email: 'john@example.com' },
      { id: 2, name: 'Jane', email: 'jane@example.com' },
      { id: 3, name: 'John', email: 'john2@example.com' },
      { id: 4, name: 'Bob', email: 'john@example.com' }
    ]

    it('should remove duplicates by specified key', () => {
      const result = uniqueBy(testData, 'name')
      expect(result).toHaveLength(3)
      expect(result.map(item => item.name)).toEqual(['John', 'Jane', 'Bob'])
    })

    it('should keep first occurrence of duplicates', () => {
      const result = uniqueBy(testData, 'email')
      expect(result).toHaveLength(3)
      expect(result[0].id).toBe(1) // First John with john@example.com
      expect(result[2].id).toBe(3) // John with john2@example.com
    })

    it('should handle empty arrays', () => {
      const result = uniqueBy([], 'id')
      expect(result).toEqual([])
    })

    it('should handle arrays with no duplicates', () => {
      const uniqueData = [
        { id: 1, name: 'Alice' },
        { id: 2, name: 'Bob' },
        { id: 3, name: 'Charlie' }
      ]
      
      const result = uniqueBy(uniqueData, 'name')
      expect(result).toHaveLength(3)
      expect(result).toEqual(uniqueData)
    })
  })

  describe('sortBy', () => {
    const testData = [
      { name: 'John', age: 30, score: 85 },
      { name: 'Jane', age: 25, score: 92 },
      { name: 'Bob', age: 30, score: 78 },
      { name: 'Alice', age: 25, score: 95 }
    ]

    it('should sort by single criterion', () => {
      const result = sortBy(testData, item => item.age)
      expect(result[0].age).toBe(25)
      expect(result[1].age).toBe(25)
      expect(result[2].age).toBe(30)
      expect(result[3].age).toBe(30)
    })

    it('should sort by multiple criteria', () => {
      const result = sortBy(testData, item => item.age, item => -item.score)
      
      // Age 25: Alice (95) should come before Jane (92)
      expect(result[0].name).toBe('Alice')
      expect(result[1].name).toBe('Jane')
      
      // Age 30: John (85) should come before Bob (78)
      expect(result[2].name).toBe('John')
      expect(result[3].name).toBe('Bob')
    })

    it('should not mutate original array', () => {
      const original = [...testData]
      sortBy(testData, item => item.name)
      expect(testData).toEqual(original)
    })

    it('should handle empty arrays', () => {
      const result = sortBy([], item => item)
      expect(result).toEqual([])
    })

    it('should handle string sorting', () => {
      const stringData = [
        { name: 'zebra' },
        { name: 'apple' },
        { name: 'banana' }
      ]
      
      const result = sortBy(stringData, item => item.name)
      expect(result.map(item => item.name)).toEqual(['apple', 'banana', 'zebra'])
    })
  })

  describe('chunk', () => {
    it('should split array into chunks of specified size', () => {
      const array = [1, 2, 3, 4, 5, 6, 7, 8, 9]
      const result = chunk(array, 3)
      
      expect(result).toHaveLength(3)
      expect(result[0]).toEqual([1, 2, 3])
      expect(result[1]).toEqual([4, 5, 6])
      expect(result[2]).toEqual([7, 8, 9])
    })

    it('should handle arrays not evenly divisible by chunk size', () => {
      const array = [1, 2, 3, 4, 5, 6, 7]
      const result = chunk(array, 3)
      
      expect(result).toHaveLength(3)
      expect(result[0]).toEqual([1, 2, 3])
      expect(result[1]).toEqual([4, 5, 6])
      expect(result[2]).toEqual([7])
    })

    it('should handle empty arrays', () => {
      const result = chunk([], 3)
      expect(result).toEqual([])
    })

    it('should handle chunk size larger than array', () => {
      const array = [1, 2, 3]
      const result = chunk(array, 5)
      
      expect(result).toHaveLength(1)
      expect(result[0]).toEqual([1, 2, 3])
    })

    it('should handle chunk size of 1', () => {
      const array = [1, 2, 3]
      const result = chunk(array, 1)
      
      expect(result).toHaveLength(3)
      expect(result[0]).toEqual([1])
      expect(result[1]).toEqual([2])
      expect(result[2]).toEqual([3])
    })
  })

  describe('flatten', () => {
    it('should flatten nested arrays', () => {
      const nested = [1, [2, 3], [4, [5, 6]], 7]
      const result = flatten(nested)
      expect(result).toEqual([1, 2, 3, 4, 5, 6, 7])
    })

    it('should handle deeply nested arrays', () => {
      const deepNested = [1, [2, [3, [4, [5]]]]]
      const result = flatten(deepNested)
      expect(result).toEqual([1, 2, 3, 4, 5])
    })

    it('should handle empty arrays', () => {
      const result = flatten([])
      expect(result).toEqual([])
    })

    it('should handle arrays with empty nested arrays', () => {
      const withEmpty = [1, [], [2, []], 3]
      const result = flatten(withEmpty)
      expect(result).toEqual([1, 2, 3])
    })

    it('should handle already flat arrays', () => {
      const flat = [1, 2, 3, 4, 5]
      const result = flatten(flat)
      expect(result).toEqual([1, 2, 3, 4, 5])
    })
  })

  describe('debounce', () => {
    beforeEach(() => {
      jest.useFakeTimers()
    })

    afterEach(() => {
      jest.useRealTimers()
    })

    it('should delay function execution', () => {
      const mockFn = jest.fn()
      const debouncedFn = debounce(mockFn, 100)
      
      debouncedFn('test')
      expect(mockFn).not.toHaveBeenCalled()
      
      jest.advanceTimersByTime(100)
      expect(mockFn).toHaveBeenCalledWith('test')
    })

    it('should cancel previous calls when called multiple times', () => {
      const mockFn = jest.fn()
      const debouncedFn = debounce(mockFn, 100)
      
      debouncedFn('first')
      debouncedFn('second')
      debouncedFn('third')
      
      jest.advanceTimersByTime(100)
      
      expect(mockFn).toHaveBeenCalledTimes(1)
      expect(mockFn).toHaveBeenCalledWith('third')
    })

    it('should handle rapid successive calls', () => {
      const mockFn = jest.fn()
      const debouncedFn = debounce(mockFn, 100)
      
      for (let i = 0; i < 10; i++) {
        debouncedFn(i)
        jest.advanceTimersByTime(50)
      }
      
      jest.advanceTimersByTime(100)
      
      expect(mockFn).toHaveBeenCalledTimes(1)
      expect(mockFn).toHaveBeenCalledWith(9)
    })
  })

  describe('throttle', () => {
    beforeEach(() => {
      jest.useFakeTimers()
    })

    afterEach(() => {
      jest.useRealTimers()
    })

    it('should limit function execution frequency', () => {
      const mockFn = jest.fn()
      const throttledFn = throttle(mockFn, 100)
      
      throttledFn('first')
      expect(mockFn).toHaveBeenCalledWith('first')
      
      throttledFn('second')
      throttledFn('third')
      expect(mockFn).toHaveBeenCalledTimes(1)
      
      jest.advanceTimersByTime(100)
      
      throttledFn('fourth')
      expect(mockFn).toHaveBeenCalledTimes(2)
      expect(mockFn).toHaveBeenLastCalledWith('fourth')
    })

    it('should execute immediately on first call', () => {
      const mockFn = jest.fn()
      const throttledFn = throttle(mockFn, 100)
      
      throttledFn('test')
      expect(mockFn).toHaveBeenCalledTimes(1)
      expect(mockFn).toHaveBeenCalledWith('test')
    })

    it('should handle multiple rapid calls', () => {
      const mockFn = jest.fn()
      const throttledFn = throttle(mockFn, 100)
      
      // First call should execute immediately
      throttledFn('call1')
      expect(mockFn).toHaveBeenCalledTimes(1)
      
      // Subsequent calls within throttle period should be ignored
      for (let i = 2; i <= 10; i++) {
        throttledFn(`call${i}`)
      }
      expect(mockFn).toHaveBeenCalledTimes(1)
      
      // After throttle period, next call should execute
      jest.advanceTimersByTime(100)
      throttledFn('call11')
      expect(mockFn).toHaveBeenCalledTimes(2)
    })
  })

  describe('deepClone', () => {
    it('should clone primitive values', () => {
      expect(deepClone(42)).toBe(42)
      expect(deepClone('hello')).toBe('hello')
      expect(deepClone(true)).toBe(true)
      expect(deepClone(null)).toBeNull()
      expect(deepClone(undefined)).toBeUndefined()
    })

    it('should clone dates', () => {
      const date = new Date('2023-01-15')
      const cloned = deepClone(date)
      
      expect(cloned).toEqual(date)
      expect(cloned).not.toBe(date)
      expect(cloned instanceof Date).toBe(true)
    })

    it('should clone arrays', () => {
      const array = [1, 2, [3, 4], { a: 5 }]
      const cloned = deepClone(array)
      
      expect(cloned).toEqual(array)
      expect(cloned).not.toBe(array)
      expect(cloned[2]).not.toBe(array[2])
      expect(cloned[3]).not.toBe(array[3])
    })

    it('should clone objects', () => {
      const obj = {
        name: 'John',
        age: 30,
        address: {
          street: '123 Main St',
          city: 'Anytown'
        },
        hobbies: ['reading', 'coding']
      }
      
      const cloned = deepClone(obj)
      
      expect(cloned).toEqual(obj)
      expect(cloned).not.toBe(obj)
      expect(cloned.address).not.toBe(obj.address)
      expect(cloned.hobbies).not.toBe(obj.hobbies)
    })

    it('should handle circular references gracefully', () => {
      const obj: any = { name: 'test' }
      obj.self = obj
      
      // Should not throw, but may not handle circular refs perfectly
      expect(() => deepClone(obj)).not.toThrow()
    })

    it('should clone complex nested structures', () => {
      const complex = {
        users: [
          {
            id: 1,
            profile: {
              name: 'John',
              settings: {
                theme: 'dark',
                notifications: {
                  email: true,
                  push: false
                }
              }
            }
          }
        ],
        metadata: {
          created: new Date('2023-01-01'),
          tags: ['important', 'user-data']
        }
      }
      
      const cloned = deepClone(complex)
      
      expect(cloned).toEqual(complex)
      expect(cloned.users[0].profile.settings).not.toBe(complex.users[0].profile.settings)
      expect(cloned.metadata.created).not.toBe(complex.metadata.created)
    })
  })

  describe('deepMerge', () => {
    it('should merge simple objects', () => {
      const target = { a: 1, b: 2 }
      const source = { b: 3, c: 4 }
      
      const result = deepMerge(target, source)
      
      expect(result).toEqual({ a: 1, b: 3, c: 4 })
      expect(result).toBe(target) // Should mutate target
    })

    it('should merge nested objects', () => {
      const target: any = {
        user: {
          name: 'John',
          settings: {
            theme: 'light',
            notifications: true
          }
        }
      }
      
      const source: any = {
        user: {
          age: 30,
          settings: {
            theme: 'dark',
            language: 'en'
          }
        }
      }
      
      const result = deepMerge(target, source)
      
      expect(result.user.name).toBe('John')
      expect(result.user.age).toBe(30)
      expect(result.user.settings.theme).toBe('dark')
      expect(result.user.settings.notifications).toBe(true)
      expect(result.user.settings.language).toBe('en')
    })

    it('should handle multiple sources', () => {
      const target: any = { a: 1 }
      const source1: any = { b: 2 }
      const source2: any = { c: 3 }
      const source3: any = { d: 4 }
      
      const result = deepMerge(target, source1, source2, source3)
      
      expect(result).toEqual({ a: 1, b: 2, c: 3, d: 4 })
    })

    it('should handle empty sources', () => {
      const target = { a: 1, b: 2 }
      const result = deepMerge(target)
      
      expect(result).toEqual({ a: 1, b: 2 })
      expect(result).toBe(target)
    })

    it('should create nested objects when they don\'t exist', () => {
      const target: any = {}
      const source: any = {
        user: {
          profile: {
            name: 'John'
          }
        }
      }
      
      const result = deepMerge(target, source)
      
      expect(result.user.profile.name).toBe('John')
    })
  })

  describe('capitalize', () => {
    it('should capitalize first letter and lowercase the rest', () => {
      expect(capitalize('hello')).toBe('Hello')
      expect(capitalize('WORLD')).toBe('World')
      expect(capitalize('javaScript')).toBe('Javascript')
    })

    it('should handle single characters', () => {
      expect(capitalize('a')).toBe('A')
      expect(capitalize('Z')).toBe('Z')
    })

    it('should handle empty strings', () => {
      expect(capitalize('')).toBe('')
    })

    it('should handle strings with numbers and special characters', () => {
      expect(capitalize('123abc')).toBe('123abc')
      expect(capitalize('!hello')).toBe('!hello')
    })
  })

  describe('camelToKebab', () => {
    it('should convert camelCase to kebab-case', () => {
      expect(camelToKebab('camelCase')).toBe('camel-case')
      expect(camelToKebab('backgroundColor')).toBe('background-color')
      expect(camelToKebab('XMLHttpRequest')).toBe('x-m-l-http-request')
    })

    it('should handle single words', () => {
      expect(camelToKebab('hello')).toBe('hello')
      expect(camelToKebab('HELLO')).toBe('h-e-l-l-o')
    })

    it('should handle empty strings', () => {
      expect(camelToKebab('')).toBe('')
    })

    it('should handle strings with numbers', () => {
      expect(camelToKebab('version2Update')).toBe('version2-update')
      expect(camelToKebab('html5Parser')).toBe('html5-parser')
    })
  })

  describe('kebabToCamel', () => {
    it('should convert kebab-case to camelCase', () => {
      expect(kebabToCamel('kebab-case')).toBe('kebabCase')
      expect(kebabToCamel('background-color')).toBe('backgroundColor')
      expect(kebabToCamel('font-family-name')).toBe('fontFamilyName')
    })

    it('should handle single words', () => {
      expect(kebabToCamel('hello')).toBe('hello')
      expect(kebabToCamel('world')).toBe('world')
    })

    it('should handle empty strings', () => {
      expect(kebabToCamel('')).toBe('')
    })

    it('should handle strings with numbers', () => {
      expect(kebabToCamel('version-2-update')).toBe('version2Update')
      expect(kebabToCamel('html-5-parser')).toBe('html5Parser')
    })
  })

  describe('generateId', () => {
    it('should generate ID of default length', () => {
      const id = generateId()
      expect(id).toHaveLength(8)
      expect(typeof id).toBe('string')
    })

    it('should generate ID of specified length', () => {
      expect(generateId(4)).toHaveLength(4)
      expect(generateId(16)).toHaveLength(16)
      expect(generateId(32)).toHaveLength(32)
    })

    it('should generate unique IDs', () => {
      const ids = new Set()
      for (let i = 0; i < 1000; i++) {
        ids.add(generateId())
      }
      expect(ids.size).toBe(1000) // All should be unique
    })

    it('should only contain valid characters', () => {
      const id = generateId(100)
      const validChars = /^[A-Za-z0-9]+$/
      expect(validChars.test(id)).toBe(true)
    })

    it('should handle edge cases', () => {
      expect(generateId(0)).toBe('')
      expect(generateId(1)).toHaveLength(1)
    })
  })

  describe('Edge Cases and Performance', () => {
    it('should handle very large arrays efficiently', () => {
      const largeArray = Array.from({ length: 10000 }, (_, i) => ({ id: i, value: i % 100 }))
      
      const start = performance.now()
      const grouped = groupBy(largeArray, 'value')
      const end = performance.now()
      
      expect(Object.keys(grouped)).toHaveLength(100)
      expect(end - start).toBeLessThan(100) // Should complete in reasonable time
    })

    it('should handle deeply nested objects in deepClone', () => {
      const createDeepObject = (depth: number): any => {
        if (depth === 0) return { value: 'leaf' }
        return { nested: createDeepObject(depth - 1) }
      }
      
      const deep = createDeepObject(50)
      const cloned = deepClone(deep)
      
      expect(cloned).toEqual(deep)
      expect(cloned).not.toBe(deep)
    })

    it('should handle special values in safeGet', () => {
      const specialObj = {
        zero: 0,
        false: false,
        empty: '',
        null: null,
        undefined: undefined,
        nan: NaN
      }
      
      expect(safeGet(specialObj, 'zero', 'default')).toBe(0)
      expect(safeGet(specialObj, 'false', 'default')).toBe(false)
      expect(safeGet(specialObj, 'empty', 'default')).toBe('')
      expect(safeGet(specialObj, 'null', 'default')).toBeNull()
      expect(safeGet(specialObj, 'undefined', 'default')).toBe('default')
      expect(safeGet(specialObj, 'nan', 'default')).toBeNaN()
    })
  })
})