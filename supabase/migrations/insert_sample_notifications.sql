-- Insert sample notifications for testing
-- This file creates sample notifications to test the notification system

-- Insert sample notifications for the current user
-- Note: Replace 'user_id_here' with actual user ID when testing

INSERT INTO notifications (user_id, title, message, type, read_status) VALUES
  -- Mood reminder notifications
  ('00000000-0000-0000-0000-000000000000', 'Daily Mood Check-in', 'Don''t forget to log your mood today! Tracking your emotions helps build self-awareness.', 'mood_reminder', false),
  
  -- Streak milestone notifications
  ('00000000-0000-0000-0000-000000000000', 'Congratulations! 🔥', 'You''ve reached a 7-day mood tracking streak! Keep up the great work.', 'streak_milestone', false),
  
  -- Weekly summary notifications
  ('00000000-0000-0000-0000-000000000000', 'Your Weekly Mood Summary', 'This week you logged 5 entries with an average mood of 7.2/10. Your most common emotion was "Happy".', 'weekly_summary', true),
  
  -- Achievement notifications
  ('00000000-0000-0000-0000-000000000000', 'New Achievement Unlocked! 🏆', 'You''ve completed your first month of mood tracking! This is a significant milestone in your wellness journey.', 'achievement', false),
  
  -- System notifications
  ('00000000-0000-0000-0000-000000000000', 'Welcome to Mood Journal', 'Thank you for joining! Start by creating your first mood entry to begin tracking your emotional wellness.', 'system', true),
  
  -- General notifications
  ('00000000-0000-0000-0000-000000000000', 'New Feature Available', 'We''ve added new mood analytics to help you better understand your emotional patterns.', 'general', false);

-- Note: In a real application, you would replace the placeholder user_id with actual user IDs
-- This is just for testing the notification system functionality