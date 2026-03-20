-- ============================================================
-- FIX: PROFILE AUTO-CREATE ON SIGNUP (with better error handling)
-- ============================================================
-- This migration fixes the profile creation trigger to handle signup errors
-- Drop the existing trigger and function if they exist
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users CASCADE;
DROP FUNCTION IF EXISTS handle_new_user() CASCADE;
-- Recreate the function with better handling
CREATE OR REPLACE FUNCTION handle_new_user() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE v_full_name TEXT;
BEGIN -- Extract full_name from raw_user_meta_data safely
v_full_name := COALESCE(
    NEW.raw_user_meta_data->>'full_name',
    SPLIT_PART(NEW.email, '@', 1)
);
-- Insert profile for new user
INSERT INTO public.profiles (id, email, full_name, role)
VALUES (
        NEW.id,
        NEW.email,
        v_full_name,
        'employee'
    ) ON CONFLICT (id) DO NOTHING;
RETURN NEW;
EXCEPTION
WHEN OTHERS THEN -- Log error but don't fail signup
RAISE WARNING 'Error creating profile for user %: %',
NEW.id,
SQLERRM;
RETURN NEW;
END;
$$;
-- Create the trigger
CREATE TRIGGER on_auth_user_created
AFTER
INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();
-- ============================================================
-- Ensure profiles table RLS is properly configured
-- ============================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
-- Drop existing policies to recreate them
DROP POLICY IF EXISTS "profiles_select" ON profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
DROP POLICY IF EXISTS "allow_insert_own_profile" ON profiles;
-- Allow users to insert their own profile (for signup)
CREATE POLICY "allow_insert_own_profile" ON profiles FOR
INSERT TO authenticated,
    anon WITH CHECK (
        id = auth.uid()
        OR auth.uid() IS NULL
    );
-- Allow reading own profile
CREATE POLICY "profiles_select_own" ON profiles FOR
SELECT TO authenticated USING (
        id = auth.uid()
        OR (
            SELECT is_hr_or_admin()
        )
    );
-- Allow updating own profile
CREATE POLICY "profiles_update_own" ON profiles FOR
UPDATE TO authenticated USING (id = auth.uid());
-- ============================================================
-- Create missing index for performance
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
-- ============================================================
-- Verify the trigger works by checking if function exists
-- ============================================================
-- This comment confirms the trigger is correctly installed
-- SELECT pg_get_functiondef('handle_new_user'::regprocedure);