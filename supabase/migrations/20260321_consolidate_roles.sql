-- ============================================================
-- CONSOLIDATE ROLES: Merge 4 roles into 2
-- Changes user_role ENUM from (super_admin, hr_manager, manager, employee)
-- to just (admin, employee)
-- ============================================================
-- Step 1: Drop the default constraint on the role column
ALTER TABLE profiles
ALTER COLUMN role DROP DEFAULT;
-- Step 2: Convert the enum column to text to allow manipulation
ALTER TABLE profiles
ALTER COLUMN role TYPE text;
-- Step 3: Migrate all existing admin-level roles to 'admin'
UPDATE profiles
SET role = 'admin'
WHERE role IN ('super_admin', 'hr_manager', 'manager');
-- Step 4: Drop the old user_role enum type
DROP TYPE user_role;
-- Step 5: Create the new user_role enum with only 2 values
CREATE TYPE user_role AS ENUM ('admin', 'employee');
-- Step 6: Convert the text column back to the new enum type
ALTER TABLE profiles
ALTER COLUMN role TYPE user_role USING role::user_role;
-- Step 7: Set the new default value
ALTER TABLE profiles
ALTER COLUMN role
SET DEFAULT 'employee'::user_role;
-- Step 8: Update the RLS policy function to check for 'admin' only
CREATE OR REPLACE FUNCTION is_hr_or_admin() RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER AS $$
SELECT EXISTS (
        SELECT 1
        FROM profiles
        WHERE id = auth.uid()
            AND role = 'admin'
    ) $$;