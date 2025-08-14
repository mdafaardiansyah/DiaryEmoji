import { EmotionConfig, EmotionType } from '../types'

export const EMOTION_CONFIGS: Record<EmotionType, EmotionConfig> = {
  happy: {
    emotion: 'happy',
    label: 'Happy',
    color: '#F1C40F',
    icon: '😊',
    description: 'Feeling joyful and content'
  },
  sad: {
    emotion: 'sad',
    label: 'Sad',
    color: '#3498DB',
    icon: '😢',
    description: 'Feeling down or melancholy'
  },
  anxious: {
    emotion: 'anxious',
    label: 'Anxious',
    color: '#E74C3C',
    icon: '😰',
    description: 'Feeling worried or nervous'
  },
  calm: {
    emotion: 'calm',
    label: 'Calm',
    color: '#A8DADC',
    icon: '😌',
    description: 'Feeling peaceful and relaxed'
  },
  excited: {
    emotion: 'excited',
    label: 'Excited',
    color: '#E9C46A',
    icon: '🤩',
    description: 'Feeling energetic and enthusiastic'
  },
  frustrated: {
    emotion: 'frustrated',
    label: 'Frustrated',
    color: '#E67E22',
    icon: '😤',
    description: 'Feeling annoyed or blocked'
  },
  peaceful: {
    emotion: 'peaceful',
    label: 'Peaceful',
    color: '#2ECC71',
    icon: '🕊️',
    description: 'Feeling serene and tranquil'
  },
  overwhelmed: {
    emotion: 'overwhelmed',
    label: 'Overwhelmed',
    color: '#9B59B6',
    icon: '😵‍💫',
    description: 'Feeling swamped or stressed'
  },
  grateful: {
    emotion: 'grateful',
    label: 'Grateful',
    color: '#F39C12',
    icon: '🙏',
    description: 'Feeling thankful and appreciative'
  },
  angry: {
    emotion: 'angry',
    label: 'Angry',
    color: '#C0392B',
    icon: '😡',
    description: 'Feeling mad or irritated'
  }
}

export const EMOTION_LIST: EmotionType[] = [
  'happy',
  'sad',
  'anxious',
  'calm',
  'excited',
  'frustrated',
  'peaceful',
  'overwhelmed',
  'grateful',
  'angry'
]

export const getEmotionConfig = (emotion: EmotionType): EmotionConfig => {
  return EMOTION_CONFIGS[emotion]
}

export const getEmotionColor = (emotion: EmotionType): string => {
  return EMOTION_CONFIGS[emotion].color
}

export const getEmotionIcon = (emotion: EmotionType): string => {
  return EMOTION_CONFIGS[emotion].icon
}