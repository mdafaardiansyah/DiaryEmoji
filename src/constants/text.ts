// Text Constants for UI labels, messages, and content

// Navigation & Menu Labels
export const NAVIGATION = {
  home: 'Home',
  newEntry: 'New Entry',
  history: 'History',
  trends: 'Trends',
  settings: 'Settings',
  profile: 'Profile',
  helpSupport: 'Help & Support',
  notifications: 'Notifications'
} as const;

// Button Labels
export const BUTTONS = {
  save: 'Save',
  cancel: 'Cancel',
  delete: 'Delete',
  edit: 'Edit',
  update: 'Update',
  create: 'Create',
  submit: 'Submit',
  close: 'Close',
  back: 'Back',
  next: 'Next',
  previous: 'Previous',
  confirm: 'Confirm',
  retry: 'Retry',
  refresh: 'Refresh',
  export: 'Export',
  import: 'Import',
  upload: 'Upload',
  download: 'Download',
  view: 'View',
  readMore: 'Read More →',
  showMore: 'Show More',
  showLess: 'Show Less'
} as const;

// Form Labels
export const FORM_LABELS = {
  email: 'Email',
  password: 'Password',
  confirmPassword: 'Confirm Password',
  currentPassword: 'Current Password',
  newPassword: 'New Password',
  displayName: 'Display Name',
  bio: 'Bio',
  notes: 'Notes',
  intensity: 'Intensity',
  emotion: 'Emotion',
  date: 'Date',
  time: 'Time',
  tags: 'Tags',
  attachments: 'Attachments',
  subject: 'Subject',
  message: 'Message',
  category: 'Category',
  priority: 'Priority'
} as const;

// Settings Section Labels
export const SETTINGS_SECTIONS = {
  privacy: 'Privacy Controls',
  security: 'Security Settings',
  dataManagement: 'Data Management',
  compliance: 'Compliance & Legal',
  general: 'General Settings',
  notifications: 'Notification Preferences',
  appearance: 'Appearance',
  account: 'Account Settings'
} as const;

// Privacy Settings
export const PRIVACY_LABELS = {
  dataVisibility: 'Data Visibility',
  activityTracking: 'Activity Tracking',
  analyticsOptIn: 'Analytics Participation',
  thirdPartySharing: 'Third-party Data Sharing',
  locationTracking: 'Location Tracking',
  profileVisibility: 'Profile Visibility'
} as const;

// Security Settings
export const SECURITY_LABELS = {
  twoFactorAuth: 'Two-Factor Authentication',
  sessionTimeout: 'Session Timeout',
  loginNotifications: 'Login Notifications',
  passwordChange: 'Change Password',
  activeSessions: 'Active Sessions',
  loginHistory: 'Login History',
  securityAlerts: 'Security Alerts'
} as const;

// Data Management
export const DATA_LABELS = {
  exportData: 'Export Data',
  importData: 'Import Data',
  deleteAccount: 'Delete Account',
  dataRetention: 'Data Retention',
  selectiveDelete: 'Selective Delete',
  backupSettings: 'Backup Settings'
} as const;

// Help & Support Content
export const HELP_CONTENT = {
  tabs: {
    faq: 'FAQ',
    contact: 'Contact Support',
    knowledgeBase: 'Knowledge Base',
    troubleshooting: 'Troubleshooting',
    feedback: 'Feedback'
  },
  faq: {
    title: 'Frequently Asked Questions',
    searchPlaceholder: 'Search FAQs...'
  },
  contact: {
    title: 'Contact Support',
    description: 'Need help? We\'re here for you! Choose your preferred contact method below.',
    email: {
      title: 'Email Support',
      description: 'Get detailed help via email',
      address: 'support@moodjournal.app',
      responseTime: 'Response within 24 hours'
    },
    form: {
      title: 'Support Form',
      description: 'Send us a message directly',
      placeholder: 'Describe your issue or question...'
    },
    phone: {
      title: 'Phone Support',
      description: 'Speak with our support team',
      number: '+1 (555) 123-4567',
      hours: 'Mon-Fri, 9 AM - 5 PM EST'
    }
  },
  knowledgeBase: {
    title: 'Knowledge Base',
    searchPlaceholder: 'Search articles...'
  },
  troubleshooting: {
    title: 'Troubleshooting Guide',
    searchPlaceholder: 'Search troubleshooting guides...'
  },
  feedback: {
    title: 'Send Feedback',
    description: 'Help us improve by sharing your thoughts and suggestions.',
    placeholder: 'Share your feedback, suggestions, or report bugs...'
  }
} as const;

// Troubleshooting Guides
export const TROUBLESHOOTING_GUIDES = {
  loginIssues: {
    title: 'Login Issues',
    issue: 'Cannot log in to your account',
    steps: [
      'Check your email and password are correct',
      'Ensure Caps Lock is not enabled',
      'Try resetting your password',
      'Clear your browser cache and cookies',
      'Disable browser extensions temporarily',
      'Try using an incognito/private browsing window',
      'If the problem persists, contact support'
    ]
  },
  savingEntries: {
    title: 'Cannot Save Mood Entries',
    issue: 'Mood entries are not being saved or disappearing',
    steps: [
      'Ensure you have a stable internet connection',
      'Check if you\'re still logged in',
      'Try refreshing the page',
      'Clear your browser cache',
      'Disable ad blockers temporarily',
      'Try using a different browser',
      'Contact support if entries continue to disappear'
    ]
  },
  loadingProblems: {
    title: 'App Loading Problems',
    issue: 'The application is slow to load or not loading at all',
    steps: [
      'Check your internet connection speed',
      'Try refreshing the page (Ctrl+F5 or Cmd+Shift+R)',
      'Clear your browser cache and cookies',
      'Disable browser extensions',
      'Try a different browser',
      'Check if the issue persists on mobile',
      'Contact support if problems continue'
    ]
  }
} as const;

// FAQ Content
export const FAQ_CONTENT = [
  {
    id: '1',
    question: 'How do I create my first mood entry?',
    answer: 'Click on "New Entry" in the navigation menu, select your current emotion, rate its intensity from 1-10, and optionally add notes or attachments. Click "Save Entry" when you\'re done.',
    category: 'Getting Started'
  },
  {
    id: '2',
    question: 'Can I edit or delete my mood entries?',
    answer: 'Yes! Go to the "History" page, find the entry you want to modify, and click the edit or delete button. You can update any part of your entry including the emotion, intensity, and notes.',
    category: 'Managing Entries'
  },
  {
    id: '3',
    question: 'How do I view my mood trends and analytics?',
    answer: 'Visit the "Trends" page to see your mood patterns over time. You\'ll find charts showing your mood distribution, intensity trends, and other insights about your emotional well-being.',
    category: 'Analytics'
  },
  {
    id: '4',
    question: 'Is my data private and secure?',
    answer: 'Absolutely! Your mood data is encrypted and stored securely. Only you can access your entries. We never share your personal information with third parties without your explicit consent.',
    category: 'Privacy & Security'
  },
  {
    id: '5',
    question: 'Can I export my mood data?',
    answer: 'Yes, you can export your data in CSV or JSON format from the Settings page. This allows you to backup your entries or analyze them in other tools.',
    category: 'Data Management'
  }
] as const;

// Knowledge Base Articles
export const KNOWLEDGE_BASE_ARTICLES = [
  {
    id: '1',
    title: 'Understanding Mood Tracking',
    excerpt: 'Learn the basics of mood tracking and how it can benefit your mental health.',
    category: 'Getting Started',
    readTime: '3 min read'
  },
  {
    id: '2',
    title: 'Setting Up Two-Factor Authentication',
    excerpt: 'Secure your account with an extra layer of protection.',
    category: 'Security',
    readTime: '5 min read'
  },
  {
    id: '3',
    title: 'Interpreting Your Mood Charts',
    excerpt: 'Make sense of your emotional patterns and trends.',
    category: 'Analytics',
    readTime: '4 min read'
  }
] as const;

// Status Messages
export const STATUS_MESSAGES = {
  loading: 'Loading...',
  saving: 'Saving...',
  updating: 'Updating...',
  deleting: 'Deleting...',
  uploading: 'Uploading...',
  processing: 'Processing...',
  connecting: 'Connecting...',
  syncing: 'Syncing...',
  noData: 'No data available',
  noEntries: 'No mood entries found',
  noResults: 'No results found',
  offline: 'You are currently offline',
  reconnecting: 'Reconnecting...'
} as const;

// Confirmation Messages
export const CONFIRMATIONS = {
  deleteEntry: 'Are you sure you want to delete this mood entry? This action cannot be undone.',
  deleteAccount: 'Are you sure you want to delete your account? This will permanently remove all your data and cannot be undone.',
  importData: (count: number) => `This will import ${count} mood entries from CSV. Continue?`,
  exportData: 'Export all your mood data? This may take a few moments.',
  resetSettings: 'Reset all settings to default values?',
  clearData: 'Clear all mood entries? This action cannot be undone.',
  logout: 'Are you sure you want to log out?'
} as const;

// Placeholder Text
export const PLACEHOLDERS = {
  search: 'Search...',
  searchEntries: 'Search your mood entries...',
  searchFAQ: 'Search FAQs...',
  notes: 'How are you feeling? What happened today?',
  feedback: 'Share your feedback, suggestions, or report bugs...',
  supportMessage: 'Describe your issue or question...',
  email: 'Enter your email address',
  displayName: 'Enter your display name',
  bio: 'Tell us about yourself...'
} as const;

// Aggregate TEXT constant for backward compatibility
export const TEXT = {
  NAVIGATION,
  BUTTONS,
  FORM_LABELS,
  SETTINGS_SECTIONS,
  PRIVACY_LABELS,
  SECURITY_LABELS,
  DATA_LABELS,
  HELP_CONTENT,
  TROUBLESHOOTING_GUIDES,
  FAQ_CONTENT,
  KNOWLEDGE_BASE_ARTICLES,
  STATUS_MESSAGES,
  CONFIRMATIONS,
  PLACEHOLDERS
} as const;