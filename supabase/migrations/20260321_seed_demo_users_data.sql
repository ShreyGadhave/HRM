-- ============================================================
-- DEMO SEED DATA FOR EXISTING USERS
-- Targets: admin@example.com, employee@example.com
-- Safe to run multiple times (idempotent where possible)
-- ============================================================
-- ------------------------------------------------------------
-- Preflight: ensure optional support objects exist
-- (for environments where block9 migration was not applied yet)
-- ------------------------------------------------------------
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
ALTER TABLE departments
ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0;
DO $$
DECLARE v_admin_user_id UUID;
v_employee_user_id UUID;
v_admin_employee_id UUID;
v_employee_employee_id UUID;
v_hr_department_id UUID;
v_eng_department_id UUID;
v_hr_designation_id UUID;
v_eng_designation_id UUID;
v_job_opening_id UUID;
v_cycle_id UUID;
v_year INT := EXTRACT(
    YEAR
    FROM CURRENT_DATE
)::INT;
v_month INT := EXTRACT(
    MONTH
    FROM CURRENT_DATE
)::INT;
BEGIN -- ------------------------------------------------------------
-- Resolve users (from auth.users)
-- ------------------------------------------------------------
SELECT id INTO v_admin_user_id
FROM auth.users
WHERE email = 'admin@example.com'
LIMIT 1;
SELECT id INTO v_employee_user_id
FROM auth.users
WHERE email = 'employee@example.com'
LIMIT 1;
IF v_admin_user_id IS NULL
OR v_employee_user_id IS NULL THEN RAISE NOTICE 'Seed skipped: both users must exist in auth.users (admin@example.com + employee@example.com).';
RETURN;
END IF;
-- ------------------------------------------------------------
-- Base company settings
-- ------------------------------------------------------------
INSERT INTO company_settings (company_name, industry, timezone, currency)
SELECT 'Your Company',
    'Information Technology',
    'Asia/Kolkata',
    'INR'
WHERE NOT EXISTS (
        SELECT 1
        FROM company_settings
    );
-- ------------------------------------------------------------
-- Departments
-- ------------------------------------------------------------
INSERT INTO departments (name, description, is_active, sort_order)
VALUES (
        'Engineering',
        'Build and maintain product and platform.',
        TRUE,
        1
    ),
    (
        'Human Resources',
        'People operations and talent management.',
        TRUE,
        2
    ) ON CONFLICT (name) DO
UPDATE
SET description = EXCLUDED.description,
    is_active = TRUE;
SELECT id INTO v_eng_department_id
FROM departments
WHERE name = 'Engineering'
LIMIT 1;
SELECT id INTO v_hr_department_id
FROM departments
WHERE name = 'Human Resources'
LIMIT 1;
-- ------------------------------------------------------------
-- Designations
-- ------------------------------------------------------------
INSERT INTO designations (title, department_id, description, is_active)
VALUES (
        'Software Engineer',
        v_eng_department_id,
        'Individual contributor in engineering team.',
        TRUE
    ),
    (
        'HR Manager',
        v_hr_department_id,
        'Owns HR operations and policy workflows.',
        TRUE
    ) ON CONFLICT (title) DO
UPDATE
SET department_id = EXCLUDED.department_id,
    description = EXCLUDED.description,
    is_active = TRUE;
SELECT id INTO v_eng_designation_id
FROM designations
WHERE title = 'Software Engineer'
LIMIT 1;
SELECT id INTO v_hr_designation_id
FROM designations
WHERE title = 'HR Manager'
LIMIT 1;
-- ------------------------------------------------------------
-- Employees for target users
-- ------------------------------------------------------------
INSERT INTO employees (
        employee_number,
        user_id,
        first_name,
        last_name,
        email,
        phone,
        department_id,
        designation_id,
        employment_type,
        status,
        date_of_joining,
        branch,
        work_location,
        base_salary,
        currency,
        created_by
    )
VALUES (
        'EMP-ADMIN-0001',
        v_admin_user_id,
        'Admin',
        'User',
        'admin@example.com',
        '+91-9000000001',
        v_hr_department_id,
        v_hr_designation_id,
        'full_time',
        'active',
        CURRENT_DATE - INTERVAL '365 day',
        'Pune',
        'HQ',
        120000,
        'INR',
        v_admin_user_id
    ) ON CONFLICT (email) DO
UPDATE
SET user_id = EXCLUDED.user_id,
    department_id = EXCLUDED.department_id,
    designation_id = EXCLUDED.designation_id,
    status = 'active',
    base_salary = EXCLUDED.base_salary,
    updated_at = NOW();
INSERT INTO employees (
        employee_number,
        user_id,
        first_name,
        last_name,
        email,
        phone,
        department_id,
        designation_id,
        reports_to,
        employment_type,
        status,
        date_of_joining,
        branch,
        work_location,
        base_salary,
        currency,
        created_by
    )
VALUES (
        'EMP-USER-0001',
        v_employee_user_id,
        'Employee',
        'User',
        'employee@example.com',
        '+91-9000000002',
        v_eng_department_id,
        v_eng_designation_id,
        NULL,
        'full_time',
        'active',
        CURRENT_DATE - INTERVAL '120 day',
        'Pune',
        'Remote',
        75000,
        'INR',
        v_admin_user_id
    ) ON CONFLICT (email) DO
UPDATE
SET user_id = EXCLUDED.user_id,
    department_id = EXCLUDED.department_id,
    designation_id = EXCLUDED.designation_id,
    status = 'active',
    base_salary = EXCLUDED.base_salary,
    updated_at = NOW();
SELECT id INTO v_admin_employee_id
FROM employees
WHERE email = 'admin@example.com'
LIMIT 1;
SELECT id INTO v_employee_employee_id
FROM employees
WHERE email = 'employee@example.com'
LIMIT 1;
-- set reports_to for employee
UPDATE employees
SET reports_to = v_admin_employee_id
WHERE id = v_employee_employee_id;
-- set department head
UPDATE departments
SET head_id = v_admin_employee_id
WHERE id = v_hr_department_id;
-- ------------------------------------------------------------
-- Profiles role + employee_id mapping
-- ------------------------------------------------------------
UPDATE profiles
SET role = 'admin',
    full_name = COALESCE(full_name, 'Admin User'),
    employee_id = v_admin_employee_id,
    updated_at = NOW()
WHERE id = v_admin_user_id;
UPDATE profiles
SET role = 'employee',
    full_name = COALESCE(full_name, 'Employee User'),
    employee_id = v_employee_employee_id,
    updated_at = NOW()
WHERE id = v_employee_user_id;
-- ------------------------------------------------------------
-- Leave policies + balances
-- ------------------------------------------------------------
INSERT INTO leave_policies (
        name,
        annual_leaves,
        sick_leaves,
        casual_leaves,
        maternity_leaves,
        paternity_leaves,
        is_active
    )
VALUES ('Default Policy', 18, 12, 6, 180, 15, TRUE) ON CONFLICT (name) DO
UPDATE
SET annual_leaves = EXCLUDED.annual_leaves,
    sick_leaves = EXCLUDED.sick_leaves,
    casual_leaves = EXCLUDED.casual_leaves,
    maternity_leaves = EXCLUDED.maternity_leaves,
    paternity_leaves = EXCLUDED.paternity_leaves,
    is_active = TRUE;
INSERT INTO leave_balances (
        employee_id,
        leave_type,
        year,
        allocated,
        used,
        pending
    )
VALUES (
        v_employee_employee_id,
        'annual',
        v_year,
        18,
        2,
        1
    ),
    (v_employee_employee_id, 'sick', v_year, 12, 1, 0),
    (
        v_employee_employee_id,
        'casual',
        v_year,
        6,
        0,
        0
    ),
    (v_admin_employee_id, 'annual', v_year, 18, 1, 0),
    (v_admin_employee_id, 'sick', v_year, 12, 0, 0),
    (v_admin_employee_id, 'casual', v_year, 6, 0, 0) ON CONFLICT (employee_id, leave_type, year) DO
UPDATE
SET allocated = EXCLUDED.allocated,
    used = EXCLUDED.used,
    pending = EXCLUDED.pending;
-- ------------------------------------------------------------
-- Leave requests (one pending + one approved)
-- ------------------------------------------------------------
IF NOT EXISTS (
    SELECT 1
    FROM leave_requests
    WHERE employee_id = v_employee_employee_id
        AND reason = 'Family function leave (seed)'
) THEN
INSERT INTO leave_requests (
        employee_id,
        leave_type,
        start_date,
        end_date,
        total_days,
        reason,
        status
    )
VALUES (
        v_employee_employee_id,
        'casual',
        CURRENT_DATE + INTERVAL '5 day',
        CURRENT_DATE + INTERVAL '6 day',
        2,
        'Family function leave (seed)',
        'pending'
    );
END IF;
IF NOT EXISTS (
    SELECT 1
    FROM leave_requests
    WHERE employee_id = v_employee_employee_id
        AND reason = 'Medical leave (seed approved)'
) THEN
INSERT INTO leave_requests (
        employee_id,
        leave_type,
        start_date,
        end_date,
        total_days,
        reason,
        status,
        approved_by,
        approved_at
    )
VALUES (
        v_employee_employee_id,
        'sick',
        CURRENT_DATE - INTERVAL '10 day',
        CURRENT_DATE - INTERVAL '9 day',
        2,
        'Medical leave (seed approved)',
        'approved',
        v_admin_employee_id,
        NOW() - INTERVAL '11 day'
    );
END IF;
-- ------------------------------------------------------------
-- Attendance (last 7 days for both users)
-- ------------------------------------------------------------
INSERT INTO attendance (
        employee_id,
        date,
        check_in,
        check_out,
        working_hours,
        status,
        late_entry
    )
VALUES (
        v_employee_employee_id,
        CURRENT_DATE - 6,
        (CURRENT_DATE - 6) + TIME '09:18',
        (CURRENT_DATE - 6) + TIME '18:02',
        8.73,
        'late',
        TRUE
    ),
    (
        v_employee_employee_id,
        CURRENT_DATE - 5,
        (CURRENT_DATE - 5) + TIME '09:02',
        (CURRENT_DATE - 5) + TIME '18:00',
        8.97,
        'present',
        FALSE
    ),
    (
        v_employee_employee_id,
        CURRENT_DATE - 4,
        (CURRENT_DATE - 4) + TIME '09:05',
        (CURRENT_DATE - 4) + TIME '17:50',
        8.75,
        'present',
        FALSE
    ),
    (
        v_employee_employee_id,
        CURRENT_DATE - 3,
        NULL,
        NULL,
        0,
        'on_leave',
        FALSE
    ),
    (
        v_employee_employee_id,
        CURRENT_DATE - 2,
        (CURRENT_DATE - 2) + TIME '09:00',
        (CURRENT_DATE - 2) + TIME '18:10',
        9.17,
        'present',
        FALSE
    ),
    (
        v_employee_employee_id,
        CURRENT_DATE - 1,
        (CURRENT_DATE - 1) + TIME '09:12',
        (CURRENT_DATE - 1) + TIME '18:04',
        8.87,
        'late',
        TRUE
    ),
    (
        v_employee_employee_id,
        CURRENT_DATE,
        (CURRENT_DATE) + TIME '09:01',
        (CURRENT_DATE) + TIME '17:58',
        8.95,
        'present',
        FALSE
    ),
    (
        v_admin_employee_id,
        CURRENT_DATE - 6,
        (CURRENT_DATE - 6) + TIME '08:55',
        (CURRENT_DATE - 6) + TIME '18:10',
        9.25,
        'present',
        FALSE
    ),
    (
        v_admin_employee_id,
        CURRENT_DATE - 5,
        (CURRENT_DATE - 5) + TIME '09:00',
        (CURRENT_DATE - 5) + TIME '18:05',
        9.08,
        'present',
        FALSE
    ),
    (
        v_admin_employee_id,
        CURRENT_DATE - 4,
        (CURRENT_DATE - 4) + TIME '09:10',
        (CURRENT_DATE - 4) + TIME '18:00',
        8.83,
        'late',
        TRUE
    ),
    (
        v_admin_employee_id,
        CURRENT_DATE - 3,
        (CURRENT_DATE - 3) + TIME '09:05',
        (CURRENT_DATE - 3) + TIME '18:02',
        8.95,
        'present',
        FALSE
    ),
    (
        v_admin_employee_id,
        CURRENT_DATE - 2,
        (CURRENT_DATE - 2) + TIME '09:00',
        (CURRENT_DATE - 2) + TIME '18:06',
        9.10,
        'present',
        FALSE
    ),
    (
        v_admin_employee_id,
        CURRENT_DATE - 1,
        (CURRENT_DATE - 1) + TIME '09:04',
        (CURRENT_DATE - 1) + TIME '17:55',
        8.85,
        'present',
        FALSE
    ),
    (
        v_admin_employee_id,
        CURRENT_DATE,
        (CURRENT_DATE) + TIME '09:00',
        (CURRENT_DATE) + TIME '18:03',
        9.05,
        'present',
        FALSE
    ) ON CONFLICT (employee_id, date) DO
UPDATE
SET check_in = EXCLUDED.check_in,
    check_out = EXCLUDED.check_out,
    working_hours = EXCLUDED.working_hours,
    status = EXCLUDED.status,
    late_entry = EXCLUDED.late_entry;
-- ------------------------------------------------------------
-- Payroll (current month)
-- ------------------------------------------------------------
INSERT INTO payroll (
        employee_id,
        month,
        year,
        basic_salary,
        hra,
        da,
        other_allowances,
        bonus,
        gross_salary,
        pf_employee,
        professional_tax,
        income_tax,
        total_deductions,
        net_salary,
        working_days,
        paid_days,
        absent_days,
        status,
        payment_mode,
        generated_by
    )
VALUES (
        v_employee_employee_id,
        v_month,
        v_year,
        55000,
        12000,
        3000,
        4000,
        2000,
        76000,
        1800,
        200,
        2500,
        4500,
        71500,
        26,
        25,
        1,
        'submitted',
        'bank_transfer',
        v_admin_user_id
    ),
    (
        v_admin_employee_id,
        v_month,
        v_year,
        90000,
        18000,
        5000,
        7000,
        5000,
        125000,
        1800,
        200,
        9000,
        11000,
        114000,
        26,
        26,
        0,
        'paid',
        'bank_transfer',
        v_admin_user_id
    ) ON CONFLICT (employee_id, month, year) DO
UPDATE
SET basic_salary = EXCLUDED.basic_salary,
    hra = EXCLUDED.hra,
    da = EXCLUDED.da,
    other_allowances = EXCLUDED.other_allowances,
    bonus = EXCLUDED.bonus,
    gross_salary = EXCLUDED.gross_salary,
    pf_employee = EXCLUDED.pf_employee,
    professional_tax = EXCLUDED.professional_tax,
    income_tax = EXCLUDED.income_tax,
    total_deductions = EXCLUDED.total_deductions,
    net_salary = EXCLUDED.net_salary,
    working_days = EXCLUDED.working_days,
    paid_days = EXCLUDED.paid_days,
    absent_days = EXCLUDED.absent_days,
    status = EXCLUDED.status,
    generated_by = EXCLUDED.generated_by,
    updated_at = NOW();
-- ------------------------------------------------------------
-- Recruitment
-- ------------------------------------------------------------
IF NOT EXISTS (
    SELECT 1
    FROM job_openings
    WHERE title = 'Frontend Developer'
) THEN
INSERT INTO job_openings (
        title,
        department_id,
        designation_id,
        num_positions,
        employment_type,
        job_description,
        requirements,
        min_experience_years,
        max_experience_years,
        min_salary,
        max_salary,
        location,
        status,
        closing_date,
        posted_by
    )
VALUES (
        'Frontend Developer',
        v_eng_department_id,
        v_eng_designation_id,
        2,
        'full_time',
        'Build modern React interfaces for HRM platform.',
        'React, TypeScript, Tailwind, Supabase basics',
        2,
        6,
        600000,
        1200000,
        'Pune / Remote',
        'open',
        CURRENT_DATE + INTERVAL '30 day',
        v_admin_user_id
    );
END IF;
SELECT id INTO v_job_opening_id
FROM job_openings
WHERE title = 'Frontend Developer'
ORDER BY created_at DESC
LIMIT 1;
IF v_job_opening_id IS NOT NULL
AND NOT EXISTS (
    SELECT 1
    FROM job_applicants
    WHERE job_opening_id = v_job_opening_id
        AND email = 'candidate@example.com'
) THEN
INSERT INTO job_applicants (
        job_opening_id,
        first_name,
        last_name,
        email,
        phone,
        current_company,
        current_designation,
        experience_years,
        current_salary,
        expected_salary,
        notice_period_days,
        source,
        status,
        notes
    )
VALUES (
        v_job_opening_id,
        'Priya',
        'Sharma',
        'candidate@example.com',
        '+91-9111111111',
        'TechNova',
        'Software Engineer',
        3.5,
        900000,
        1200000,
        60,
        'linkedin',
        'screening',
        'Strong frontend fundamentals and communication skills.'
    );
END IF;
-- ------------------------------------------------------------
-- Performance
-- ------------------------------------------------------------
IF NOT EXISTS (
    SELECT 1
    FROM appraisal_cycles
    WHERE name = CONCAT(
            'H',
            CASE
                WHEN EXTRACT(
                    MONTH
                    FROM CURRENT_DATE
                ) <= 6 THEN '1'
                ELSE '2'
            END,
            ' ',
            EXTRACT(
                YEAR
                FROM CURRENT_DATE
            )::TEXT
        )
) THEN
INSERT INTO appraisal_cycles (name, start_date, end_date, is_active)
VALUES (
        CONCAT(
            'H',
            CASE
                WHEN EXTRACT(
                    MONTH
                    FROM CURRENT_DATE
                ) <= 6 THEN '1'
                ELSE '2'
            END,
            ' ',
            EXTRACT(
                YEAR
                FROM CURRENT_DATE
            )::TEXT
        ),
        DATE_TRUNC('year', CURRENT_DATE)::DATE,
        (
            DATE_TRUNC('year', CURRENT_DATE) + INTERVAL '1 year - 1 day'
        )::DATE,
        TRUE
    );
END IF;
SELECT id INTO v_cycle_id
FROM appraisal_cycles
WHERE is_active = TRUE
ORDER BY created_at DESC
LIMIT 1;
IF v_cycle_id IS NOT NULL
AND NOT EXISTS (
    SELECT 1
    FROM appraisals
    WHERE employee_id = v_employee_employee_id
        AND cycle_id = v_cycle_id
) THEN
INSERT INTO appraisals (
        employee_id,
        cycle_id,
        reviewer_id,
        self_rating,
        reviewer_rating,
        final_rating,
        goals_achieved,
        areas_of_improvement,
        self_comments,
        reviewer_comments,
        status,
        submitted_at,
        reviewed_at
    )
VALUES (
        v_employee_employee_id,
        v_cycle_id,
        v_admin_employee_id,
        4.2,
        4.0,
        4.1,
        'Delivered attendance and leaves modules with solid quality.',
        'Improve estimation confidence and release communication.',
        'Focused on reliability and ownership.',
        'Consistent performer with good collaboration.',
        'reviewed',
        NOW() - INTERVAL '14 day',
        NOW() - INTERVAL '10 day'
    );
END IF;
-- ------------------------------------------------------------
-- Notifications
-- ------------------------------------------------------------
IF NOT EXISTS (
    SELECT 1
    FROM notifications
    WHERE user_id = v_employee_user_id
        AND title = 'Leave request pending'
) THEN
INSERT INTO notifications (user_id, title, message, type, is_read, link)
VALUES (
        v_employee_user_id,
        'Leave request pending',
        'Your leave request for next week is pending manager approval.',
        'info',
        FALSE,
        '/leaves/employee'
    );
END IF;
IF NOT EXISTS (
    SELECT 1
    FROM notifications
    WHERE user_id = v_admin_user_id
        AND title = 'New leave request'
) THEN
INSERT INTO notifications (user_id, title, message, type, is_read, link)
VALUES (
        v_admin_user_id,
        'New leave request',
        'Employee User submitted a new leave request.',
        'warning',
        FALSE,
        '/leaves/admin'
    );
END IF;
RAISE NOTICE 'Demo seed data applied successfully for admin@example.com and employee@example.com.';
END $$;