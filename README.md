# HRM - Human Resource Management System

A modern, full-stack Human Resource Management System built with Next.js, TypeScript, and Supabase. Features comprehensive employee management, attendance tracking, leave management, payroll processing, and performance appraisals.

## 🚀 Tech Stack

- **Frontend:** Next.js 16.2.0 (with Turbopack), React 19, TypeScript, TailwindCSS v4
- **Backend:** Next.js App Router with Server Actions, Node.js
- **Database:** PostgreSQL (via Supabase)
- **Authentication:** Supabase Auth (JWT-based SSR)
- **UI Components:** shadcn/ui
- **Forms:** React Hook Form + Zod validation
- **State Management:** React Hooks (useState, useContext)
- **Styling:** TailwindCSS v4

## ✨ Features

### Core Modules

- **Dashboard** - Overview of key HR metrics
- **Employees** - Employee directory with detailed profiles
- **Attendance** - Track check-in/check-out and working hours
- **Leave Management** - Request and approve employee leave
- **Payroll** - Generate payslips and manage salary
- **Performance** - Performance appraisals and reviews
- **Recruitment** - Job openings and applicant tracking
- **Departments** - Organizational structure management
- **Settings** - System configuration and admin controls
- **User Profiles** - Personal profile viewing and editing

### Role-Based Access Control (RBAC)

- **Employee Role:**
  - Personal profile management
  - Own attendance tracking
  - Personal leave management
  - Personal payroll/payslips
  - Company departments (read-only)
  - Dashboard overview

- **Admin Role:**
  - Full access to all modules
  - Employee management
  - Leave approvals
  - Payroll generation
  - Department management
  - System settings

### Additional Features

- ✅ Server-side authentication & authorization
- ✅ Server-side page redirects for access control
- ✅ Smart data filtering (employees see own data, admins see all)
- ✅ Real-time attendance tracking
- ✅ Leave balance management
- ✅ Responsive design (mobile, tablet, desktop)
- ✅ Dark/Light theme support
- ✅ Global search functionality
- ✅ Toast notifications
- ✅ Pagination and data tables

## 📋 Prerequisites

- Node.js 18+
- npm or yarn
- Supabase account (free tier available)

## 🔧 Installation

1. **Clone the repository**

```bash
git clone <your-repo-url>
cd HRM
```

2. **Install dependencies**

```bash
npm install
```

3. **Setup environment variables**

Create `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Get these from: Supabase Dashboard → Settings → API Keys

4. **Setup database**

Run migrations in Supabase SQL Editor:

- Copy SQL from `supabase/migrations/` folder
- Execute in order

5. **Run development server**

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## 📁 Project Structure

```
HRM/
├── src/
│   ├── app/                          # Next.js pages & layouts
│   │   ├── (auth)/                   # Authentication routes
│   │   │   ├── login/
│   │   │   ├── register/
│   │   │   └── forgot-password/
│   │   ├── (dashboard)/              # Protected routes
│   │   │   ├── attendance/
│   │   │   ├── departments/
│   │   │   ├── employees/
│   │   │   ├── leaves/
│   │   │   ├── payroll/
│   │   │   ├── performance/
│   │   │   ├── profile/
│   │   │   ├── recruitment/
│   │   │   └── settings/
│   │   ├── api/                      # API routes
│   │   └── layout.tsx
│   ├── components/
│   │   ├── layout/                   # Navigation & headers
│   │   ├── shared/                   # Shared components
│   │   └── ui/                       # UI primitives
│   ├── features/                     # Feature modules
│   │   ├── attendance/
│   │   ├── departments/
│   │   ├── employees/
│   │   ├── leaves/
│   │   ├── payroll/
│   │   ├── performance/
│   │   ├── recruitment/
│   │   └── settings/
│   ├── lib/
│   │   ├── supabase/                 # Supabase clients
│   │   ├── constants.ts
│   │   └── utils.ts
│   ├── hooks/                        # Custom hooks
│   ├── stores/                       # Global state
│   ├── types/                        # TypeScript types
│   └── proxy.ts
├── supabase/
│   └── migrations/                   # SQL migrations
├── .env.local                        # Local environment (git ignored)
├── .env.example                      # Environment template
├── next.config.ts
├── tsconfig.json
└── package.json
```

## 🏃 Running Commands

```bash
# Development
npm run dev

# Production build
npm run build

# Start production server
npm start

# Linting
npm run lint
```

## 🗄️ Database Schema

### Key Tables

- **profiles** - User accounts and roles
- **employees** - Employee information
- **departments** - Organizational departments
- **attendance** - Daily attendance
- **leave_requests** - Leave applications
- **payroll** - Salary records
- **appraisals** - Performance reviews
- **job_openings** - Recruitment

[Full schema in Supabase dashboard]

## 🔐 Access Control

### Roles

- **employee** - Self-service access
- **admin** - Full system access

### Implementation

- Server-side page authorization
- Supabase RLS policies
- Role-based navigation
- Smart data filtering

## 🚀 Deployment

### Vercel (Recommended)

```bash
vercel
```

### Manual Deployment

Works on any Node.js hosting:

- Railway
- DigitalOcean
- AWS
- Netlify
- Heroku

## 📝 Scripts

```bash
npm run dev      # Start dev server
npm run build    # Build for production
npm start        # Start production server
npm run lint     # Run ESLint
```

## 🤝 Contributing

1. Create a feature branch
2. Make your changes
3. Test thoroughly
4. Submit a pull request

## 📄 License

MIT License

## 🆘 Support

For issues and questions, please open a GitHub issue.

---

**Built with ❤️ using Next.js, Supabase, and TypeScript**
