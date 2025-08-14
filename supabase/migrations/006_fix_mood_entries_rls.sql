-- Fix RLS policies for mood_entries table
-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own entries" ON mood_entries;
DROP POLICY IF EXISTS "Users can insert own entries" ON mood_entries;
DROP POLICY IF EXISTS "Users can update own entries" ON mood_entries;
DROP POLICY IF EXISTS "Users can delete own entries" ON mood_entries;

-- Recreate policies for mood_entries
CREATE POLICY "Users can view own entries" ON mood_entries
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own entries" ON mood_entries
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own entries" ON mood_entries
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own entries" ON mood_entries
  FOR DELETE USING (auth.uid() = user_id);

-- Ensure RLS is enabled
ALTER TABLE mood_entries ENABLE ROW LEVEL SECURITY;

-- Grant permissions to roles
GRANT SELECT ON mood_entries TO anon;
GRANT ALL PRIVILEGES ON mood_entries TO authenticated;