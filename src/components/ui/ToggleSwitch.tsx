import React from 'react'

interface ToggleSwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label?: string
  description?: string
  disabled?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
  labelPosition?: 'left' | 'right'
  color?: string
  'aria-label'?: string
  'aria-describedby'?: string
}

/**
 * Reusable toggle switch component with customizable styling and labels
 */
const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  size = 'md',
  className = '',
  labelPosition = 'right',
  color = '#E9C46A',
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy
}) => {
  const switchId = React.useId()
  const labelId = label ? `${switchId}-label` : undefined
  const descriptionId = description ? `${switchId}-description` : undefined
  
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (!disabled) {
        onChange(!checked)
      }
    }
  }
  const sizeClasses = {
    sm: {
      switch: 'w-8 h-4',
      circle: 'w-3 h-3',
      translate: 'translate-x-4',
      text: 'text-sm'
    },
    md: {
      switch: 'w-11 h-6',
      circle: 'w-5 h-5',
      translate: 'translate-x-5',
      text: 'text-base'
    },
    lg: {
      switch: 'w-14 h-7',
      circle: 'w-6 h-6',
      translate: 'translate-x-7',
      text: 'text-lg'
    }
  }

  const handleClick = () => {
    if (!disabled) {
      onChange(!checked)
    }
  }

  const renderToggle = () => (
    <button
      id={switchId}
      type="button"
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={`relative inline-flex flex-shrink-0 ${sizeClasses[size].switch} border-2 border-transparent rounded-full cursor-pointer transition-colors ease-in-out duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-${color} ${
        checked 
          ? 'bg-[#E9C46A] dark:bg-dark-accent-primary' 
          : 'bg-gray-200 dark:bg-dark-bg-tertiary'
      } ${
        disabled ? 'opacity-50 cursor-not-allowed' : ''
      }`}
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel || label}
      aria-labelledby={labelId}
      aria-describedby={ariaDescribedBy}
      disabled={disabled}
    >
      <span className="sr-only">{label || 'Toggle'}</span>
      <span 
        aria-hidden="true"
        className={`pointer-events-none inline-block ${sizeClasses[size].circle} rounded-full bg-white dark:bg-dark-text-primary shadow transform ring-0 transition ease-in-out duration-200 ${
          checked ? sizeClasses[size].translate : 'translate-x-0'
        }`} 
      />
    </button>
  )

  if (!label && !description) {
    return renderToggle()
  }

  return (
    <div className={`flex items-center ${labelPosition === 'left' ? 'flex-row-reverse justify-end' : 'justify-between'} ${className}`}>
      <div className={labelPosition === 'left' ? 'mr-3' : 'ml-3'}>
        {label && (
          <label 
            id={labelId}
            className={`font-medium text-gray-700 dark:text-dark-text-primary ${sizeClasses[size].text} ${disabled ? 'opacity-50' : ''}`}
          >
            {label}
          </label>
        )}
        {description && (
          <p 
            id={descriptionId}
            className={`text-gray-500 dark:text-dark-text-tertiary ${size === 'sm' ? 'text-xs' : 'text-sm'} ${disabled ? 'opacity-50' : ''}`}
          >
            {description}
          </p>
        )}
      </div>
      {renderToggle()}
    </div>
  )
}

export default ToggleSwitch