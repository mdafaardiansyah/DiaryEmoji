# Mood Journal Design System

A comprehensive design system for the Mood Journal application, providing consistent UI components, design tokens, and theming capabilities.

## Overview

This design system includes:
- **Design Tokens**: Centralized design values (colors, typography, spacing, etc.)
- **Theme System**: Light/dark mode support with system preference detection
- **UI Components**: Reusable, accessible components built with Tailwind CSS
- **Consistent Patterns**: Standardized design patterns across the application

## Design Tokens

### Colors

#### Primary Palette
- **Primary**: `#E9C46A` - Main accent color for the mood journal theme
- **Neutral**: Gray scale from 50-900 for text and backgrounds
- **Semantic**: Success (green), Warning (yellow), Error (red), Info (blue)

#### Emotion Colors
Special color palette for mood tracking:
- Joy: `#FFD93D`
- Sadness: `#6BB6FF`
- Anger: `#FF6B6B`
- Fear: `#9B59B6`
- And more...

### Typography

- **Sans Serif**: Inter (body text)
- **Serif**: Crimson Pro (headings)
- **Monospace**: JetBrains Mono (code)

### Spacing Scale

Consistent spacing using a 4px base unit:
- `1` = 4px
- `2` = 8px
- `4` = 16px
- `6` = 24px
- `8` = 32px

## Theme System

### Usage

```typescript
import { applyTheme, getTheme, ThemeMode } from '../design/theme'

// Apply a theme
applyTheme('dark')
applyTheme('light')
applyTheme('system') // Follows system preference

// Get theme object
const currentTheme = getTheme('dark')
```

### Features

- **System Preference Detection**: Automatically detects user's preferred color scheme
- **CSS Custom Properties**: Generates CSS variables for easy styling
- **Tailwind Integration**: Works seamlessly with Tailwind's dark mode
- **Theme Switching**: Runtime theme switching with persistence

## UI Components

### Button

```tsx
import { Button } from '../components/ui'

<Button variant="default" size="lg">
  Primary Action
</Button>

<Button variant="outline" size="sm">
  Secondary Action
</Button>
```

**Variants**: `default`, `destructive`, `outline`, `secondary`, `ghost`, `link`
**Sizes**: `sm`, `default`, `lg`, `icon`

### Input

```tsx
import { Input } from '../components/ui'

<Input
  label="Email"
  placeholder="Enter your email"
  error="Invalid email format"
  variant="error"
/>
```

**Features**: Label support, error states, helper text, consistent styling

### Card

```tsx
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui'

<Card variant="elevated">
  <CardHeader>
    <CardTitle>Card Title</CardTitle>
  </CardHeader>
  <CardContent>
    Card content goes here
  </CardContent>
</Card>
```

**Variants**: `default`, `elevated`, `outlined`
**Padding**: `none`, `sm`, `default`, `lg`

### Modal

```tsx
import { Modal } from '../components/ui'

<Modal
  isOpen={isOpen}
  onClose={handleClose}
  title="Modal Title"
  size="lg"
>
  Modal content
</Modal>
```

**Features**: Overlay click to close, escape key support, focus management, portal rendering

### Badge

```tsx
import { Badge } from '../components/ui'

<Badge variant="success">Active</Badge>
<Badge variant="warning">Pending</Badge>
<Badge variant="destructive">Error</Badge>
```

**Variants**: `default`, `secondary`, `destructive`, `success`, `warning`, `outline`

### Skeleton

```tsx
import { Skeleton, SkeletonText, SkeletonCard } from '../components/ui'

<SkeletonCard />
<SkeletonText width="60%" />
<Skeleton width={200} height={100} />
```

**Predefined Components**: `SkeletonText`, `SkeletonAvatar`, `SkeletonButton`, `SkeletonCard`

## Design Principles

### Accessibility
- All components follow WCAG 2.1 AA guidelines
- Proper ARIA labels and roles
- Keyboard navigation support
- Focus management
- Color contrast compliance

### Consistency
- Unified color palette across all components
- Consistent spacing and typography scales
- Standardized component APIs
- Predictable behavior patterns

### Performance
- Components are optimized with React.memo
- Minimal bundle impact
- Efficient re-rendering patterns
- Tree-shakeable exports

### Flexibility
- Variant-based component system
- Customizable through props
- CSS custom properties for theming
- Extensible design tokens

## Usage Guidelines

### Importing Components

```typescript
// Import individual components
import { Button, Input, Card } from '../components/ui'

// Import design tokens
import { colors, typography, spacing } from '../design/tokens'

// Import theme utilities
import { applyTheme, getTheme } from '../design/theme'
```

### Custom Styling

```tsx
// Using className prop for additional styling
<Button className="w-full mt-4" variant="default">
  Full Width Button
</Button>

// Using design tokens in custom components
const customStyles = {
  backgroundColor: colors.primary[500],
  padding: spacing[4],
  borderRadius: borderRadius.lg,
}
```

### Theme Integration

```tsx
// Component that responds to theme changes
const ThemedComponent = () => {
  const [theme, setTheme] = useState<ThemeMode>('system')
  
  useEffect(() => {
    applyTheme(theme)
  }, [theme])
  
  return (
    <div className="bg-white dark:bg-dark-bg-primary">
      <Button onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
        Toggle Theme
      </Button>
    </div>
  )
}
```

## File Structure

```
src/
├── design/
│   ├── tokens.ts          # Design tokens (colors, typography, spacing)
│   ├── theme.ts           # Theme configuration and utilities
│   └── README.md          # This documentation
├── components/
│   └── ui/
│       ├── Button.tsx     # Button component
│       ├── Input.tsx      # Input component
│       ├── Card.tsx       # Card components
│       ├── Modal.tsx      # Modal component
│       ├── Badge.tsx      # Badge component
│       ├── Skeleton.tsx   # Skeleton components
│       └── index.ts       # Component exports
└── utils/
    └── index.ts           # Utility functions (including cn)
```

## Contributing

When adding new components or modifying existing ones:

1. Follow the established patterns and APIs
2. Use design tokens for consistent styling
3. Include proper TypeScript types
4. Add accessibility features
5. Test in both light and dark themes
6. Update this documentation

## Migration Guide

To migrate existing components to use the design system:

1. Replace custom buttons with `<Button>` component
2. Use `<Input>` for form fields
3. Wrap content in `<Card>` components
4. Replace custom modals with `<Modal>`
5. Use design tokens instead of hardcoded values
6. Apply theme classes for dark mode support