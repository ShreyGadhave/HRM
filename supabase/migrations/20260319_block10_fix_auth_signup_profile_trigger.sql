-- ============================================================
-- FIX: resilient profile creation on auth signup
-- Prevents "Database error saving new user" when profile insert conflicts
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE v_full_name TEXT;
BEGIN v_full_name := NULLIF(
    TRIM(
        COALESCE(NEW.raw_user_meta_data->>'full_name', '')
    ),
    ''
);
BEGIN
INSERT INTO public.profiles (id, email, full_name, role)
VALUES (NEW.id, NEW.email, v_full_name, 'employee') ON CONFLICT (id) DO
UPDATE
SET email = EXCLUDED.email,
    full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name);
EXCEPTION
WHEN unique_violation THEN
UPDATE public.profiles
SET id = NEW.id,
    email = NEW.email,
    full_name = COALESCE(v_full_name, public.profiles.full_name)
WHERE email = NEW.email;
END;
RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER
INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();