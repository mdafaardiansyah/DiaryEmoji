-- Create mood_entries table
CREATE TABLE mood_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  emotion VARCHAR(50) NOT NULL CHECK (emotion IN ('happy', 'sad', 'anxious', 'calm', 'excited', 'frustrated', 'peaceful', 'overwhelmed', 'grateful', 'angry')),
  text_content TEXT,
  mood_intensity INTEGER CHECK (mood_intensity >= 1 AND mood_intensity <= 10),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'
);

-- Create indexes for mood_entries
CREATE INDEX idx_mood_entries_user_id ON mood_entries(user_id);
CREATE INDEX idx_mood_entries_created_at ON mood_entries(created_at DESC);
CREATE INDEX idx_mood_entries_emotion ON mood_entries(emotion);

-- Enable RLS for mood_entries
ALTER TABLE mood_entries ENABLE ROW LEVEL SECURITY;

-- Create policies for mood_entries
CREATE POLICY "Users can view own entries" ON mood_entries
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own entries" ON mood_entries
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own entries" ON mood_entries
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own entries" ON mood_entries
  FOR DELETE USING (auth.uid() = user_id);

-- Create media_attachments table
CREATE TABLE media_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mood_entry_id UUID REFERENCES mood_entries(id) ON DELETE CASCADE,
  file_type VARCHAR(20) NOT NULL CHECK (file_type IN ('photo', 'voice')),
  file_url TEXT NOT NULL,
  file_name VARCHAR(255),
  file_size INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for media_attachments
CREATE INDEX idx_media_attachments_mood_entry_id ON media_attachments(mood_entry_id);

-- Enable RLS for media_attachments
ALTER TABLE media_attachments ENABLE ROW LEVEL SECURITY;

-- Create policy for media_attachments
CREATE POLICY "Users can manage attachments for own entries" ON media_attachments
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM mood_entries 
      WHERE mood_entries.id = media_attachments.mood_entry_id 
      AND mood_entries.user_id = auth.uid()
    )
  );

-- Create user_preferences table
CREATE TABLE user_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  notification_settings JSONB DEFAULT '{"daily_reminder": true, "reminder_time": "20:00"}',
  privacy_settings JSONB DEFAULT '{"data_sharing": false, "analytics": true}',
  timezone VARCHAR(50) DEFAULT 'UTC',
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS for user_preferences
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;

-- Create policy for user_preferences
CREATE POLICY "Users can manage own preferences" ON user_preferences
  FOR ALL USING (auth.uid() = user_id);

-- Create function to auto-create user preferences
CREATE OR REPLACE FUNCTION create_user_preferences()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_preferences (user_id)
  VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for auto-creating user preferences
CREATE TRIGGER on_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION create_user_preferences();

-- Grant permissions to anon and authenticated roles
GRANT SELECT ON mood_entries TO anon;
GRANT ALL PRIVILEGES ON mood_entries TO authenticated;

GRANT SELECT ON media_attachments TO anon;
GRANT ALL PRIVILEGES ON media_attachments TO authenticated;

GRANT SELECT ON user_preferences TO anon;
GRANT ALL PRIVILEGES ON user_preferences TO authenticated;