-- Add missing security-related columns to user_preferences table
-- This fixes the PGRST204 errors in PrivacySecurityModal

ALTER TABLE user_preferences 
ADD COLUMN IF NOT EXISTS two_factor_enabled BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS login_notifications BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS session_timeout INTEGER DEFAULT 30; -- minutes

-- Update the updated_at trigger to include new columns
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Ensure the trigger exists for user_preferences
DROP TRIGGER IF EXISTS update_user_preferences_updated_at ON user_preferences;
CREATE TRIGGER update_user_preferences_updated_at
    BEFORE UPDATE ON user_preferences
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Grant permissions to authenticated users
GRANT SELECT, UPDATE ON user_preferences TO authenticated;
GRANT SELECT ON user_preferences TO anon;

-- Add comment for documentation
COMMENT ON COLUMN user_preferences.two_factor_enabled IS 'Whether two-factor authentication is enabled for the user';
COMMENT ON COLUMN user_preferences.login_notifications IS 'Whether to send login notification emails to the user';
COMMENT ON COLUMN user_preferences.session_timeout IS 'Session timeout in minutes (default: 30)';