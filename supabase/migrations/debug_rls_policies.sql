-- Debug RLS policies for mood_entries and profiles tables

-- Check current policies for mood_entries
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check 
FROM pg_policies 
WHERE tablename IN ('mood_entries', 'profiles');

-- Check table permissions
SELECT grantee, table_name, privilege_type 
FROM information_schema.role_table_grants 
WHERE table_schema = 'public' 
AND table_name IN ('mood_entries', 'profiles')
AND grantee IN ('anon', 'authenticated') 
ORDER BY table_name, grantee;

-- Check if RLS is enabled
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE tablename IN ('mood_entries', 'profiles');

-- Test a simple select to see what happens
-- This will help us understand if the issue is with the policies or permissions
SELECT 'Testing mood_entries access' as test_type;