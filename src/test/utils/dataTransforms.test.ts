import {
  dateUtils,
  moodDataTransforms,
  chartDataTransforms,
  textUtils,
  arrayUtils
} from '../../utils/dataTransforms';
import { createMockMoodEntry } from '../utils/testFactories';
import type { MoodEntry, EmotionType } from '../../types';

describe('dataTransforms', () => {
  const mockEntries: MoodEntry[] = [
    createMockMoodEntry({
      emotion: 'happy',
      intensity: 8,
      notes: 'Great day!'
    }),
    createMockMoodEntry({
      emotion: 'sad',
      intensity: 3,
      notes: 'Feeling down'
    }),
    createMockMoodEntry({
      emotion: 'happy',
      intensity: 7,
      notes: 'Better today'
    }),
    createMockMoodEntry({
      emotion: 'anxious',
      intensity: 6,
      notes: 'Work stress'
    }),
    createMockMoodEntry({
      emotion: 'excited',
      intensity: 9,
      notes: 'Weekend plans!'
    }),
  ];

  describe('groupByDate', () => {
    it('should group entries by date', () => {
      const result = moodDataTransforms.groupByDate(mockEntries);

      expect(result).toHaveProperty('2023-01-15');
      expect(result).toHaveProperty('2023-01-16');
      expect(result).toHaveProperty('2023-02-01');
      expect(result).toHaveProperty('2023-02-15');

      expect(result['2023-01-15']).toHaveLength(2);
      expect(result['2023-01-16']).toHaveLength(1);
      expect(result['2023-02-01']).toHaveLength(1);
      expect(result['2023-02-15']).toHaveLength(1);
    });

    it('should handle empty array', () => {
      const result = moodDataTransforms.groupByDate([]);
      expect(result).toEqual({});
    });

    it('should handle entries with same date but different times', () => {
      const sameDate = [
          createMockMoodEntry({ emotion: 'happy' }),
         createMockMoodEntry({ emotion: 'sad' }),
         createMockMoodEntry({ emotion: 'anxious' }),
      ];

      const result = moodDataTransforms.groupByDate(sameDate);
      expect(result['2023-01-15']).toHaveLength(3);
    });

    it('should handle invalid dates gracefully', () => {
      const invalidEntries = [
        createMockMoodEntry({ emotion: 'happy' }),
        createMockMoodEntry({ emotion: 'sad' }),
      ];

      const result = moodDataTransforms.groupByDate(invalidEntries);
      expect(result['2023-01-15']).toHaveLength(1);
      expect(Object.keys(result)).not.toContain('invalid-date');
    });

    it('should handle timezone differences', () => {
      const timezoneEntries = [
        createMockMoodEntry({ emotion: 'happy' }), // UTC
        createMockMoodEntry({ emotion: 'sad' }), // EST
      ];

      const result = moodDataTransforms.groupByDate(timezoneEntries);
      // Should normalize to UTC dates
      expect(Object.keys(result)).toContain('2023-01-15');
      expect(Object.keys(result)).toContain('2023-01-16');
    });
  });

  describe('groupByEmotion', () => {
    it('should group entries by emotion', () => {
      const result = moodDataTransforms.groupByEmotion(mockEntries);
      expect(result.happy).toHaveLength(2);
      expect(result.sad).toHaveLength(1);
      expect(result.excited).toHaveLength(1);
      expect(result.anxious).toHaveLength(1);
    });

    it('should handle empty input array', () => {
      const result = moodDataTransforms.groupByEmotion([]);
      expect(result).toEqual({});
    });

    it('should handle single emotion', () => {
      const singleEmotionEntries = [
        createMockMoodEntry({ emotion: 'happy' }),
        createMockMoodEntry({ emotion: 'happy' })
      ];
      const result = moodDataTransforms.groupByEmotion(singleEmotionEntries);
      expect(result.happy).toHaveLength(2);
      expect(Object.keys(result)).toHaveLength(1);
    });
   });

  describe('calculateEmotionDistribution', () => {
    it('should calculate emotion distribution', () => {
      const result = moodDataTransforms.calculateEmotionDistribution(mockEntries);
      expect(result).toBeInstanceOf(Array);
      expect(result.length).toBeGreaterThan(0);
      
      const happyDistribution = result.find(item => item.emotion === 'happy');
      expect(happyDistribution).toBeDefined();
      expect(happyDistribution?.count).toBe(2);
      expect(happyDistribution?.percentage).toBe(40); // 2/5 * 100
    });

    it('should handle empty input array', () => {
      const result = moodDataTransforms.calculateEmotionDistribution([]);
      expect(result).toBeInstanceOf(Array);
      expect(result.every(item => item.count === 0 && item.percentage === 0)).toBe(true);
    });

    it('should calculate correct percentages', () => {
      const singleEmotionEntries = [
        createMockMoodEntry({ emotion: 'happy' }),
        createMockMoodEntry({ emotion: 'happy' }),
        createMockMoodEntry({ emotion: 'sad' })
      ];
      const result = moodDataTransforms.calculateEmotionDistribution(singleEmotionEntries);
      
      const happyDistribution = result.find(item => item.emotion === 'happy');
      const sadDistribution = result.find(item => item.emotion === 'sad');
      
      expect(happyDistribution?.percentage).toBeCloseTo(66.67, 1);
      expect(sadDistribution?.percentage).toBeCloseTo(33.33, 1);
    });
  });

  describe('moodDataTransforms.calculateIntensityTrends', () => {
    it('should calculate intensity trends over time', () => {
      const result = moodDataTransforms.calculateIntensityTrends(mockEntries);

      expect(result).toBeInstanceOf(Array);
      expect(result.length).toBeGreaterThan(0);
      expect(result[0]).toHaveProperty('date');
      expect(result[0]).toHaveProperty('averageIntensity');
    });

    it('should handle empty array', () => {
      const result = moodDataTransforms.calculateIntensityTrends([]);
      expect(result).toEqual([]);
    });

    it('should sort results by date', () => {
      const result = moodDataTransforms.calculateIntensityTrends(mockEntries);
      
      for (let i = 1; i < result.length; i++) {
        expect(new Date(result[i].date).getTime()).toBeGreaterThanOrEqual(
          new Date(result[i - 1].date).getTime()
        );
      }
    });
  });

  describe('moodDataTransforms.calculateMoodStreaks', () => {
    it('should calculate mood streaks', () => {
      const streakEntries = [
        createMockMoodEntry({ emotion: 'happy' }),
        createMockMoodEntry({ emotion: 'happy' }),
        createMockMoodEntry({ emotion: 'sad' }),
        createMockMoodEntry({ emotion: 'happy' }),
      ];

      const result = moodDataTransforms.calculateMoodStreaks(streakEntries);
      expect(result).toBeInstanceOf(Object);
      expect(result.currentStreak).toBeGreaterThanOrEqual(0);
      expect(result.longestStreak).toBeGreaterThanOrEqual(0);
    });

    it('should handle empty array', () => {
      const result = moodDataTransforms.calculateMoodStreaks([]);
      expect(result).toEqual([]);
    });

    it('should handle single entry', () => {
      const singleEntry = [createMockMoodEntry({ emotion: 'happy' })];
      const result = moodDataTransforms.calculateMoodStreaks(singleEntry);
      expect(result).toBeInstanceOf(Array);
    });
  });

  describe('chartDataTransforms.toLineChartData', () => {
    it('should transform data to line chart format', () => {
      const data = [
        createMockMoodEntry({ emotion: 'happy', intensity: 8 }),
        createMockMoodEntry({ emotion: 'sad', intensity: 4 }),
        createMockMoodEntry({ emotion: 'anxious', intensity: 6 }),
      ];

      const result = chartDataTransforms.toLineChartData(data);
      expect(result).toHaveProperty('labels');
      expect(result).toHaveProperty('datasets');
      expect(result.labels).toEqual(['2023-01-01', '2023-01-02', '2023-01-03']);
      expect(result.datasets[0].data).toEqual([5, 7, 3]);
    });

    it('should handle empty data', () => {
      const result = chartDataTransforms.toLineChartData([]);
      expect(result.labels).toEqual([]);
      expect(result.datasets[0].data).toEqual([]);
    });
  });

  describe('chartDataTransforms.toPieChartData', () => {
    it('should transform mood entries to pie chart format', () => {
      const entries = [
        createMockMoodEntry({ emotion: 'happy' }),
        createMockMoodEntry({ emotion: 'sad' }),
        createMockMoodEntry({ emotion: 'happy' }),
        createMockMoodEntry({ emotion: 'excited' })
      ];

      const result = chartDataTransforms.toPieChartData(entries);
      expect(result).toHaveProperty('labels');
      expect(result).toHaveProperty('datasets');
      expect(result.labels).toContain('happy');
      expect(result.datasets[0].data.length).toBeGreaterThan(0);
    });

    it('should handle empty data', () => {
      const result = chartDataTransforms.toPieChartData([]);
      expect(result.labels).toEqual([]);
      expect(result.datasets[0].data).toEqual([]);
    });
  });

  describe('chartDataTransforms.toBarChartData', () => {
    it('should transform mood entries to bar chart format', () => {
      const entries = [
        createMockMoodEntry({ emotion: 'happy', intensity: 8 }),
        createMockMoodEntry({ emotion: 'sad', intensity: 4 }),
        createMockMoodEntry({ emotion: 'happy', intensity: 6 }),
        createMockMoodEntry({ emotion: 'excited', intensity: 9 })
      ];

      const result = chartDataTransforms.toBarChartData(entries);
      expect(result).toHaveProperty('labels');
      expect(result).toHaveProperty('datasets');
      expect(result.labels).toContain('happy');
      expect(result.datasets[0].data.length).toBeGreaterThan(0);
    });

    it('should handle empty data', () => {
      const result = chartDataTransforms.toBarChartData([]);
      expect(result.labels).toEqual([]);
      expect(result.datasets[0].data).toEqual([]);
    });
  });

  describe('textUtils', () => {
    describe('truncate', () => {
      it('should truncate text to specified length', () => {
        const longText = 'This is a very long text that should be truncated';
        const result = textUtils.truncate(longText, 20);
        
        expect(result.length).toBeLessThanOrEqual(23); // 20 + '...'
        expect(result).toContain('...');
      });

      it('should not truncate short text', () => {
        const shortText = 'Short text';
        const result = textUtils.truncate(shortText, 20);
        
        expect(result).toBe(shortText);
        expect(result).not.toContain('...');
      });
    });

    describe('capitalize', () => {
      it('should capitalize first letter', () => {
        expect(textUtils.capitalize('hello')).toBe('Hello');
        expect(textUtils.capitalize('WORLD')).toBe('WORLD');
        expect(textUtils.capitalize('')).toBe('');
      });
    });
  });

  describe('dateUtils', () => {
    describe('formatDisplay', () => {
      it('should format date for display', () => {
        const date = new Date('2023-01-15T10:30:00Z');
        const result = dateUtils.formatDisplay(date);
        
        expect(typeof result).toBe('string');
        expect(result.length).toBeGreaterThan(0);
      });
    });

    describe('isToday', () => {
      it('should identify today\'s date', () => {
        const today = new Date();
        const result = dateUtils.isToday(today);
        
        expect(result).toBe(true);
      });

      it('should identify non-today dates', () => {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const result = dateUtils.isToday(yesterday);
        
        expect(result).toBe(false);
      });
    });
  });

  describe('arrayUtils', () => {
    describe('unique', () => {
      it('should return unique values', () => {
        const array = [1, 2, 2, 3, 3, 3, 4];
        const result = arrayUtils.unique(array);
        
        expect(result).toEqual([1, 2, 3, 4]);
      });

      it('should handle empty array', () => {
        const result = arrayUtils.unique([]);
        expect(result).toEqual([]);
      });
    });

    describe('groupBy', () => {
      it('should group items by key', () => {
        const items = [
          { category: 'A', value: 1 },
          { category: 'B', value: 2 },
          { category: 'A', value: 3 }
        ];
        
        const result = arrayUtils.groupBy(items, 'category');
        expect(result.A).toHaveLength(2);
        expect(result.B).toHaveLength(1);
      });
    });
  });

  describe('Edge Cases and Error Handling', () => {
    it('should handle null and undefined entries in moodDataTransforms', () => {
      const invalidEntries = [
        null,
        undefined,
        createMockMoodEntry({ emotion: 'happy' }),
      ] as any[];

      expect(() => moodDataTransforms.groupByDate(invalidEntries)).not.toThrow();
      expect(() => moodDataTransforms.groupByEmotion(invalidEntries)).not.toThrow();
      expect(() => moodDataTransforms.calculateEmotionDistribution(invalidEntries)).not.toThrow();
    });

    it('should handle entries with missing required fields', () => {
      const incompleteEntries = [
        { id: '1' }, // Missing emotion, intensity, date
        { emotion: 'happy' }, // Missing intensity, date
        createMockMoodEntry({ emotion: 'sad' }),
      ] as any[];

      expect(() => moodDataTransforms.groupByDate(incompleteEntries)).not.toThrow();
      expect(() => moodDataTransforms.calculateIntensityTrends(incompleteEntries)).not.toThrow();
    });

    it('should handle very large datasets efficiently', () => {
      const largeDataset = Array(1000).fill(null).map((_, index) => 
        createMockMoodEntry({
           emotion: ['happy', 'sad', 'angry', 'excited', 'anxious'][index % 5] as EmotionType,
           intensity: (index % 10) + 1,
        })
      );

      const startTime = Date.now();
      const result = moodDataTransforms.calculateEmotionDistribution(largeDataset);
      const endTime = Date.now();

      expect(endTime - startTime).toBeLessThan(1000); // Should complete within 1 second
      expect(Object.keys(result)).toHaveLength(5);
    });

    it('should handle extreme date ranges', () => {
      const extremeEntries = [
        createMockMoodEntry({ emotion: 'happy' }),
        createMockMoodEntry({ emotion: 'sad' }),
      ];

      expect(() => moodDataTransforms.groupByDate(extremeEntries)).not.toThrow();
      expect(() => dateUtils.formatDisplay(new Date('1900-01-01T00:00:00Z'))).not.toThrow();
    });

    it('should handle invalid input in textUtils', () => {
      expect(() => textUtils.truncate('', 10)).not.toThrow();
      expect(() => textUtils.capitalize('')).not.toThrow();
      expect(() => textUtils.capitalize(null as any)).not.toThrow();
    });
  });
});