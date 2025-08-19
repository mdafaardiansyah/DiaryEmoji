export type EmotionType = 
  | 'happy' | 'sad' | 'anxious' | 'calm' | 'excited'
  | 'frustrated' | 'peaceful' | 'overwhelmed' | 'grateful' | 'angry';

export interface MoodEntry {
  id: string;
  user_id: string;
  emotion: EmotionType;
  intensity: number;
  notes?: string;
  tags?: string[];
  created_at: string;
  updated_at?: string;
  date?: string;
  media_files?: string[];
  photo_url?: string;
}

export interface MoodStats {
  averageIntensity: number;
  totalEntries: number;
  mostCommonEmotion: EmotionType;
  emotionCounts: Record<EmotionType, number>;
}

export interface MoodTrends {
  weeklyAverage: number;
  monthlyAverage: number;
  trend: 'up' | 'down' | 'stable';
  changePercentage: number;
}

export interface ChartData {
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    backgroundColor?: string;
    borderColor?: string;
  }[];
}

export interface MoodFilters {
  startDate?: string;
  endDate?: string;
  emotions?: EmotionType[];
  minIntensity?: number;
  maxIntensity?: number;
  tags?: string[];
}