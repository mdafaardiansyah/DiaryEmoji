import type { MoodEntry, MediaAttachment, EmotionType, MoodIntensity, MediaType } from '../../types';
import { addDays, subDays, format } from 'date-fns';

// Emotion types for testing
const EMOTION_TYPES: EmotionType[] = [
  'happy', 'sad', 'angry', 'anxious', 'excited', 
  'calm', 'frustrated', 'peaceful', 'overwhelmed', 'grateful'
];

// Common tags for testing
const COMMON_TAGS = [
  'work', 'family', 'friends', 'health', 'exercise',
  'sleep', 'food', 'weather', 'achievement', 'stress',
  'relaxation', 'social', 'hobby', 'travel', 'learning'
];

// Sample notes for different emotions
const SAMPLE_NOTES = {
  happy: [
    'Had a great day with friends!',
    'Accomplished all my goals today',
    'Beautiful weather made me smile',
    'Received wonderful news'
  ],
  sad: [
    'Feeling down today',
    'Missing someone special',
    'Disappointed about the outcome',
    'Rainy day blues'
  ],
  anxious: [
    'Worried about upcoming presentation',
    'Feeling overwhelmed with tasks',
    'Nervous about the interview',
    'Can\'t stop thinking about tomorrow'
  ],
  angry: [
    'Frustrated with the situation',
    'Traffic was terrible today',
    'Disagreement with colleague',
    'Things didn\'t go as planned'
  ],
  excited: [
    'Can\'t wait for the weekend!',
    'Starting a new project',
    'Planning an amazing trip',
    'Great opportunities ahead'
  ]
};

// Factory class for creating test data
export class TestDataFactory {
  private static getRandomElement<T>(array: T[]): T {
    return array[Math.floor(Math.random() * array.length)];
  }

  private static getRandomElements<T>(array: T[], count: number = 2): T[] {
    const shuffled = [...array].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, Math.min(count, array.length));
  }

  static createMoodEntry(overrides: Partial<MoodEntry> = {}): MoodEntry {
    const emotionType = overrides.emotion || this.getRandomElement(EMOTION_TYPES);
    const baseDate = overrides.created_at ? new Date(overrides.created_at) : new Date();
    
    return {
      id: `mood-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      user_id: 'test-user-id',
      emotion: emotionType,
      intensity: (Math.floor(Math.random() * 10) + 1) as MoodIntensity,
      notes: this.getRandomElement(SAMPLE_NOTES[emotionType as keyof typeof SAMPLE_NOTES] || SAMPLE_NOTES.happy),
      created_at: baseDate.toISOString(),
      updated_at: baseDate.toISOString(),
      tags: this.getRandomElements(COMMON_TAGS, Math.floor(Math.random() * 3) + 1),
      media_files: [],
      ...overrides,
    };
  }

  static createMoodEntries(count: number, overrides: Partial<MoodEntry> = {}): MoodEntry[] {
    return Array.from({ length: count }, (_, index) => {
      const date = subDays(new Date(), index);
      return this.createMoodEntry({
        created_at: date.toISOString(),
        updated_at: date.toISOString(),
        media_files: [],
        ...overrides,
      });
    });
  }

  static createWeeklyMoodEntries(): MoodEntry[] {
    const entries: MoodEntry[] = [];
    for (let i = 0; i < 7; i++) {
      const date = subDays(new Date(), i);
      const dailyEntries = Math.floor(Math.random() * 3) + 1; // 1-3 entries per day
      
      for (let j = 0; j < dailyEntries; j++) {
        const entryDate = new Date(date);
        entryDate.setHours(Math.floor(Math.random() * 24));
        entryDate.setMinutes(Math.floor(Math.random() * 60));
        
        entries.push(this.createMoodEntry({
          created_at: entryDate.toISOString(),
          updated_at: entryDate.toISOString(),
        }));
      }
    }
    return entries.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  static createMonthlyMoodEntries(): MoodEntry[] {
    const entries: MoodEntry[] = [];
    const today = new Date();
    
    for (let i = 0; i < 30; i++) {
      const date = subDays(today, i);
      const hasEntry = Math.random() > 0.2; // 80% chance of having an entry
      
      if (hasEntry) {
        const dailyEntries = Math.floor(Math.random() * 2) + 1; // 1-2 entries per day
        
        for (let j = 0; j < dailyEntries; j++) {
          const entryDate = new Date(date);
          entryDate.setHours(Math.floor(Math.random() * 24));
          entryDate.setMinutes(Math.floor(Math.random() * 60));
          
          entries.push(this.createMoodEntry({
            created_at: entryDate.toISOString(),
            updated_at: entryDate.toISOString(),
          }));
        }
      }
    }
    return entries.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  static createMediaAttachment(overrides: Partial<MediaAttachment> = {}): MediaAttachment {
    const fileTypes = [
      { name: 'photo.jpg', type: 'image/jpeg', size: 2048000 },
      { name: 'audio.mp3', type: 'audio/mpeg', size: 5120000 },
      { name: 'video.mp4', type: 'video/mp4', size: 10240000 },
      { name: 'document.pdf', type: 'application/pdf', size: 1024000 },
    ];
    
    const fileType = this.getRandomElement(fileTypes);
    
    return {
      id: `media-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      entry_id: 'test-mood-entry-id',
      type: 'photo' as MediaType,
      url: `mood-media/${fileType.name}`,
      filename: fileType.name,
      size: fileType.size,
      created_at: new Date().toISOString(),
      ...overrides,
    };
  }

  static createMoodEntryWithMedia(mediaCount: number = 1): MoodEntry {
    const moodEntry = this.createMoodEntry();
    const mediaAttachments = Array.from({ length: mediaCount }, () => 
      this.createMediaAttachment({ entry_id: moodEntry.id })
    );
    
    return {
      ...moodEntry,
      media_files: mediaAttachments.map(m => m.url),
    };
  }

  // Create entries for specific testing scenarios
  static createHighIntensityEntries(count: number = 5): MoodEntry[] {
    return Array.from({ length: count }, () => 
      this.createMoodEntry({ intensity: (Math.floor(Math.random() * 3) + 8) as MoodIntensity })
    );
  }

  static createLowIntensityEntries(count: number = 5): MoodEntry[] {
    return Array.from({ length: count }, () => 
      this.createMoodEntry({ intensity: (Math.floor(Math.random() * 3) + 1) as MoodIntensity })
    );
  }

  static createEntriesForEmotion(emotion: EmotionType, count: number = 5): MoodEntry[] {
    return Array.from({ length: count }, () => 
      this.createMoodEntry({ emotion: emotion })
    );
  }

  static createEntriesForDateRange(startDate: Date, endDate: Date): MoodEntry[] {
    const entries: MoodEntry[] = [];
    const currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
      const hasEntry = Math.random() > 0.3; // 70% chance of having an entry
      
      if (hasEntry) {
        entries.push(this.createMoodEntry({
          created_at: new Date(currentDate).toISOString(),
          updated_at: new Date(currentDate).toISOString(),
        }));
      }
      
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return entries;
  }

  // Edge case data
  static createEmptyMoodEntry(): Partial<MoodEntry> {
    return {
      emotion: 'happy',
      intensity: 1,
      notes: '',
      tags: [],
      media_files: [],
    };
  }

  static createMaxLengthMoodEntry(): MoodEntry {
    return this.createMoodEntry({
      notes: 'A'.repeat(1000), // Very long notes
      tags: Array.from({ length: 20 }, (_, i) => `tag${i}`), // Many tags
    });
  }

  static createInvalidMoodEntry(): Partial<MoodEntry> {
    return {
      // Missing required fields
      notes: 'Invalid entry for testing',
    };
  }
}

// Export commonly used test data
export const mockMoodEntries = TestDataFactory.createMoodEntries(10);
export const mockWeeklyEntries = TestDataFactory.createWeeklyMoodEntries();
export const mockMonthlyEntries = TestDataFactory.createMonthlyMoodEntries();
export const mockMediaAttachment = TestDataFactory.createMediaAttachment();
export const mockMoodEntryWithMedia = TestDataFactory.createMoodEntryWithMedia(2);

// Export factory methods as standalone functions
export const createMoodEntry = TestDataFactory.createMoodEntry.bind(TestDataFactory);
export const createMediaAttachment = TestDataFactory.createMediaAttachment.bind(TestDataFactory);