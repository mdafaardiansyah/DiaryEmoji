import React, { useState, useEffect } from 'react'
import { X, Search, Mail, Phone, MessageSquare, Book, AlertCircle, Star, Send, ChevronDown, ChevronRight } from 'lucide-react'

import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { TEXT } from '../../constants'

interface HelpSupportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type TabType = 'faq' | 'contact' | 'knowledge' | 'troubleshooting' | 'feedback';

interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

interface KnowledgeArticle {
  id: string;
  title: string;
  content: string;
  category: string;
  readTime: string;
}

interface TroubleshootingGuide {
  id: string;
  title: string;
  issue: string;
  steps: string[];
  category: string;
}

const HelpSupportModal: React.FC<HelpSupportModalProps> = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('faq');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [expandedFAQ, setExpandedFAQ] = useState<string | null>(null);
  const [expandedGuide, setExpandedGuide] = useState<string | null>(null);
  const [feedbackRating, setFeedbackRating] = useState(0);
  const [feedbackText, setFeedbackText] = useState('');
  const [contactForm, setContactForm] = useState({
    subject: '',
    message: '',
    priority: 'medium' as 'low' | 'medium' | 'high'
  });

  // Sample FAQ data - in a real app, this would come from a database
  const faqData: FAQItem[] = [
    {
      id: '1',
      question: 'How do I track my daily mood?',
      answer: 'To track your daily mood, navigate to the "New Entry" page from the home screen. Select your current emotion from the emotion wheel, adjust the intensity level, and optionally add notes or media attachments. Your entry will be automatically saved with a timestamp.',
      category: 'Getting Started'
    },
    {
      id: '2',
      question: 'Is my mood data private and secure?',
      answer: 'Yes, your mood data is completely private and secure. We use industry-standard encryption, and all data is protected by Row Level Security (RLS) policies. Only you can access your mood entries, and we never share your personal data with third parties.',
      category: 'Privacy & Security'
    },
    {
      id: '3',
      question: 'Can I export my mood data?',
      answer: 'Yes, you can export your mood data at any time. Go to Settings > Privacy & Security > Data Management and click "Export Data". You\'ll receive a JSON file containing all your mood entries, which you can use for backup or analysis.',
      category: 'Data Management'
    },
    {
      id: '4',
      question: 'How do I view my mood trends and analytics?',
      answer: 'Visit the "Trends" page to see comprehensive analytics of your mood patterns. You\'ll find line charts showing mood over time, pie charts for emotion distribution, and word clouds from your notes. These insights help you understand your emotional patterns.',
      category: 'Features'
    },
    {
      id: '5',
      question: 'Can I add photos or voice notes to my entries?',
      answer: 'Absolutely! When creating a new mood entry, you can attach photos or record voice notes to provide more context. These media attachments are stored securely and only accessible to you.',
      category: 'Features'
    },
    {
      id: '6',
      question: 'What should I do if I forgot my password?',
      answer: 'If you forgot your password, click "Forgot Password" on the login screen. Enter your email address, and we\'ll send you a secure reset link. Follow the instructions in the email to create a new password.',
      category: 'Account Management'
    }
  ];

  // Sample Knowledge Base articles
  const knowledgeBase: KnowledgeArticle[] = [
    {
      id: '1',
      title: 'Getting Started with Mood Tracking',
      content: 'Learn the basics of effective mood tracking and how to make the most of your daily entries...',
      category: 'Getting Started',
      readTime: '3 min read'
    },
    {
      id: '2',
      title: 'Understanding Your Mood Analytics',
      content: 'Discover how to interpret your mood trends, patterns, and what they mean for your mental wellness...',
      category: 'Analytics',
      readTime: '5 min read'
    },
    {
      id: '3',
      title: 'Privacy Settings and Data Control',
      content: 'Complete guide to managing your privacy settings and controlling your personal data...',
      category: 'Privacy',
      readTime: '4 min read'
    },
    {
      id: '4',
      title: 'Using Media Attachments Effectively',
      content: 'Tips and best practices for adding photos and voice notes to enhance your mood entries...',
      category: 'Features',
      readTime: '2 min read'
    }
  ];

  // Sample Troubleshooting guides
  const troubleshootingGuides: TroubleshootingGuide[] = [
    {
      id: '1',
      title: 'App Not Loading or Crashing',
      issue: 'The app fails to load or crashes unexpectedly',
      steps: [
        'Close the app completely and restart it',
        'Check your internet connection',
        'Clear your browser cache and cookies',
        'Try using a different browser or device',
        'If the problem persists, contact support'
      ],
      category: 'Technical Issues'
    },
    {
      id: '2',
      title: 'Cannot Save Mood Entries',
      issue: 'Mood entries are not being saved or disappearing',
      steps: [
        'Ensure you have a stable internet connection',
        'Check if you\'re logged into your account',
        'Try refreshing the page and entering again',
        'Clear browser cache and try again',
        'Contact support if entries continue to disappear'
      ],
      category: 'Data Issues'
    },
    {
      id: '3',
      title: 'Media Upload Problems',
      issue: 'Photos or voice notes won\'t upload',
      steps: [
        'Check file size (max 10MB for photos, 5MB for audio)',
        'Ensure file format is supported (JPG, PNG for photos; MP3, WAV for audio)',
        'Check your internet connection speed',
        'Try uploading a different file to test',
        'Contact support if specific files consistently fail'
      ],
      category: 'Media Issues'
    }
  ];

  const tabs = [
    { id: 'faq' as TabType, label: 'FAQs', icon: MessageSquare },
    { id: 'contact' as TabType, label: 'Contact Support', icon: Mail },
    { id: 'knowledge' as TabType, label: 'Knowledge Base', icon: Book },
    { id: 'troubleshooting' as TabType, label: 'Troubleshooting', icon: AlertCircle },
    { id: 'feedback' as TabType, label: 'Feedback', icon: Star }
  ];

  const filteredFAQs = faqData.filter(faq => 
    faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
    faq.answer.toLowerCase().includes(searchQuery.toLowerCase()) ||
    faq.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredKnowledge = knowledgeBase.filter(article =>
    article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    article.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
    article.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      // In a real app, this would send to your support system
      console.log('Support ticket submitted:', {
        user: user?.email,
        subject: contactForm.subject,
        message: contactForm.message,
        priority: contactForm.priority,
        timestamp: new Date().toISOString()
      });
      
      // Reset form
      setContactForm({ subject: '', message: '', priority: 'medium' });
      alert('Support ticket submitted successfully! We\'ll get back to you within 24 hours.');
    } catch (error) {
      console.error('Error submitting support ticket:', error);
      alert('Failed to submit support ticket. Please try again or contact us directly.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      // In a real app, this would save to your feedback system
      console.log('Feedback submitted:', {
        user: user?.email,
        rating: feedbackRating,
        feedback: feedbackText,
        timestamp: new Date().toISOString()
      });
      
      // Reset form
      setFeedbackRating(0);
      setFeedbackText('');
      alert('Thank you for your feedback! It helps us improve the app.');
    } catch (error) {
      console.error('Error submitting feedback:', error);
      alert('Failed to submit feedback. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white font-['Crimson_Pro']">
            Help & Support
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            aria-label="Close help modal"
          >
            <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex overflow-x-auto border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'text-purple-600 dark:text-purple-400 border-b-2 border-purple-600 dark:border-purple-400 bg-white dark:bg-gray-800'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
                role="tab"
                aria-selected={activeTab === tab.id}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          {/* FAQ Tab */}
          {activeTab === 'faq' && (
            <div className="space-y-6">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search FAQs..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              {/* FAQ Categories */}
              <div className="space-y-4">
                {Array.from(new Set(filteredFAQs.map(faq => faq.category))).map(category => (
                  <div key={category}>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 font-['Crimson_Pro']">
                      {category}
                    </h3>
                    <div className="space-y-2">
                      {filteredFAQs.filter(faq => faq.category === category).map(faq => (
                        <div key={faq.id} className="border border-gray-200 dark:border-gray-600 rounded-lg">
                          <button
                            onClick={() => setExpandedFAQ(expandedFAQ === faq.id ? null : faq.id)}
                            className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                          >
                            <span className="font-medium text-gray-900 dark:text-white">{faq.question}</span>
                            {expandedFAQ === faq.id ? (
                              <ChevronDown className="w-4 h-4 text-gray-500" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-gray-500" />
                            )}
                          </button>
                          {expandedFAQ === faq.id && (
                            <div className="px-4 pb-4 text-gray-600 dark:text-gray-300 border-t border-gray-200 dark:border-gray-600 pt-4">
                              {faq.answer}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {filteredFAQs.length === 0 && (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  No FAQs found matching your search.
                </div>
              )}
            </div>
          )}

          {/* Contact Support Tab */}
          {activeTab === 'contact' && (
            <div className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                {/* Contact Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white font-['Crimson_Pro']">
                    Get in Touch
                  </h3>
                  
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <Mail className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">Email Support</p>
                        <p className="text-sm text-gray-600 dark:text-gray-300">support@moodjournal.app</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Response within 24 hours</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <Phone className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">Phone Support</p>
                        <p className="text-sm text-gray-600 dark:text-gray-300">+1 (555) 123-4567</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Mon-Fri, 9AM-5PM EST</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Support Ticket Form */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 font-['Crimson_Pro']">
                    Submit a Support Ticket
                  </h3>
                  
                  <form onSubmit={handleContactSubmit} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Priority
                      </label>
                      <select
                        value={contactForm.priority}
                        onChange={(e) => setContactForm(prev => ({ ...prev, priority: e.target.value as 'low' | 'medium' | 'high' }))}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      >
                        <option value="low">Low - General inquiry</option>
                        <option value="medium">Medium - Feature request</option>
                        <option value="high">High - Technical issue</option>
                      </select>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Subject
                      </label>
                      <input
                        type="text"
                        value={contactForm.subject}
                        onChange={(e) => setContactForm(prev => ({ ...prev, subject: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        placeholder="Brief description of your issue"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Message
                      </label>
                      <textarea
                        value={contactForm.message}
                        onChange={(e) => setContactForm(prev => ({ ...prev, message: e.target.value }))}
                        rows={4}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
                        placeholder="Please provide detailed information about your issue or question"
                        required
                      />
                    </div>
                    
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                    >
                      {isLoading ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      {isLoading ? 'Submitting...' : 'Submit Ticket'}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* Knowledge Base Tab */}
          {activeTab === 'knowledge' && (
            <div className="space-y-6">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search articles..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              {/* Articles Grid */}
              <div className="grid md:grid-cols-2 gap-4">
                {filteredKnowledge.map(article => (
                  <div key={article.id} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-2">
                      <span className="text-xs font-medium text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-900/30 px-2 py-1 rounded">
                        {article.category}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">{article.readTime}</span>
                    </div>
                    <h4 className="font-semibold text-gray-900 dark:text-white mb-2 font-['Crimson_Pro']">
                      {article.title}
                    </h4>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                      {article.content}
                    </p>
                    <button className="text-sm text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 font-medium">
                      Read More →
                    </button>
                  </div>
                ))}
              </div>

              {filteredKnowledge.length === 0 && (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  No articles found matching your search.
                </div>
              )}
            </div>
          )}

          {/* Troubleshooting Tab */}
          {activeTab === 'troubleshooting' && (
            <div className="space-y-6">
              <div className="text-center mb-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white font-['Crimson_Pro']">
                  Common Issues & Solutions
                </h3>
                <p className="text-gray-600 dark:text-gray-300 mt-1">
                  Find step-by-step solutions to resolve common problems
                </p>
              </div>

              <div className="space-y-4">
                {troubleshootingGuides.map(guide => (
                  <div key={guide.id} className="border border-gray-200 dark:border-gray-600 rounded-lg">
                    <button
                      onClick={() => setExpandedGuide(expandedGuide === guide.id ? null : guide.id)}
                      className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                    >
                      <div>
                        <h4 className="font-semibold text-gray-900 dark:text-white font-['Crimson_Pro']">
                          {guide.title}
                        </h4>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                          {guide.issue}
                        </p>
                      </div>
                      {expandedGuide === guide.id ? (
                        <ChevronDown className="w-4 h-4 text-gray-500" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-gray-500" />
                      )}
                    </button>
                    
                    {expandedGuide === guide.id && (
                      <div className="px-4 pb-4 border-t border-gray-200 dark:border-gray-600 pt-4">
                        <h5 className="font-medium text-gray-900 dark:text-white mb-3">Solution Steps:</h5>
                        <ol className="space-y-2">
                          {guide.steps.map((step, index) => (
                            <li key={index} className="flex items-start gap-3">
                              <span className="flex-shrink-0 w-6 h-6 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-full flex items-center justify-center text-sm font-medium">
                                {index + 1}
                              </span>
                              <span className="text-gray-600 dark:text-gray-300">{step}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Feedback Tab */}
          {activeTab === 'feedback' && (
            <div className="space-y-6">
              <div className="text-center mb-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white font-['Crimson_Pro']">
                  We Value Your Feedback
                </h3>
                <p className="text-gray-600 dark:text-gray-300 mt-1">
                  Help us improve by sharing your thoughts and suggestions
                </p>
              </div>

              <form onSubmit={handleFeedbackSubmit} className="max-w-2xl mx-auto space-y-6">
                {/* Rating */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                    How would you rate your overall experience?
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <button
                        key={rating}
                        type="button"
                        onClick={() => setFeedbackRating(rating)}
                        className={`p-1 transition-colors ${
                          rating <= feedbackRating
                            ? 'text-yellow-400'
                            : 'text-gray-300 dark:text-gray-600 hover:text-yellow-300'
                        }`}
                      >
                        <Star className="w-8 h-8 fill-current" />
                      </button>
                    ))}
                    {feedbackRating > 0 && (
                      <span className="ml-2 text-sm text-gray-600 dark:text-gray-300">
                        {feedbackRating === 1 && 'Poor'}
                        {feedbackRating === 2 && 'Fair'}
                        {feedbackRating === 3 && 'Good'}
                        {feedbackRating === 4 && 'Very Good'}
                        {feedbackRating === 5 && 'Excellent'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Feedback Text */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Tell us more about your experience
                  </label>
                  <textarea
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    rows={5}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
                    placeholder="Share your thoughts, suggestions, or report any issues you've encountered..."
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading || feedbackRating === 0}
                  className="w-full flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  {isLoading ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  {isLoading ? 'Submitting...' : 'Submit Feedback'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HelpSupportModal;