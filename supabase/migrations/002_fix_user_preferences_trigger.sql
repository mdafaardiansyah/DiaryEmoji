-- Fix the user preferences trigger function to handle RLS properly
-- Drop the existing trigger and function
DROP TRIGGER IF EXISTS on_user_created ON auth.users;
DROP FUNCTION IF EXISTS create_user_preferences();

-- Create an improved function that handles RLS properly
CREATE OR REPLACE FUNCTION create_user_preferences()
RETURNS TRIGGER 
SECURITY DEFINER -- This allows the function to bypass RLS
AS $$
BEGIN
  -- Insert user preferences with proper error handling
  INSERT INTO public.user_preferences (
    user_id,
    notification_settings,
    privacy_settings,
    timezone
  )
  VALUES (
    NEW.id,
    '{"daily_reminder": true, "reminder_time": "20:00"}'::jsonb,
    '{"data_sharing": false, "analytics": true}'::jsonb,
    'UTC'
  )
  ON CONFLICT (user_id) DO NOTHING; -- Prevent duplicate entries
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log the error but don't fail the user creation
    RAISE WARNING 'Failed to create user preferences for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Recreate the trigger
CREATE TRIGGER on_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION create_user_preferences();

-- Grant additional permissions to ensure the trigger works
GRANT USAGE ON SCHEMA public TO postgres;
GRANT ALL ON public.user_preferences TO postgres;

-- Ensure the service role can manage user preferences
GRANT ALL ON public.user_preferences TO service_role;