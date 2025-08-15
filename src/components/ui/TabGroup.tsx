import React, { useState } from 'react'

interface TabProps {
  id: string
  label: React.ReactNode
  content: React.ReactNode
  disabled?: boolean
}

interface TabGroupProps {
  tabs: TabProps[]
  defaultTabId?: string
  onChange?: (tabId: string) => void
  variant?: 'underline' | 'pills' | 'buttons'
  fullWidth?: boolean
  className?: string
  tabClassName?: string
  contentClassName?: string
  'aria-label'?: string
}

/**
 * TabGroup component for organizing content into tabs
 * Supports multiple visual variants and customization options
 */
const TabGroup: React.FC<TabGroupProps> = ({
  tabs,
  defaultTabId,
  onChange,
  variant = 'underline',
  fullWidth = false,
  className = '',
  tabClassName = '',
  contentClassName = '',
  'aria-label': ariaLabel = 'Tab navigation'
}) => {
  const [activeTabId, setActiveTabId] = useState<string>(
    defaultTabId || (tabs.length > 0 ? tabs[0].id : '')
  )
  const tabListRef = React.useRef<HTMLDivElement>(null)
  
  const handleKeyDown = (event: React.KeyboardEvent, tabId: string) => {
    const currentIndex = tabs.findIndex(tab => tab.id === tabId)
    let nextIndex = currentIndex
    
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault()
        nextIndex = currentIndex > 0 ? currentIndex - 1 : tabs.length - 1
        break
      case 'ArrowRight':
        event.preventDefault()
        nextIndex = currentIndex < tabs.length - 1 ? currentIndex + 1 : 0
        break
      case 'Home':
        event.preventDefault()
        nextIndex = 0
        break
      case 'End':
        event.preventDefault()
        nextIndex = tabs.length - 1
        break
      default:
        return
    }
    
    const nextTab = tabs[nextIndex]
    if (nextTab && !nextTab.disabled) {
      handleTabClick(nextTab.id)
      // Focus the next tab button
      const nextButton = tabListRef.current?.querySelector(`[data-tab-id="${nextTab.id}"]`) as HTMLButtonElement
      nextButton?.focus()
    }
  }

  const handleTabClick = (tabId: string) => {
    setActiveTabId(tabId)
    if (onChange) {
      onChange(tabId)
    }
  }

  const getTabStyles = (tabId: string, disabled: boolean = false): string => {
    const baseStyles = 'px-4 py-2 text-sm font-medium transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#E9C46A] dark:focus:ring-dark-accent-primary'
    const disabledStyles = 'opacity-50 cursor-not-allowed'
    
    let variantStyles = ''
    let activeStyles = ''
    
    switch (variant) {
      case 'pills':
        variantStyles = 'rounded-full'
        activeStyles = tabId === activeTabId
          ? 'bg-[#E9C46A] dark:bg-dark-accent-primary text-white dark:text-dark-text-primary'
          : 'text-gray-500 dark:text-dark-text-secondary hover:text-gray-700 dark:hover:text-dark-text-primary hover:bg-gray-100 dark:hover:bg-dark-bg-secondary'
        break
      
      case 'buttons':
        variantStyles = 'rounded-md border border-gray-300 dark:border-dark-border'
        activeStyles = tabId === activeTabId
          ? 'bg-[#E9C46A] dark:bg-dark-accent-primary text-white dark:text-dark-text-primary border-[#E9C46A] dark:border-dark-accent-primary'
          : 'bg-white dark:bg-dark-bg-primary text-gray-700 dark:text-dark-text-secondary hover:bg-gray-50 dark:hover:bg-dark-bg-secondary'
        break
      
      case 'underline':
      default:
        variantStyles = 'border-b-2'
        activeStyles = tabId === activeTabId
          ? 'border-[#E9C46A] dark:border-dark-accent-primary text-[#E9C46A] dark:text-dark-accent-primary'
          : 'border-transparent text-gray-500 dark:text-dark-text-secondary hover:text-gray-700 dark:hover:text-dark-text-primary hover:border-gray-300 dark:hover:border-dark-border'
        break
    }
    
    return `${baseStyles} ${variantStyles} ${activeStyles} ${disabled ? disabledStyles : ''} ${tabClassName}`
  }

  const activeTab = tabs.find(tab => tab.id === activeTabId)

  return (
    <div className={className}>
      <div 
        ref={tabListRef}
        className={`flex ${variant === 'underline' ? 'border-b border-gray-200 dark:border-dark-border' : ''} ${fullWidth ? 'w-full' : ''}`}
        role="tablist"
        aria-label={ariaLabel}
      >
        {tabs.map(tab => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTabId === tab.id}
            aria-controls={`tabpanel-${tab.id}`}
            data-tab-id={tab.id}
            tabIndex={activeTabId === tab.id ? 0 : -1}
            onClick={() => !tab.disabled && handleTabClick(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, tab.id)}
            disabled={tab.disabled}
            className={`${getTabStyles(tab.id, tab.disabled)} ${fullWidth ? 'flex-1 text-center' : ''}`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      
      <div 
        className={`mt-4 ${contentClassName}`} 
        id={`tabpanel-${activeTabId}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTabId}`}
        tabIndex={0}
      >
        {activeTab?.content}
      </div>
    </div>
  )
}

export default TabGroup