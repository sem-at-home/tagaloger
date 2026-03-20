# Implementation Plan: Multi-Language Support

## Overview

Extend the Tagalog learning app to support multiple target languages (starting with Dutch) by introducing a `LanguageManager` configuration layer, language-scoped content paths and localStorage keys, a `LanguageSelector` UI component, and Dutch content. All existing Tagalog data is migrated automatically on first run.

## Tasks

- [x] 1. Add language types and configuration
  - [x] 1.1 Extend `client/src/types/index.ts` with `LanguageProfile` interface and update `WordEntry` to add `languageCode` and `targetWord` fields (keeping `tagalog` as an alias)
    - Add `LanguageProfile { code, displayName, ttsLocale, flag? }`
    - Add `languageCode: string` and `targetWord: string` to `WordEntry`
    - _Requirements: 7.3, 5.2_
  - [x] 1.2 Create `client/src/config/languages.ts` with `SUPPORTED_LANGUAGES` array containing Tagalog and Dutch profiles
    - Export `SUPPORTED_LANGUAGES: LanguageProfile[]`
    - _Requirements: 1.1, 7.1, 7.3_
  - [x] 1.3 Write property test for Language_Profile structural completeness
    - **Property 1: Language_Profile structural completeness**
    - **Validates: Requirements 7.3**

- [x] 2. Implement LanguageManager and LanguageContext
  - [x] 2.1 Create `client/src/services/languageManager.ts` implementing the `LanguageManager` interface
    - `getSupportedLanguages()`, `getActiveLanguage()`, `setActiveLanguage(code)`
    - `getProgressKey()` → `tla_progress_${code}`
    - `getVocabularyKey()` → `tla_vocabulary_${code}`
    - `getContentBasePath()` → `/${code}`
    - Persist active language to `tla_active_language` in localStorage; default to `tagalog` if missing or unrecognized
    - _Requirements: 1.1, 1.3, 1.4, 7.1, 7.2_
  - [x] 2.2 Write property test for storage key scoping
    - **Property 3: Storage key scoping**
    - **Validates: Requirements 3.1, 3.2**
  - [x] 2.3 Write property test for language switch preserving other language state
    - **Property 4: Language switch preserves other language state**
    - **Validates: Requirements 1.5, 3.3, 3.4**
  - [x] 2.4 Create `client/src/context/LanguageContext.tsx` providing `LanguageManager` via React context
    - Export `LanguageProvider` and `useLanguage` hook
    - Wrap app root in `LanguageProvider` in `client/src/main.tsx`
    - _Requirements: 1.3, 6.1_

- [x] 3. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Update server content router for language-scoped paths
  - [x] 4.1 Update `server/src/routes/content.ts` to add language-scoped routes
    - Add `GET /api/content/:lang/lessons/:tier` → `content/lessons/{lang}/{tier}/*.json`
    - Add `GET /api/content/:lang/lessons/:tier/:id` → single lesson file
    - Add `GET /api/content/:lang/vocabulary` → `content/vocabulary/{lang}/master-word-list.json`
    - _Requirements: 2.1, 2.2, 7.4_
  - [x] 4.2 Add legacy redirect routes in `server/src/routes/content.ts`
    - `GET /api/content/lessons/:tier` → redirect to `/api/content/tagalog/lessons/:tier`
    - `GET /api/content/vocabulary` → redirect to `/api/content/tagalog/vocabulary`
    - _Requirements: 8.1, 8.2_
  - [x] 4.3 Write unit test for legacy API redirect
    - Verify `GET /api/content/lessons/a2` redirects to `/api/content/tagalog/lessons/a2`
    - Verify `GET /api/content/vocabulary` redirects to `/api/content/tagalog/vocabulary`
    - _Requirements: 8.1, 8.2_
  - [x] 4.4 Write property test for content path scoping
    - **Property 2: Content path scoping**
    - **Validates: Requirements 2.1, 2.2**

- [x] 5. Update client services to accept languageCode
  - [x] 5.1 Update `client/src/services/progressTracker.ts`
    - Change `persistProgress(state)` → `persistProgress(state, languageCode: string)`
    - Change `loadProgress()` → `loadProgress(languageCode: string)`
    - Use `tla_progress_${languageCode}` as the storage key
    - _Requirements: 3.1, 3.3, 3.4_
  - [x] 5.2 Update `client/src/services/vocabularyBank.ts`
    - Change `loadVocabulary()` → `loadVocabulary(languageCode: string)`
    - Change `persistVocabularyState(state)` → `persistVocabularyState(state, languageCode: string)`
    - Change `loadVocabularyState()` → `loadVocabularyState(languageCode: string)`
    - Use `tla_vocabulary_${languageCode}` as the storage key; fetch from `/api/content/${languageCode}/vocabulary`
    - _Requirements: 3.2, 2.4_
  - [x] 5.3 Update `client/src/services/lessonManager.ts`
    - Change `getLessonsForTier(tier)` → `getLessonsForTier(tier, languageCode: string)`
    - Fetch from `/api/content/${languageCode}/lessons/${tier}`
    - _Requirements: 2.3_
  - [x] 5.4 Update `client/src/services/audioPlayer.ts`
    - Change `getAudioSource(entry)` → `getAudioSource(entry, ttsLocale: string)`
    - Replace hard-coded `'fil-PH'` with the `ttsLocale` parameter
    - _Requirements: 5.1, 5.2, 5.3, 5.4_
  - [x] 5.5 Write property test for TTS locale matching active language
    - **Property 5: TTS locale matches active language**
    - **Validates: Requirements 5.1, 5.2, 5.3, 5.4**
  - [x] 5.6 Write property test for corrupted language-scoped storage yielding fresh state
    - **Property 9: Corrupted language-scoped storage yields fresh state**
    - **Validates: Requirements 3.5**

- [x] 6. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Implement localStorage migration utility
  - [x] 7.1 Create `client/src/utils/migration.ts` with `migrateLocalStorageLegacyKeys()`
    - Migrate `tla_progress` → `tla_progress_tagalog`, then remove legacy key
    - Migrate `tla_vocabulary` → `tla_vocabulary_tagalog`, then remove legacy key
    - Return `{ migrated: boolean; error?: string }`
    - On write failure: leave legacy key intact, return `{ migrated: false, error }`
    - _Requirements: 8.3, 8.4, 8.5_
  - [x] 7.2 Call `migrateLocalStorageLegacyKeys()` in `client/src/main.tsx` before rendering the app
    - _Requirements: 8.3, 8.4_
  - [x] 7.3 Write property test for legacy progress migration round trip
    - **Property 7: Legacy progress migration round trip**
    - **Validates: Requirements 8.3**
  - [x] 7.4 Write property test for legacy vocabulary migration round trip
    - **Property 8: Legacy vocabulary migration round trip**
    - **Validates: Requirements 8.4**
  - [x] 7.5 Write property test for migration failure preserving legacy data
    - **Property 10: Migration failure preserves legacy data**
    - **Validates: Requirements 8.5**

- [x] 8. Build LanguageSelector UI component
  - [x] 8.1 Create `client/src/components/LanguageSelector.tsx`
    - Props: `{ languages: LanguageProfile[]; activeLanguage: LanguageProfile; onSelect: (code: string) => void }`
    - Render trigger `<button aria-label="Select language">` showing active language flag + name
    - Render `<ul role="listbox">` dropdown with `<li role="option" aria-selected>` per language
    - Keyboard: `Enter`/`Space` opens, arrow keys navigate, `Escape` closes
    - _Requirements: 6.1, 6.2, 6.4_
  - [x] 8.2 Write unit test for LanguageSelector rendering
    - Assert all supported languages appear as options
    - Assert active language is marked `aria-selected="true"`
    - _Requirements: 6.1, 6.2_

- [x] 9. Update NavBar to include LanguageSelector
  - [x] 9.1 Update `client/src/components/NavBar.tsx`
    - Import `useLanguage` from `LanguageContext` and `LanguageSelector`
    - Render `<LanguageSelector>` inside the navbar, wired to `setActiveLanguage`
    - Update brand label to be language-aware (e.g. show active language flag + "Learning")
    - _Requirements: 1.4, 6.1, 6.3_
  - [x] 9.2 Write property test for dashboard data reflecting active language
    - **Property 6: Dashboard data reflects active language**
    - **Validates: Requirements 6.5**

- [x] 10. Update pages to use language-scoped services
  - [x] 10.1 Update `client/src/pages/LessonList.tsx` to pass `languageCode` from `useLanguage()` to `getLessonsForTier`
    - _Requirements: 2.3, 1.3_
  - [x] 10.2 Update `client/src/pages/LessonPlayer.tsx` to pass `ttsLocale` from `useLanguage()` to `getAudioSource`
    - _Requirements: 5.1_
  - [x] 10.3 Update `client/src/pages/Dashboard.tsx` to load progress via `loadProgress(languageCode)` and display language-specific data
    - _Requirements: 3.3, 6.5_
  - [x] 10.4 Update `client/src/pages/ProgressPage.tsx` to use `loadProgress(languageCode)` and `persistProgress(state, languageCode)`
    - _Requirements: 3.1, 3.4_
  - [x] 10.5 Update `client/src/pages/VocabularyPage.tsx` to use `loadVocabulary(languageCode)` and `loadVocabularyState(languageCode)`
    - _Requirements: 3.2, 2.4_
  - [x] 10.6 Add first-launch flow: if `tla_active_language` is absent, render `LanguageSelector` as a full-screen prompt before any lesson content
    - _Requirements: 1.2_
  - [x] 10.7 Write unit test for first-launch flow
    - Verify that with no `tla_active_language` key the app renders the language selection prompt before lesson content
    - _Requirements: 1.2_

- [x] 11. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 12. Migrate Tagalog content to language-scoped paths
  - [x] 12.1 Update `setup.sh` to copy `content/lessons/{tier}/` → `content/lessons/tagalog/{tier}/` for A2, B1, B2
    - Also copy `content/vocabulary/master-word-list.json` → `content/vocabulary/tagalog/master-word-list.json`
    - Update each copied Tagalog `WordEntry` JSON to add `"languageCode": "tagalog"` and `"targetWord"` mirroring the existing `"tagalog"` field
    - _Requirements: 8.1, 8.2_
  - [x] 12.2 Create directory scaffolding for Dutch content: `content/lessons/dutch/{a2,b1,b2}/` and `content/vocabulary/dutch/`
    - _Requirements: 2.1, 2.2_

- [x] 13. Create Dutch vocabulary content
  - [x] 13.1 Create `content/vocabulary/dutch/master-word-list.json` with at least 30 entries
    - Each entry: `id`, `languageCode: "dutch"`, `targetWord` (Dutch), `english`, `exampleSentence`, `exampleSentenceTranslation`, `cefr`, `topic`, `phoneticTranscription`
    - Cover A2, B1, B2 CEFR levels and multiple topics
    - _Requirements: 4.2_

- [x] 14. Create Dutch lesson content
  - [x] 14.1 Create 10 Dutch A2 lessons in `content/lessons/dutch/a2/lesson-001.json` through `lesson-010.json`
    - Include vocabulary, grammar, reading, and conversation types
    - Grammar lessons must include `grammarRule` with at least 3 examples and at least 5 exercises
    - Include at least 2 reading lessons with `readingPassage`
    - _Requirements: 4.1, 4.3, 4.4, 4.5, 2.5_
  - [x] 14.2 Create 10 Dutch B1 lessons in `content/lessons/dutch/b1/lesson-001.json` through `lesson-010.json`
    - Same structural requirements as A2, with B1-appropriate content complexity
    - _Requirements: 4.1, 4.3, 4.4, 4.5, 2.5_
  - [x] 14.3 Create 10 Dutch B2 lessons in `content/lessons/dutch/b2/lesson-001.json` through `lesson-010.json`
    - Same structural requirements as A2/B1, with B2-appropriate content complexity
    - _Requirements: 4.1, 4.3, 4.4, 4.5, 2.5_

- [x] 15. Extend content-validation unit tests for Dutch
  - [x] 15.1 Update `client/src/__tests__/content-validation.unit.test.ts` to add Dutch content checks
    - Add `import.meta.glob` imports for `content/lessons/dutch/{a2,b1,b2}/*.json`
    - Assert Dutch A2, B1, B2 each have >= 10 lessons
    - Assert Dutch vocabulary has >= 30 entries
    - Assert Dutch tiers each have >= 2 reading lessons
    - Assert Dutch tiers each have all four exercise types
    - _Requirements: 4.1, 4.2, 2.5_

- [x] 16. Write property-based test files
  - [x] 16.1 Create `client/src/__tests__/language-manager.property.test.ts` covering Properties 1–6
    - Property 1: Language_Profile structural completeness
    - Property 2: Content path scoping
    - Property 3: Storage key scoping
    - Property 4: Language switch preserves other language state
    - Property 5: TTS locale matches active language
    - Property 6: Dashboard data reflects active language
    - Use `fc.assert` with `numRuns: 100` per property
    - _Requirements: 7.3, 2.1, 2.2, 3.1, 3.2, 1.5, 3.3, 3.4, 5.1–5.4, 6.5_
  - [x] 16.2 Create `client/src/__tests__/migration.property.test.ts` covering Properties 7–10
    - Property 7: Legacy progress migration round trip
    - Property 8: Legacy vocabulary migration round trip
    - Property 9: Corrupted language-scoped storage yields fresh state
    - Property 10: Migration failure preserves legacy data
    - Use `fc.assert` with `numRuns: 100` per property
    - _Requirements: 8.3, 8.4, 8.5, 3.5_

- [x] 17. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Property tests in tasks 16.1 and 16.2 consolidate all properties; the `*` sub-tasks in earlier tasks are the per-property stubs that feed into those files
- Each task references specific requirements for traceability
- The `setup.sh` migration (task 12.1) handles file-system content migration; the `migrateLocalStorageLegacyKeys()` utility (task 7.1) handles runtime localStorage migration
- Adding a third language in the future requires only: a new entry in `client/src/config/languages.ts` and new content files under `content/lessons/{lang}/` and `content/vocabulary/{lang}/`
