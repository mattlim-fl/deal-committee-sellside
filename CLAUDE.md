# Deal Committee — Sell Side

## Tech Stack
- Next.js 16 (App Router)
- Supabase (Auth, Database, Realtime, Storage)
- TypeScript
- React 19
- Tailwind CSS v4 (CSS-first config via `@theme` in globals.css)
- Node.js 22+ (use `.nvmrc` files if available)

## Project Structure
- `app/` - Next.js App Router pages and layouts
- `components/` - Reusable UI components (atoms, molecules, organisms)
- `lib/supabase/` - Supabase client utilities
- `lib/ai/` - AI/LLM utilities (OpenAI client, prompts)
- `lib/` - Shared utilities and helpers
- `docs/` - Product requirements, technical specs, design system
- `middleware.ts` - Auth session refresh

## Related Projects
- **Buy-side app**: `ai-investment-committee` — the buy-side Deal Committee product
- This project shares the same design system, theme, and coding conventions
- When in doubt, reference the buy-side app for patterns and conventions

## Documentation

### Keep Docs Updated
- When making product decisions, update `docs/product-requirements.md`
- When changing architecture or schemas, update `docs/technical-requirements.md`
- When adding/modifying components, ensure they align with `docs/design-system.md`
- Docs are the source of truth — code should match docs, not the other way around

### Reference Before Building
- Read `docs/design-system.md` before creating any UI component
- Read `docs/technical-requirements.md` before adding database tables or API routes
- If something isn't in the docs, discuss before implementing

## Code Quality

### Simplicity First
- Write the simplest code that solves the problem
- Avoid premature abstraction — wait until you have 3+ use cases
- No clever tricks — code should be obvious to read
- Prefer explicit over implicit
- If a function is > 50 lines, consider splitting it

### No Bloat
- Before adding code, ask: "Is this necessary for MVP?"
- Before adding a dependency, ask: "Can we do this with what we have?"
- After completing a feature, review for dead code and remove it
- Delete commented-out code — git has history
- Remove unused imports, variables, and functions

### Codebase Hygiene
- One component = one file (unless truly trivial)
- No duplicate logic — extract shared utilities
- No orphaned files — if nothing imports it, delete it
- Keep file count low — don't create files "just in case"
- Run linter before committing

### AI Agent Discipline
- AI agents tend to add code without cleaning up — actively fight this
- After implementing, scan for obsolete code from previous iterations
- Don't copy-paste large blocks — understand and adapt
- Don't add "nice to have" features unless explicitly asked
- When refactoring, delete the old code immediately

## Design System Adherence

### Use Existing Components
- Check `components/` before creating anything new
- Follow atomic design: atoms → molecules → organisms
- Don't create bespoke one-off components
- If a component doesn't exist, add it to the system properly

### Styling Rules
- Use Tailwind utility classes
- Use design tokens from `docs/design-system.md` (colors, spacing, typography)
- Font: IBM Plex Sans (body), IBM Plex Mono (data/code)
- Dark theme default, supports light and high-contrast

### Tailwind v4 CSS Layers (Critical!)
- Tailwind v4 uses CSS Cascade Layers — unlayered styles override layered utilities
- Custom base styles MUST be in `@layer base { }` or they will break spacing/margin utilities
- Theme tokens are defined in `globals.css` with `@theme { }`, not in tailwind.config
- After CSS changes, clear `.next` cache if styles don't update: `rm -rf .next`

### Spacing Standards
- Page sections: `space-y-16` (64px)
- Subsection groups: `space-y-12` (48px)
- Section header → content: `space-y-8` (32px)
- Label → content: `space-y-4` (16px)
- Related items: `gap-3` or `gap-4`

### Component Patterns
- Buttons: Primary, Secondary, Danger, Ghost
- Inputs: Use `@tailwindcss/forms` base styles
- Cards: `bg-secondary border-default rounded-lg p-6`
- Data display: Use mono font for numbers

## Code Conventions

### Imports
- Use `@/` path alias for all internal imports
- Group imports: external packages → internal modules → types
- Remove unused imports immediately

### Components
- Use Server Components by default
- Add `'use client'` directive only when needed (hooks, event handlers, browser APIs)
- Colocate components with their routes when page-specific
- Extract to `components/` only when reused

### Supabase Usage
- Server Components / Server Actions / Route Handlers → `import { createClient } from '@/lib/supabase/server'`
- Client Components → `import { createClient } from '@/lib/supabase/client'`
- Always `await createClient()` on the server (it's async)

### TypeScript
- Prefer explicit types over `any`
- Use Supabase generated types when available
- Define types close to where they're used
- Export types only when shared across files

### Naming
- Files: kebab-case (`deal-summary.tsx`)
- Components: PascalCase (`DealSummary`)
- Functions: camelCase (`evaluateProspect`)
- Constants: SCREAMING_SNAKE_CASE (`MAX_FILE_SIZE`)

## Environment Variables
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key
- `OPENAI_API_KEY` - OpenAI API key for LLM operations

## Definition of Done (for any task)
1. Feature works as specified in docs
2. No TypeScript errors
3. No linter warnings
4. No dead code added
5. Documentation updated if needed
6. Component follows design system
