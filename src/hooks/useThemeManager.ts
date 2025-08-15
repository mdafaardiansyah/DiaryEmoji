/**
 * Custom hook for theme management
 * Provides theme switching, system preference detection, and persistent theme storage
 */

import { useState, useEffect, useCallback, useMemo } from 'react'

type ThemeMode = 'light' | 'dark' | 'system'

interface ThemeColors {
  primary: string
  secondary: string
  accent: string
  background: string
  text: string
  surface: string
  error: string
  success: string
  warning: string
  info: string
}

interface ThemeConfig {
  mode: ThemeMode
  colors: ThemeColors
  isDark: boolean
}

interface UseThemeManagerOptions {
  storageKey?: string
  defaultMode?: ThemeMode
  customLightColors?: Partial<ThemeColors>
  customDarkColors?: Partial<ThemeColors>
}

interface UseThemeManagerReturn {
  // Theme state
  theme: ThemeConfig
  isDarkMode: boolean
  
  // Theme actions
  setThemeMode: (mode: ThemeMode) => void
  toggleTheme: () => void
  
  // Theme utilities
  getThemeClass: () => string
  getThemeColor: (colorKey: keyof ThemeColors) => string
  applyThemeToElement: (element: HTMLElement, colorKey: keyof ThemeColors, property: string) => void
}

// Default theme colors
const defaultLightColors: ThemeColors = {
  primary: '#3b82f6',
  secondary: '#6366f1',
  accent: '#ec4899',
  background: '#ffffff',
  text: '#1f2937',
  surface: '#f3f4f6',
  error: '#ef4444',
  success: '#10b981',
  warning: '#f59e0b',
  info: '#06b6d4'
}

const defaultDarkColors: ThemeColors = {
  primary: '#60a5fa',
  secondary: '#818cf8',
  accent: '#f472b6',
  background: '#111827',
  text: '#f9fafb',
  surface: '#1f2937',
  error: '#f87171',
  success: '#34d399',
  warning: '#fbbf24',
  info: '#22d3ee'
}

/**
 * Custom hook for managing theme preferences.
 * Handles theme switching, system preference detection, and persistent storage.
 * 
 * @param options - Configuration options for theme management
 * @returns Object containing theme state and handlers
 * 
 * @example
 * ```typescript
 * const {
 *   theme,
 *   isDarkMode,
 *   setThemeMode,
 *   toggleTheme,
 *   getThemeClass,
 *   getThemeColor
 * } = useThemeManager({
 *   storageKey: 'app-theme',
 *   defaultMode: 'system',
 *   customLightColors: { primary: '#8b5cf6' },
 *   customDarkColors: { primary: '#a78bfa' }
 * })
 * ```
 */
export const useThemeManager = ({
  storageKey = 'theme-preference',
  defaultMode = 'system',
  customLightColors = {},
  customDarkColors = {}
}: UseThemeManagerOptions = {}): UseThemeManagerReturn => {
  // Merge custom colors with defaults
  const lightColors = useMemo(() => ({
    ...defaultLightColors,
    ...customLightColors
  }), [customLightColors])
  
  const darkColors = useMemo(() => ({
    ...defaultDarkColors,
    ...customDarkColors
  }), [customDarkColors])
  
  // Initialize theme mode from storage or default
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return defaultMode
    
    const savedTheme = localStorage.getItem(storageKey)
    return (savedTheme as ThemeMode) || defaultMode
  })
  
  // Detect system preference
  const [systemIsDark, setSystemIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  })
  
  // Determine if dark mode is active
  const isDarkMode = useMemo(() => {
    if (themeMode === 'dark') return true
    if (themeMode === 'light') return false
    return systemIsDark
  }, [themeMode, systemIsDark])
  
  // Create theme configuration
  const theme = useMemo((): ThemeConfig => ({
    mode: themeMode,
    colors: isDarkMode ? darkColors : lightColors,
    isDark: isDarkMode
  }), [themeMode, isDarkMode, darkColors, lightColors])
  
  // Update theme mode and save to storage
  const updateThemeMode = useCallback((mode: ThemeMode) => {
    setThemeMode(mode)
    if (typeof window !== 'undefined') {
      localStorage.setItem(storageKey, mode)
    }
  }, [storageKey])
  
  // Toggle between light and dark mode
  const toggleTheme = useCallback(() => {
    updateThemeMode(isDarkMode ? 'light' : 'dark')
  }, [isDarkMode, updateThemeMode])
  
  // Get CSS class for theme
  const getThemeClass = useCallback((): string => {
    return isDarkMode ? 'dark' : 'light'
  }, [isDarkMode])
  
  // Get color value from theme
  const getThemeColor = useCallback((colorKey: keyof ThemeColors): string => {
    return theme.colors[colorKey]
  }, [theme.colors])
  
  // Apply theme color to element
  const applyThemeToElement = useCallback((element: HTMLElement, colorKey: keyof ThemeColors, property: string) => {
    element.style.setProperty(property, theme.colors[colorKey])
  }, [theme.colors])
  
  // Listen for system preference changes
  useEffect(() => {
    if (typeof window === 'undefined') return
    
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (e: MediaQueryListEvent) => setSystemIsDark(e.matches)
    
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])
  
  // Apply theme to document
  useEffect(() => {
    if (typeof document === 'undefined') return
    
    const root = document.documentElement
    if (isDarkMode) {
      root.classList.add('dark')
      root.classList.remove('light')
    } else {
      root.classList.add('light')
      root.classList.remove('dark')
    }
    
    // Apply theme colors as CSS variables
    Object.entries(theme.colors).forEach(([key, value]) => {
      root.style.setProperty(`--color-${key}`, value)
    })
  }, [isDarkMode, theme.colors])
  
  return {
    // Theme state
    theme,
    isDarkMode,
    
    // Theme actions
    setThemeMode: updateThemeMode,
    toggleTheme,
    
    // Theme utilities
    getThemeClass,
    getThemeColor,
    applyThemeToElement
  }
}