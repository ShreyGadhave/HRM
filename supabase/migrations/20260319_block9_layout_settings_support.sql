-- ============================================================
-- COMPANY SETTINGS
-- ============================================================
CREATE TABLE IF NOT EXISTS company_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_name TEXT NOT NULL DEFAULT 'Your Company',
    logo_url TEXT,
    address TEXT,
    industry TEXT,
    timezone TEXT DEFAULT 'Asia/Kolkata',
    currency TEXT DEFAULT 'INR',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
INSERT INTO company_settings (company_name)
SELECT 'Your Company'
WHERE NOT EXISTS (
        SELECT 1
        FROM company_settings
    );
ALTER TABLE company_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "company_settings_select" ON company_settings FOR
SELECT TO authenticated USING (TRUE);
CREATE POLICY "company_settings_write" ON company_settings FOR ALL TO authenticated USING (
    (
        SELECT is_hr_or_admin()
    )
) WITH CHECK (
    (
        SELECT is_hr_or_admin()
    )
);
-- ============================================================
-- NOTIFICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('info', 'success', 'warning', 'error')) DEFAULT 'info',
    is_read BOOLEAN DEFAULT FALSE,
    link TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "notifications_select_own" ON notifications FOR
SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "notifications_insert_hr" ON notifications FOR
INSERT TO authenticated WITH CHECK (
        (
            SELECT is_hr_or_admin()
        )
    );
CREATE POLICY "notifications_update_own" ON notifications FOR
UPDATE TO authenticated USING (user_id = auth.uid());
CREATE INDEX IF NOT EXISTS notifications_user_id_idx ON notifications(user_id, is_read, created_at DESC);
ALTER PUBLICATION supabase_realtime
ADD TABLE notifications;
-- ============================================================
-- DEPARTMENTS ORDERING SUPPORT
-- ============================================================
ALTER TABLE departments
ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0;
UPDATE departments
SET sort_order = ordered.position
FROM (
        SELECT id,
            ROW_NUMBER() OVER (
                ORDER BY created_at ASC,
                    name ASC
            ) AS position
        FROM departments
    ) ordered
WHERE departments.id = ordered.id
    AND (
        departments.sort_order IS NULL
        OR departments.sort_order = 0
    );
CREATE INDEX IF NOT EXISTS departments_sort_order_idx ON departments(sort_order);
CREATE TRIGGER company_settings_updated_at BEFORE
UPDATE ON company_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at();