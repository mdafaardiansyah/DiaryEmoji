import React, { forwardRef } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../utils'

const skeletonVariants = cva(
  'animate-pulse rounded-md bg-gray-200 dark:bg-dark-bg-secondary',
  {
    variants: {
      variant: {
        default: '',
        text: 'h-4',
        avatar: 'rounded-full',
        button: 'h-10',
        card: 'h-32',
      },
      size: {
        sm: 'h-3',
        default: 'h-4',
        lg: 'h-6',
        xl: 'h-8',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

export interface SkeletonProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof skeletonVariants> {
  width?: string | number
  height?: string | number
}

const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(
  ({ className, variant, size, width, height, style, ...props }, ref) => {
    const inlineStyles = {
      ...style,
      ...(width && { width }),
      ...(height && { height }),
    }

    return (
      <div
        ref={ref}
        className={cn(skeletonVariants({ variant, size }), className)}
        style={inlineStyles}
        {...props}
      />
    )
  }
)
Skeleton.displayName = 'Skeleton'

// Predefined skeleton components for common use cases
const SkeletonText = forwardRef<HTMLDivElement, Omit<SkeletonProps, 'variant'>>(
  ({ className, ...props }, ref) => (
    <Skeleton
      ref={ref}
      variant="text"
      className={cn('w-full', className)}
      {...props}
    />
  )
)
SkeletonText.displayName = 'SkeletonText'

const SkeletonAvatar = forwardRef<HTMLDivElement, Omit<SkeletonProps, 'variant'>>(
  ({ className, ...props }, ref) => (
    <Skeleton
      ref={ref}
      variant="avatar"
      className={cn('h-10 w-10', className)}
      {...props}
    />
  )
)
SkeletonAvatar.displayName = 'SkeletonAvatar'

const SkeletonButton = forwardRef<HTMLDivElement, Omit<SkeletonProps, 'variant'>>(
  ({ className, ...props }, ref) => (
    <Skeleton
      ref={ref}
      variant="button"
      className={cn('w-20', className)}
      {...props}
    />
  )
)
SkeletonButton.displayName = 'SkeletonButton'

const SkeletonCard = forwardRef<HTMLDivElement, Omit<SkeletonProps, 'variant'>>(
  ({ className, ...props }, ref) => (
    <Skeleton
      ref={ref}
      variant="card"
      className={cn('w-full', className)}
      {...props}
    />
  )
)
SkeletonCard.displayName = 'SkeletonCard'

export {
  Skeleton,
  SkeletonText,
  SkeletonAvatar,
  SkeletonButton,
  SkeletonCard,
  skeletonVariants,
}