-- Add theme column to user_preferences table
ALTER TABLE user_preferences 
ADD COLUMN theme VARCHAR(10) DEFAULT 'light' CHECK (theme IN ('light', 'dark'));

-- Update existing records to have the default theme
UPDATE user_preferences SET theme = 'light' WHERE theme IS NULL;

-- Add comment to the column
COMMENT ON COLUMN user_preferences.theme IS 'User theme preference: light or dark mode';