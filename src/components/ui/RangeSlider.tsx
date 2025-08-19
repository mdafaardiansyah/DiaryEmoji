import React, { useMemo } from 'react'
import { INTENSITY_RANGE } from '../../constants/validationConstants'

interface RangeSliderProps {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  label?: string
  showValue?: boolean
  showLabels?: boolean
  minLabel?: string
  maxLabel?: string
  className?: string
  disabled?: boolean
  color?: string
  'aria-label'?: string
  'aria-describedby'?: string
}

/**
 * Reusable range slider component with customizable styling and labels
 */
const RangeSlider: React.FC<RangeSliderProps> = ({
  value,
  onChange,
  min = INTENSITY_RANGE.min,
  max = INTENSITY_RANGE.max,
  step = 1,
  label,
  showValue = true,
  showLabels = true,
  minLabel = 'Low',
  maxLabel = 'High',
  className = '',
  disabled = false,
  color = '#E9C46A',
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy
}) => {
  const sliderId = React.useId()
  const labelId = label ? `${sliderId}-label` : undefined
  const percentage = ((value - min) / (max - min)) * 100
  
  // Memoized styles for performance
  const sliderStyles = useMemo(() => ({
    background: `linear-gradient(to right, ${color} 0%, ${color} ${percentage}%, #e5e7eb ${percentage}%, #e5e7eb 100%)`,
    height: '8px',
    borderRadius: '8px',
    outline: 'none',
    WebkitAppearance: 'none' as const,
    MozAppearance: 'none' as const,
    appearance: 'none' as const,
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.5 : 1,
    transition: 'all 0.3s ease'
  }), [color, percentage, disabled])

  // CSS-in-JS styles for webkit and moz thumb styling
  const thumbStyles = useMemo(() => {
    const baseThumbStyle = {
      width: '20px',
      height: '20px',
      borderRadius: '50%',
      background: color,
      cursor: disabled ? 'not-allowed' : 'pointer',
      border: '2px solid white',
      boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
      transition: 'all 0.2s ease'
    }

    return {
      WebkitSliderThumb: {
        WebkitAppearance: 'none' as const,
        ...baseThumbStyle
      },
      MozRangeThumb: {
        MozAppearance: 'none' as const,
        ...baseThumbStyle,
        border: 'none', // Firefox handles border differently
        outline: '2px solid white'
      }
    }
  }, [color, disabled])

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Label with value */}
      {label && (
        <label 
          id={labelId}
          htmlFor={sliderId}
          className="block text-sm font-medium text-gray-700 dark:text-dark-text-primary transition-colors duration-300"
        >
          {label}{showValue && `: ${value}/${max}`}
        </label>
      )}
      
      {/* Slider */}
      <div className="relative">
        <input
          id={sliderId}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseInt(e.target.value))}
          disabled={disabled}
          aria-label={ariaLabel || label || `Range slider from ${min} to ${max}`}
          aria-labelledby={labelId}
          aria-describedby={ariaDescribedBy}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          aria-valuetext={`${value} out of ${max}`}
          className={`w-full focus:outline-none focus:ring-2 focus:ring-[#E9C46A] dark:focus:ring-dark-accent-primary focus:ring-offset-2 transition-all duration-300 ${
            disabled ? 'cursor-not-allowed' : 'cursor-pointer'
          }`}
          style={{
            ...sliderStyles,
            // Dark mode support using CSS custom properties
            filter: 'var(--tw-brightness, 1) var(--tw-contrast, 1) var(--tw-hue-rotate, 0deg) var(--tw-saturate, 1)'
          }}
          onMouseDown={(e) => {
            // Add focus ring on interaction
            e.currentTarget.style.boxShadow = `0 0 0 2px ${color}40`
          }}
          onMouseUp={(e) => {
            // Remove focus ring
            e.currentTarget.style.boxShadow = 'none'
          }}
          onBlur={(e) => {
            // Remove focus ring on blur
            e.currentTarget.style.boxShadow = 'none'
          }}
        />
        
        {/* Invisible style element for cross-browser thumb styling */}
        <style
          dangerouslySetInnerHTML={{
            __html: `
              #${sliderId}::-webkit-slider-thumb {
                -webkit-appearance: none;
                width: 20px;
                height: 20px;
                border-radius: 50%;
                background: ${color};
                cursor: ${disabled ? 'not-allowed' : 'pointer'};
                border: 2px solid white;
                box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
                transition: all 0.2s ease;
              }
              
              #${sliderId}::-webkit-slider-thumb:hover {
                transform: scale(1.1);
                box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
              }
              
              #${sliderId}::-moz-range-thumb {
                width: 20px;
                height: 20px;
                border-radius: 50%;
                background: ${color};
                cursor: ${disabled ? 'not-allowed' : 'pointer'};
                border: none;
                outline: 2px solid white;
                box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
                -moz-appearance: none;
                transition: all 0.2s ease;
              }
              
              #${sliderId}::-moz-range-thumb:hover {
                transform: scale(1.1);
                box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
              }
              
              @media (prefers-color-scheme: dark) {
                #${sliderId} {
                  background: linear-gradient(to right, #E9C46A 0%, #E9C46A ${percentage}%, #374151 ${percentage}%, #374151 100%) !important;
                }
                
                #${sliderId}::-webkit-slider-thumb {
                  border-color: #1f2937;
                }
                
                #${sliderId}::-moz-range-thumb {
                  outline-color: #1f2937;
                }
              }
            `
          }}
        />
      </div>
      
      {/* Min/Max Labels */}
      {showLabels && (
        <div className="flex justify-between text-sm text-gray-600 dark:text-dark-text-tertiary transition-colors duration-300">
          <span>{minLabel}</span>
          <span>{maxLabel}</span>
        </div>
      )}
    </div>
  )
}

export default RangeSlider