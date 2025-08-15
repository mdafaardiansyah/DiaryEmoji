import { colors, typography, spacing, borderRadius, shadows, animation } from './tokens'

/**
 * Theme Configuration
 * Provides light and dark theme configurations using design tokens
 */

export type ThemeMode = 'light' | 'dark' | 'system'

export interface Theme {
  colors: {
    background: {
      primary: string
      secondary: string
      tertiary: string
    }
    text: {
      primary: string
      secondary: string
      tertiary: string
    }
    border: {
      primary: string
      secondary: string
    }
    accent: {
      primary: string
      secondary: string
    }
    semantic: {
      success: string
      warning: string
      error: string
      info: string
    }
  }
  typography: typeof typography
  spacing: typeof spacing
  borderRadius: typeof borderRadius
  shadows: typeof shadows
  animation: typeof animation
}

// Light Theme
export const lightTheme: Theme = {
  colors: {
    background: {
      primary: '#FFFFFF',
      secondary: colors.neutral[50],
      tertiary: colors.neutral[100],
    },
    text: {
      primary: colors.neutral[900],
      secondary: colors.neutral[600],
      tertiary: colors.neutral[500],
    },
    border: {
      primary: colors.neutral[200],
      secondary: colors.neutral[300],
    },
    accent: {
      primary: colors.primary[500],
      secondary: colors.primary[400],
    },
    semantic: {
      success: colors.semantic.success[500],
      warning: colors.semantic.warning[500],
      error: colors.semantic.error[500],
      info: colors.semantic.info[500],
    },
  },
  typography,
  spacing,
  borderRadius,
  shadows,
  animation,
}

// Dark Theme
export const darkTheme: Theme = {
  colors: {
    background: {
      primary: colors.dark.bg.primary,
      secondary: colors.dark.bg.secondary,
      tertiary: colors.dark.bg.tertiary,
    },
    text: {
      primary: colors.dark.text.primary,
      secondary: colors.dark.text.secondary,
      tertiary: colors.dark.text.tertiary,
    },
    border: {
      primary: colors.dark.border,
      secondary: colors.neutral[600],
    },
    accent: {
      primary: colors.dark.accent.primary,
      secondary: colors.dark.accent.secondary,
    },
    semantic: {
      success: colors.semantic.success[500],
      warning: colors.semantic.warning[500],
      error: colors.semantic.error[500],
      info: colors.semantic.info[500],
    },
  },
  typography,
  spacing,
  borderRadius,
  shadows,
  animation,
}

// Theme utilities
export const getTheme = (mode: ThemeMode): Theme => {
  if (mode === 'system') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    return prefersDark ? darkTheme : lightTheme
  }
  return mode === 'dark' ? darkTheme : lightTheme
}

// CSS Custom Properties Generator
export const generateCSSVariables = (theme: Theme): Record<string, string> => {
  return {
    // Background colors
    '--color-bg-primary': theme.colors.background.primary,
    '--color-bg-secondary': theme.colors.background.secondary,
    '--color-bg-tertiary': theme.colors.background.tertiary,
    
    // Text colors
    '--color-text-primary': theme.colors.text.primary,
    '--color-text-secondary': theme.colors.text.secondary,
    '--color-text-tertiary': theme.colors.text.tertiary,
    
    // Border colors
    '--color-border-primary': theme.colors.border.primary,
    '--color-border-secondary': theme.colors.border.secondary,
    
    // Accent colors
    '--color-accent-primary': theme.colors.accent.primary,
    '--color-accent-secondary': theme.colors.accent.secondary,
    
    // Semantic colors
    '--color-success': theme.colors.semantic.success,
    '--color-warning': theme.colors.semantic.warning,
    '--color-error': theme.colors.semantic.error,
    '--color-info': theme.colors.semantic.info,
    
    // Typography
    '--font-family-sans': theme.typography.fontFamily.sans.join(', '),
    '--font-family-serif': theme.typography.fontFamily.serif.join(', '),
    '--font-family-mono': theme.typography.fontFamily.mono.join(', '),
    
    // Spacing (commonly used values)
    '--spacing-xs': theme.spacing[1],
    '--spacing-sm': theme.spacing[2],
    '--spacing-md': theme.spacing[4],
    '--spacing-lg': theme.spacing[6],
    '--spacing-xl': theme.spacing[8],
    
    // Border radius
    '--radius-sm': theme.borderRadius.sm,
    '--radius-md': theme.borderRadius.md,
    '--radius-lg': theme.borderRadius.lg,
    '--radius-xl': theme.borderRadius.xl,
    
    // Animation
    '--duration-fast': theme.animation.duration.fast,
    '--duration-normal': theme.animation.duration.normal,
    '--duration-slow': theme.animation.duration.slow,
    '--easing-ease-in-out': theme.animation.easing.easeInOut,
  }
}

// Apply theme to document
export const applyTheme = (mode: ThemeMode): void => {
  const theme = getTheme(mode)
  const cssVariables = generateCSSVariables(theme)
  
  // Apply CSS custom properties to document root
  Object.entries(cssVariables).forEach(([property, value]) => {
    document.documentElement.style.setProperty(property, value)
  })
  
  // Update data attribute for CSS selectors
  document.documentElement.setAttribute('data-theme', mode === 'system' ? 'system' : mode)
  
  // Update class for Tailwind dark mode
  if (mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.classList.add('dark')
  } else {
    document.documentElement.classList.remove('dark')
  }
}

// Theme detection utilities
export const getSystemTheme = (): 'light' | 'dark' => {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export const watchSystemTheme = (callback: (theme: 'light' | 'dark') => void): (() => void) => {
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
  
  const handler = (e: MediaQueryListEvent) => {
    callback(e.matches ? 'dark' : 'light')
  }
  
  mediaQuery.addEventListener('change', handler)
  
  // Return cleanup function
  return () => mediaQuery.removeEventListener('change', handler)
}