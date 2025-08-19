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
}