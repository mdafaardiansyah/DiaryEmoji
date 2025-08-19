import React, { createContext, useState, useContext, ReactNode } from 'react';
import { MoodEntry } from '../types/mood';

type MoodContextType = {
  moodEntries: MoodEntry[];
  addMoodEntry: (entry: MoodEntry) => void;
  updateMoodEntry: (id: string, entry: Partial<MoodEntry>) => void;
  deleteMoodEntry: (id: string) => void;
};

const MoodContext = createContext<MoodContextType | undefined>(undefined);

export const MoodProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [moodEntries, setMoodEntries] = useState<MoodEntry[]>([]);

  const addMoodEntry = (entry: MoodEntry) => {
    setMoodEntries(prev => [...prev, entry]);
  };

  const updateMoodEntry = (id: string, updates: Partial<MoodEntry>) => {
    setMoodEntries(prev => prev.map(entry => entry.id === id ? { ...entry, ...updates } : entry));
  };

  const deleteMoodEntry = (id: string) => {
    setMoodEntries(prev => prev.filter(entry => entry.id !== id));
  };

  return (
    <MoodContext.Provider value={{ moodEntries, addMoodEntry, updateMoodEntry, deleteMoodEntry }}>
      {children}
    </MoodContext.Provider>
  );
};

export const useMood = () => {
  const context = useContext(MoodContext);
  if (undefined === context) {
    throw new Error('useMood must be used within a MoodProvider');
  }
  return context;
};