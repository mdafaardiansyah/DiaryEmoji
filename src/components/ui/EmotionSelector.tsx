import React from 'react'
import { EmotionType } from '../../types'
import { getEmotionConfig, EMOTION_LIST } from '../../constants/emotions'

interface EmotionSelectorProps {
  selectedEmotion?: EmotionType
  onEmotionSelect: (emotion: EmotionType) => void
  className?: string
  size?: 'sm' | 'md' | 'lg'
  showLabels?: boolean
  disabled?: boolean
  'aria-label'?: string
  'aria-describedby'?: string
}

/**
 * Reusable emotion selector component with grid layout and hover tooltips
 */
const EmotionSelector: React.FC<EmotionSelectorProps> = ({
  selectedEmotion,
  onEmotionSelect,
  className = '',
  size = 'md',
  showLabels = false,
  disabled = false,
  'aria-label': ariaLabel = 'Select your current emotion',
  'aria-describedby': ariaDescribedBy
}) => {
  const handleKeyDown = (event: React.KeyboardEvent, emotion: EmotionType) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (!disabled) {
        onEmotionSelect(emotion)
      }
    }
  }
  const sizeClasses = {
    sm: 'p-2 text-xl min-h-[60px]',
    md: 'p-3 sm:p-4 text-2xl sm:text-3xl min-h-[80px]',
    lg: 'p-4 sm:p-6 text-3xl sm:text-4xl min-h-[100px]'
  }

  const gridClasses = {
    sm: 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2',
    md: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4',
    lg: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6'
  }

  return (
    <div 
      className={`grid ${gridClasses[size]} max-w-6xl mx-auto ${className}`}
      role="radiogroup"
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
    >
      {EMOTION_LIST.map((emotion) => {
        const config = getEmotionConfig(emotion)
        const isSelected = selectedEmotion === emotion
        
        return (
          <div key={emotion} className="relative group">
            <button
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={`${config.label} emotion`}
              onClick={() => !disabled && onEmotionSelect(emotion)}
              onKeyDown={(e) => handleKeyDown(e, emotion)}
              disabled={disabled}
              className={`w-full ${sizeClasses[size]} rounded-xl border-2 transition-all transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-[#E9C46A] dark:focus:ring-dark-accent-primary focus:ring-offset-2 flex flex-col items-center justify-center ${
                isSelected
                  ? 'border-[#E9C46A] dark:border-dark-accent-primary bg-[#E9C46A]/10 dark:bg-dark-accent-primary/10 shadow-lg'
                  : 'border-gray-200 dark:border-dark-border bg-white/50 dark:bg-dark-bg-tertiary/50 hover:border-gray-300 dark:hover:border-dark-border-focus'
              } ${
                disabled ? 'opacity-50 cursor-not-allowed transform-none' : ''
              }`}
            >
              <span className="block" aria-hidden="true">{config.icon}</span>
              {showLabels && (
                <span className="text-xs mt-1 text-gray-600 dark:text-dark-text-secondary">
                  {config.label}
                </span>
              )}
            </button>
            
            {/* Tooltip */}
            {!showLabels && (
              <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 text-sm font-medium rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-10">
                {config.label}
                <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900 dark:border-t-gray-100"></div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export default EmotionSelector