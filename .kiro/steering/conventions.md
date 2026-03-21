---
inclusion: always
---

# Project Conventions

## Stack
- React 18 + TypeScript (strict mode) with Vite
- React Router v6 for routing
- Vitest + jsdom + @testing-library/react for tests, fast-check for property-based tests
- No CSS framework — plain CSS files co-located with components (e.g. `Dashboard.css` next to `Dashboard.tsx`)
- No state management library — React hooks (`useState`, `useEffect`, `useCallback`) and context (`LanguageContext`)

## Project Structure
- `client/src/components/` — reusable UI components
- `client/src/pages/` — route-level page components
- `client/src/services/` — pure logic modules (quiz engine, SRS, progress tracking, etc.)
- `client/src/types/index.ts` — all shared TypeScript interfaces and types in a single file
- `client/src/config/` — static configuration (language profiles, etc.)
- `client/src/context/` — React context providers
- `client/src/utils/` — utility/helper functions
- `client/src/__tests__/` — test files (`.test.ts` / `.test.tsx`)
- `content/lessons/` — static lesson JSON files organized by CEFR tier (`a2/`, `b1/`, `b2/`)

## Coding Conventions
- Functional components only — no class components
- Named `function` declarations for components (e.g. `function LessonPlayer() {}`), not arrow functions
- Use `useCallback` for handler functions passed as dependencies to `useEffect` or child components
- Use `key` props to force remount when identity changes (e.g. `<Translation key={exercise.id} />`)
- Types imported with `import type { ... }` when only used as type annotations
- Interfaces preferred over type aliases for object shapes
- Co-locate CSS with the component that uses it — no global stylesheet beyond `App.css`

## Keyboard Accessibility
- Interactive flows should be navigable with Enter key (submit answers, advance to next question)
- Use `onKeyDown` with `e.key === 'Enter' && !e.shiftKey` for Enter-to-submit on textareas
- Shift+Enter reserved for inserting newlines in multi-line inputs
- Global `window` keydown listeners must be cleaned up in `useEffect` return

## Testing
- Follow test-driven development (TDD): write failing tests first, then implement the code to make them pass
- Run tests with `npm test` (executes `vitest --run` for single pass)
- Property-based tests use `fast-check` and live in `__tests__/` with `.property.test.ts` suffix
- Unit tests use `.unit.test.ts` / `.unit.test.tsx` suffix
- Use `fake-indexeddb` for IndexedDB mocking in tests

## State & Data Flow
- Lesson data fetched from `/api/content/{languageCode}/lessons/{tier}/{id}`
- Progress persisted to localStorage via `progressTracker` service
- Exercise edits stored in IndexedDB via `exerciseEditStore` service, merged at load time
- Quiz session state managed locally in `LessonPlayer` — not global
- Lesson position saved to localStorage for mid-lesson resume
