# Contributing to HRM

Thank you for interest in contributing! This document provides guidelines and instructions for contributing to the HRM project.

## Code of Conduct

- Be respectful and inclusive
- Focus on constructive feedback
- Help create a welcoming environment for all contributors

## Getting Started

1. **Fork the repository**
2. **Clone your fork:**

```bash
git clone https://github.com/your-username/HRM.git
cd HRM
```

3. **Create a feature branch:**

```bash
git checkout -b feature/your-feature-name
```

4. **Install dependencies:**

```bash
npm install
```

5. **Create `.env.local` file:**

```bash
cp .env.example .env.local
# Add your Supabase credentials
```

## Development Workflow

### Running the App

```bash
npm run dev
```

### Making Changes

1. **Follow the existing code style**
   - TypeScript for type safety
   - ESLint configured (run `npm run lint`)
   - TailwindCSS for styling

2. **Component Structure**

```typescript
// Use named exports for components
export interface ComponentProps {
  // Props with JSDoc comments
}

export function ComponentName({ prop }: ComponentProps) {
  // Implementation
}
```

3. **Server Actions**

```typescript
"use server";

export async function actionName(input: Type): Promise<ActionResult> {
  // Implementation
  return { success: true, message: "Success" };
}
```

### Testing Your Changes

- **Build test:**

  ```bash
  npm run build
  ```

- **Type check:**

  ```bash
  npm run lint
  ```

- **Manual testing:**
  - Test both employee and admin roles
  - Test on mobile and desktop
  - Test form validation
  - Test error states

## Commit Guidelines

- Use clear, descriptive commit messages
- Format: `type: description`
- Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`

Examples:

```
feat: add employee profile editing
fix: resolve department loading error
docs: update README with setup instructions
refactor: optimize department query
```

## Pull Request Process

1. **Ensure code quality:**

   ```bash
   npm run lint
   npm run build
   ```

2. **Update documentation** if needed

3. **Clear PR description:**
   - What problem does this solve?
   - How was it tested?
   - Any breaking changes?

4. **Link related issues:**
   - "Closes #123"

## Code Standards

### TypeScript

- Use `strict` mode
- Export types explicitly
- Avoid `any` type
- Make proper use of generics

### React/Components

- Functional components only
- Use custom hooks for shared logic
- Memoize expensive components if needed
- Keep components focused and single-responsibility

### Styling

- Use TailwindCSS utility classes
- Create custom components in `@/components/ui`
- Don't write raw CSS unless necessary

### Database

- Use Supabase types generated at build time
- Follow RLS security patterns
- Document complex queries
- Test with both roles (employee, admin)

## Project Structure

When adding features:

```
features/[feature-name]/
├── actions/
│   └── [feature]-actions.ts (server actions)
├── components/
│   ├── [component-name].tsx
│   └── ...
├── schemas/
│   └── [schema].ts (Zod validation)
├── types/
│   └── index.ts (TypeScript types)
└── hooks/
    └── [hook-name].ts
```

## Common Tasks

### Adding a New Page

1. Create folder in `src/app/(dashboard)/[new-feature]/`
2. Create `page.tsx`
3. Add route to sidebar navigation in `src/components/layout/app-sidebar.tsx`
4. Create server actions in `src/features/[new-feature]/actions/`
5. Create components in `src/features/[new-feature]/components/`

### Adding a New Server Action

1. Create file in `src/features/[feature]/actions/`
2. Mark with `"use server"` at the top
3. Return `ActionResult` type
4. Add proper error handling
5. Use `revalidatePath` to update UI

### Adding Database Migration

1. Create SQL file in `supabase/migrations/`
2. Use timestamp in filename: `20260320_feature_description.sql`
3. Test locally in Supabase
4. Document the changes

## Reporting Issues

### Bug Reports

- Describe the issue clearly
- Provide screenshots if applicable
- Include browser/OS info
- Share steps to reproduce

### Feature Requests

- Explain the use case
- Describe expected behavior
- Provide wireframes if applicable

## Questions?

- Check existing issues and PRs
- Read the README and documentation
- Open a discussion for questions

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

Thank you for contributing to HRM! 🙌
