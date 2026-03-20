-- ============================================================
-- ENUMS
-- ============================================================
CREATE TYPE employment_type AS ENUM (
    'full_time',
    'part_time',
    'contract',
    'intern',
    'probation'
);
CREATE TYPE employee_status AS ENUM (
    'active',
    'inactive',
    'on_leave',
    'terminated',
    'resigned'
);
CREATE TYPE gender AS ENUM ('male', 'female', 'other', 'prefer_not_to_say');
CREATE TYPE leave_status AS ENUM ('pending', 'approved', 'rejected', 'cancelled');
CREATE TYPE leave_type AS ENUM (
    'annual',
    'sick',
    'maternity',
    'paternity',
    'unpaid',
    'emergency',
    'casual'
);
CREATE TYPE attendance_status AS ENUM (
    'present',
    'absent',
    'late',
    'half_day',
    'on_leave',
    'holiday',
    'work_from_home'
);
CREATE TYPE payroll_status AS ENUM ('draft', 'submitted', 'paid', 'cancelled');
CREATE TYPE job_status AS ENUM ('open', 'closed', 'on_hold', 'cancelled');
CREATE TYPE application_status AS ENUM (
    'applied',
    'screening',
    'interview',
    'offer',
    'hired',
    'rejected'
);
CREATE TYPE appraisal_status AS ENUM ('draft', 'submitted', 'reviewed', 'completed');
CREATE TYPE user_role AS ENUM (
    'super_admin',
    'hr_manager',
    'manager',
    'employee'
);
-- ============================================================
-- PROFILES (extends Supabase auth.users)
-- ============================================================
CREATE TABLE profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT NOT NULL,
    full_name TEXT,
    avatar_url TEXT,
    role user_role NOT NULL DEFAULT 'employee',
    employee_id UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- ============================================================
-- DEPARTMENTS
-- ============================================================
CREATE TABLE departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    head_id UUID,
    parent_department_id UUID REFERENCES departments(id),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- ============================================================
-- DESIGNATIONS / JOB TITLES
-- ============================================================
CREATE TABLE designations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL UNIQUE,
    department_id UUID REFERENCES departments(id),
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
-- ============================================================
-- EMPLOYEES (core table — mirrors frappe Employee doctype)
-- ============================================================
CREATE TABLE employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_number TEXT UNIQUE NOT NULL,
    user_id UUID REFERENCES auth.users(id),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    full_name TEXT GENERATED ALWAYS AS (first_name || ' ' || last_name) STORED,
    email TEXT NOT NULL UNIQUE,
    personal_email TEXT,
    phone TEXT,
    date_of_birth DATE,
    gender gender,
    nationality TEXT,
    marital_status TEXT,
    avatar_url TEXT,
    emergency_contact_name TEXT,
    emergency_contact_phone TEXT,
    emergency_contact_relation TEXT,
    department_id UUID REFERENCES departments(id),
    designation_id UUID REFERENCES designations(id),
    reports_to UUID REFERENCES employees(id),
    employment_type employment_type NOT NULL DEFAULT 'full_time',
    status employee_status NOT NULL DEFAULT 'active',
    date_of_joining DATE NOT NULL,
    date_of_leaving DATE,
    notice_period_days INTEGER DEFAULT 30,
    branch TEXT,
    work_location TEXT,
    base_salary DECIMAL(12, 2),
    currency TEXT DEFAULT 'INR',
    bank_name TEXT,
    bank_account_number TEXT,
    bank_ifsc_code TEXT,
    pan_number TEXT,
    resume_url TEXT,
    offer_letter_url TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE departments
ADD CONSTRAINT fk_dept_head FOREIGN KEY (head_id) REFERENCES employees(id);
-- ============================================================
-- LEAVE POLICIES
-- ============================================================
CREATE TABLE leave_policies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    annual_leaves INTEGER DEFAULT 18,
    sick_leaves INTEGER DEFAULT 12,
    casual_leaves INTEGER DEFAULT 6,
    maternity_leaves INTEGER DEFAULT 180,
    paternity_leaves INTEGER DEFAULT 15,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
-- ============================================================
-- LEAVE BALANCES
-- ============================================================
CREATE TABLE leave_balances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID REFERENCES employees(id) ON DELETE CASCADE NOT NULL,
    leave_type leave_type NOT NULL,
    year INTEGER NOT NULL,
    allocated INTEGER DEFAULT 0,
    used INTEGER DEFAULT 0,
    pending INTEGER DEFAULT 0,
    balance INTEGER GENERATED ALWAYS AS (allocated - used - pending) STORED,
    UNIQUE(employee_id, leave_type, year)
);
-- ============================================================
-- LEAVE REQUESTS
-- ============================================================
CREATE TABLE leave_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID REFERENCES employees(id) ON DELETE CASCADE NOT NULL,
    leave_type leave_type NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    total_days DECIMAL(4, 1) NOT NULL,
    is_half_day BOOLEAN DEFAULT FALSE,
    reason TEXT NOT NULL,
    status leave_status DEFAULT 'pending',
    approved_by UUID REFERENCES employees(id),
    approved_at TIMESTAMPTZ,
    rejection_reason TEXT,
    attachment_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- ============================================================
-- ATTENDANCE
-- ============================================================
CREATE TABLE attendance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID REFERENCES employees(id) ON DELETE CASCADE NOT NULL,
    date DATE NOT NULL,
    check_in TIMESTAMPTZ,
    check_out TIMESTAMPTZ,
    working_hours DECIMAL(4, 2),
    status attendance_status DEFAULT 'present',
    late_entry BOOLEAN DEFAULT FALSE,
    early_exit BOOLEAN DEFAULT FALSE,
    overtime_hours DECIMAL(4, 2) DEFAULT 0,
    notes TEXT,
    UNIQUE(employee_id, date)
);
-- ============================================================
-- SALARY COMPONENTS
-- ============================================================
CREATE TABLE salary_components (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL CHECK (type IN ('earning', 'deduction')),
    is_tax_applicable BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    description TEXT
);
-- ============================================================
-- SALARY STRUCTURES
-- ============================================================
CREATE TABLE salary_structures (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE salary_structure_components (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    salary_structure_id UUID REFERENCES salary_structures(id) ON DELETE CASCADE,
    component_id UUID REFERENCES salary_components(id),
    amount_type TEXT CHECK (amount_type IN ('fixed', 'percentage')) DEFAULT 'fixed',
    amount DECIMAL(12, 2),
    percentage_of TEXT
);
-- ============================================================
-- PAYROLL (monthly payslips)
-- ============================================================
CREATE TABLE payroll (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID REFERENCES employees(id) ON DELETE CASCADE NOT NULL,
    month INTEGER NOT NULL CHECK (
        month BETWEEN 1 AND 12
    ),
    year INTEGER NOT NULL,
    basic_salary DECIMAL(12, 2) DEFAULT 0,
    hra DECIMAL(12, 2) DEFAULT 0,
    da DECIMAL(12, 2) DEFAULT 0,
    other_allowances DECIMAL(12, 2) DEFAULT 0,
    overtime_pay DECIMAL(12, 2) DEFAULT 0,
    bonus DECIMAL(12, 2) DEFAULT 0,
    gross_salary DECIMAL(12, 2) DEFAULT 0,
    pf_employee DECIMAL(12, 2) DEFAULT 0,
    pf_employer DECIMAL(12, 2) DEFAULT 0,
    esi DECIMAL(12, 2) DEFAULT 0,
    professional_tax DECIMAL(12, 2) DEFAULT 0,
    income_tax DECIMAL(12, 2) DEFAULT 0,
    other_deductions DECIMAL(12, 2) DEFAULT 0,
    total_deductions DECIMAL(12, 2) DEFAULT 0,
    net_salary DECIMAL(12, 2) DEFAULT 0,
    working_days INTEGER DEFAULT 26,
    paid_days INTEGER DEFAULT 26,
    absent_days INTEGER DEFAULT 0,
    status payroll_status DEFAULT 'draft',
    payment_date DATE,
    payment_mode TEXT DEFAULT 'bank_transfer',
    generated_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(employee_id, month, year)
);
-- ============================================================
-- RECRUITMENT — JOB OPENINGS
-- ============================================================
CREATE TABLE job_openings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    department_id UUID REFERENCES departments(id),
    designation_id UUID REFERENCES designations(id),
    num_positions INTEGER DEFAULT 1,
    employment_type employment_type DEFAULT 'full_time',
    job_description TEXT,
    requirements TEXT,
    min_experience_years INTEGER DEFAULT 0,
    max_experience_years INTEGER DEFAULT 10,
    min_salary DECIMAL(12, 2),
    max_salary DECIMAL(12, 2),
    location TEXT,
    status job_status DEFAULT 'open',
    closing_date DATE,
    posted_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- ============================================================
-- RECRUITMENT — JOB APPLICANTS
-- ============================================================
CREATE TABLE job_applicants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_opening_id UUID REFERENCES job_openings(id) ON DELETE CASCADE,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    resume_url TEXT,
    cover_letter TEXT,
    current_company TEXT,
    current_designation TEXT,
    experience_years DECIMAL(4, 1),
    current_salary DECIMAL(12, 2),
    expected_salary DECIMAL(12, 2),
    notice_period_days INTEGER,
    source TEXT DEFAULT 'direct',
    referred_by UUID REFERENCES employees(id),
    status application_status DEFAULT 'applied',
    notes TEXT,
    applied_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- ============================================================
-- PERFORMANCE APPRAISALS
-- ============================================================
CREATE TABLE appraisal_cycles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE appraisals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID REFERENCES employees(id) ON DELETE CASCADE NOT NULL,
    cycle_id UUID REFERENCES appraisal_cycles(id),
    reviewer_id UUID REFERENCES employees(id),
    self_rating DECIMAL(3, 1),
    reviewer_rating DECIMAL(3, 1),
    final_rating DECIMAL(3, 1),
    goals_achieved TEXT,
    areas_of_improvement TEXT,
    self_comments TEXT,
    reviewer_comments TEXT,
    status appraisal_status DEFAULT 'draft',
    submitted_at TIMESTAMPTZ,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(employee_id, cycle_id)
);
-- ============================================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE designations ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE payroll ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_openings ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_applicants ENABLE ROW LEVEL SECURITY;
ALTER TABLE appraisals ENABLE ROW LEVEL SECURITY;
ALTER TABLE salary_components ENABLE ROW LEVEL SECURITY;
ALTER TABLE salary_structures ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION is_hr_or_admin() RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER AS $$
SELECT EXISTS (
        SELECT 1
        FROM profiles
        WHERE id = auth.uid()
            AND role IN ('hr_manager', 'super_admin')
    ) $$;
CREATE OR REPLACE FUNCTION my_employee_id() RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER AS $$
SELECT employee_id
FROM profiles
WHERE id = auth.uid() $$;
CREATE POLICY "profiles_select" ON profiles FOR
SELECT TO authenticated USING (
        id = auth.uid()
        OR (
            SELECT is_hr_or_admin()
        )
    );
CREATE POLICY "profiles_update_own" ON profiles FOR
UPDATE TO authenticated USING (id = auth.uid());
CREATE POLICY "employees_select" ON employees FOR
SELECT TO authenticated USING (TRUE);
CREATE POLICY "employees_insert" ON employees FOR
INSERT TO authenticated WITH CHECK (
        (
            SELECT is_hr_or_admin()
        )
    );
CREATE POLICY "employees_update" ON employees FOR
UPDATE TO authenticated USING (
        (
            SELECT is_hr_or_admin()
        )
        OR id = (
            SELECT my_employee_id()
        )
    );
CREATE POLICY "employees_delete" ON employees FOR DELETE TO authenticated USING (
    (
        SELECT is_hr_or_admin()
    )
);
CREATE POLICY "dept_select" ON departments FOR
SELECT TO authenticated USING (TRUE);
CREATE POLICY "dept_write" ON departments FOR ALL TO authenticated USING (
    (
        SELECT is_hr_or_admin()
    )
) WITH CHECK (
    (
        SELECT is_hr_or_admin()
    )
);
CREATE POLICY "desig_select" ON designations FOR
SELECT TO authenticated USING (TRUE);
CREATE POLICY "desig_write" ON designations FOR ALL TO authenticated USING (
    (
        SELECT is_hr_or_admin()
    )
) WITH CHECK (
    (
        SELECT is_hr_or_admin()
    )
);
CREATE POLICY "leave_select_own" ON leave_requests FOR
SELECT TO authenticated USING (
        employee_id = (
            SELECT my_employee_id()
        )
        OR (
            SELECT is_hr_or_admin()
        )
    );
CREATE POLICY "leave_insert_own" ON leave_requests FOR
INSERT TO authenticated WITH CHECK (
        employee_id = (
            SELECT my_employee_id()
        )
    );
CREATE POLICY "leave_update" ON leave_requests FOR
UPDATE TO authenticated USING (
        employee_id = (
            SELECT my_employee_id()
        )
        OR (
            SELECT is_hr_or_admin()
        )
    );
CREATE POLICY "leave_bal_select" ON leave_balances FOR
SELECT TO authenticated USING (
        employee_id = (
            SELECT my_employee_id()
        )
        OR (
            SELECT is_hr_or_admin()
        )
    );
CREATE POLICY "leave_bal_write" ON leave_balances FOR ALL TO authenticated USING (
    (
        SELECT is_hr_or_admin()
    )
) WITH CHECK (
    (
        SELECT is_hr_or_admin()
    )
);
CREATE POLICY "attendance_select" ON attendance FOR
SELECT TO authenticated USING (
        employee_id = (
            SELECT my_employee_id()
        )
        OR (
            SELECT is_hr_or_admin()
        )
    );
CREATE POLICY "attendance_insert" ON attendance FOR
INSERT TO authenticated WITH CHECK (
        employee_id = (
            SELECT my_employee_id()
        )
        OR (
            SELECT is_hr_or_admin()
        )
    );
CREATE POLICY "attendance_update" ON attendance FOR
UPDATE TO authenticated USING (
        (
            SELECT is_hr_or_admin()
        )
    );
CREATE POLICY "payroll_select" ON payroll FOR
SELECT TO authenticated USING (
        employee_id = (
            SELECT my_employee_id()
        )
        OR (
            SELECT is_hr_or_admin()
        )
    );
CREATE POLICY "payroll_write" ON payroll FOR ALL TO authenticated USING (
    (
        SELECT is_hr_or_admin()
    )
) WITH CHECK (
    (
        SELECT is_hr_or_admin()
    )
);
CREATE POLICY "jobs_select" ON job_openings FOR
SELECT TO authenticated USING (TRUE);
CREATE POLICY "jobs_write" ON job_openings FOR ALL TO authenticated USING (
    (
        SELECT is_hr_or_admin()
    )
) WITH CHECK (
    (
        SELECT is_hr_or_admin()
    )
);
CREATE POLICY "applicants_all" ON job_applicants FOR ALL TO authenticated USING (
    (
        SELECT is_hr_or_admin()
    )
) WITH CHECK (
    (
        SELECT is_hr_or_admin()
    )
);
CREATE POLICY "appraisal_select" ON appraisals FOR
SELECT TO authenticated USING (
        employee_id = (
            SELECT my_employee_id()
        )
        OR reviewer_id = (
            SELECT my_employee_id()
        )
        OR (
            SELECT is_hr_or_admin()
        )
    );
CREATE POLICY "appraisal_write" ON appraisals FOR ALL TO authenticated USING (
    (
        SELECT is_hr_or_admin()
    )
) WITH CHECK (
    (
        SELECT is_hr_or_admin()
    )
);
-- ============================================================
-- INDEXES (performance for RLS policies)
-- ============================================================
CREATE INDEX ON employees(user_id);
CREATE INDEX ON employees(department_id);
CREATE INDEX ON employees(status);
CREATE INDEX ON profiles(employee_id);
CREATE INDEX ON leave_requests(employee_id);
CREATE INDEX ON leave_requests(status);
CREATE INDEX ON attendance(employee_id, date);
CREATE INDEX ON payroll(employee_id);
CREATE INDEX ON appraisals(employee_id);
-- ============================================================
-- AUTO-GENERATE EMPLOYEE NUMBER TRIGGER
-- ============================================================
CREATE SEQUENCE employee_number_seq START 1;
CREATE OR REPLACE FUNCTION generate_employee_number() RETURNS TRIGGER LANGUAGE plpgsql AS $$ BEGIN IF NEW.employee_number IS NULL THEN NEW.employee_number := 'EMP-' || LPAD(NEXTVAL('employee_number_seq')::TEXT, 4, '0');
END IF;
RETURN NEW;
END;
$$;
CREATE TRIGGER set_employee_number BEFORE
INSERT ON employees FOR EACH ROW EXECUTE FUNCTION generate_employee_number();
-- ============================================================
-- UPDATED_AT TRIGGER
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at() RETURNS TRIGGER LANGUAGE plpgsql AS $$ BEGIN NEW.updated_at = NOW();
RETURN NEW;
END;
$$;
CREATE TRIGGER employees_updated_at BEFORE
UPDATE ON employees FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER leave_requests_updated_at BEFORE
UPDATE ON leave_requests FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER payroll_updated_at BEFORE
UPDATE ON payroll FOR EACH ROW EXECUTE FUNCTION update_updated_at();
-- ============================================================
-- PROFILE AUTO-CREATE ON SIGNUP
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$ BEGIN
INSERT INTO profiles (id, email, full_name, role)
VALUES (
        NEW.id,
        NEW.email,
        NEW.raw_user_meta_data->>'full_name',
        'employee'
    );
RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created
AFTER
INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();