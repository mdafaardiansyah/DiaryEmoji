// Constants Index - Central export for all application constants

// Re-export all constants for easy access
export * from './emotions'
export * from './app'
export * from './text'
export * from './validationConstants'

// Selective exports from ui and ui-values to avoid conflicts
export { COLORS, DARK_COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY, BREAKPOINTS } from './ui'
export { COMPONENT_SIZES, LAYOUT, VALIDATION_LIMITS, UI_STATES, COMMON_CLASSES } from './uiValues'

// Convenience exports for commonly used constants
export { EMOTION_CONFIGS, EMOTION_LIST } from './emotions'
// Rename exports to avoid conflicts
export { Z_INDEX as UI_Z_INDEX, ANIMATION as UI_ANIMATION } from './ui'
export { Z_INDEX as UI_VALUES_Z_INDEX, ANIMATION as UI_VALUES_ANIMATION } from './uiValues'
export { FILE_LIMITS, SESSION, DATA_RETENTION, PAGINATION, CHART_CONFIG, INTENSITY_SCALE, EXPORT_FORMATS, IMPORT_VALIDATION, NOTIFICATION_TYPES, MODAL_SIZES, LOADING_STATES, API_ENDPOINTS, SUCCESS_MESSAGES, VALIDATION } from './app'
export { ERROR_MESSAGES as APP_ERROR_MESSAGES } from './app'
export { NAVIGATION, BUTTONS, FORM_LABELS, SETTINGS_SECTIONS, PRIVACY_LABELS, SECURITY_LABELS, DATA_LABELS, HELP_CONTENT, TROUBLESHOOTING_GUIDES, FAQ_CONTENT } from './text'