# Design Document: Multi-Language Support

## Overview

This feature extends the Tagalog learning app to support multiple target languages. The first addition is Dutch alongside the existing Tagalog content. The change is additive: a new `Language_Manager` configuration layer is introduced, content paths and localStorage keys become language-scoped, and a `LanguageSelector` component is added to the navigation. All existing Tagalog content and progress is migrated automatically on first run.

The guiding principle is that adding a third language in the future should require only a new entry in the language configuration and new content files — no changes to `Lesson_Manager`, `Vocabulary_Bank`, `Progress_Tracker`, or `Quiz_Engine`.

### Technology Stack (unchanged)

- Frontend: React (TypeScript) + Vite
- Backend: Node.js + Express (TypeScript)
- Storage: Browser localStorage (progress/vocabulary), JSON files on disk (content)
- Audio: Pre-recorded MP3 + Web Speech API TTS fallback
- Property-Based Testing: fast-check
- Unit Testing: Vitest

---

## Architecture

The existing client-heavy architecture is preserved. The main structural change is the introduction of a `LanguageManager` singleton on the client that holds the active language and exposes language-scoped helpers used by all services.

```mermaid
graph TD
    Browser["Browser (React SPA)"]
    LangMgr["LanguageManager\n(config + active language)"]
    Services["Services\n(lessonManager, progressTracker,\nvocabularyBank, audioPlayer)"]
    Server["Express Server"]
    FS["Filesystem\ncontent/lessons/{lang}/{tier}/\ncontent/vocabulary/{lang}/"]
    LS["localStorage\ntla_progress_{lang}\ntla_vocabulary_{lang}"]

    Browser --> LangMgr
    LangMgr --> Services
    Services -->|"HTTP GET /api/content/{lang}/..."| Server
    Server --> FS
    Services --> LS
```

### Migration Flow (first run)

```mermaid
sequenceDiagram
    participant App
    participant LS as localStorage
    participant Setup as setup.sh / migration

    App->>LS: check for legacy key tla_progress
    alt legacy key exists
        App->>LS: copy to tla_progress_tagalog
        App->>LS: remove tla_progress
    end
    App->>LS: check for legacy key tla_vocabulary
    alt legacy key exists
        App->>LS: copy to tla_vocabulary_tagalog
        App->>LS: remove tla_vocabulary
    end
```

---

## Components and Interfaces

### LanguageProfile and LanguageManager

The single source of truth for all supported languages. All other components derive their behavior from this configuration.

```typescript
interface LanguageProfile {
  code: string;        // e.g. 'tagalog', 'dutch'
  displayName: string; // e.g. 'Tagalog', 'Dutch'
  ttsLocale: string;   // e.g. 'fil-PH', 'nl-NL'
  flag?: string;       // optional emoji flag for UI
}

// The single configuration array — add a new entry here to support a new language
const SUPPORTED_LANGUAGES: LanguageProfile[] = [
  { code: 'tagalog', displayName: 'Tagalog', ttsLocale: 'fil-PH', flag: '🇵🇭' },
  { code: 'dutch',   displayName: 'Dutch',   ttsLocale: 'nl-NL',  flag: '🇳🇱' },
];

interface LanguageManager {
  getSupportedLanguages(): LanguageProfile[];
  getActiveLanguage(): LanguageProfile;
  setActiveLanguage(code: string): void;
  getProgressKey(): string;      // returns `tla_progress_${code}`
  getVocabularyKey(): string;    // returns `tla_vocabulary_${code}`
  getContentBasePath(): string;  // returns `/${code}`
}
```

The `LanguageManager` is implemented as a React context (`LanguageContext`) so the active language is available throughout the component tree without prop drilling.

### Content_Router (server-side)

The Express content router gains a `language` path segment. All path construction is centralized here.

```typescript
// New routes (language-scoped)
GET /api/content/:lang/lessons/:tier        → content/lessons/{lang}/{tier}/*.json
GET /api/content/:lang/lessons/:tier/:id    → single lesson file
GET /api/content/:lang/vocabulary           → content/vocabulary/{lang}/master-word-list.json

// Legacy routes (kept for backward compatibility during migration window)
GET /api/content/lessons/:tier              → redirects to /api/content/tagalog/lessons/:tier
GET /api/content/vocabulary                 → redirects to /api/content/tagalog/vocabulary
```

### LanguageSelector Component

A new UI component added to `NavBar`. It renders the active language name and a dropdown of all supported languages.

```typescript
interface LanguageSelectorProps {
  languages: LanguageProfile[];
  activeLanguage: LanguageProfile;
  onSelect: (code: string) => void;
}
```

Accessibility requirements:
- Uses a `<button>` to open a `<ul role="listbox">` dropdown
- Each option is a `<li role="option">` with `aria-selected`
- Keyboard: `Enter`/`Space` opens, arrow keys navigate, `Escape` closes
- `aria-label="Select language"` on the trigger button

### Updated Service Signatures

Services that previously used hard-coded storage keys or content paths now accept a `languageCode` parameter or read it from `LanguageManager`.

```typescript
// progressTracker.ts
function persistProgress(state: ProgressState, languageCode: string): void
function loadProgress(languageCode: string): ProgressState | null

// vocabularyBank.ts
async function loadVocabulary(languageCode: string): Promise<Record<string, WordEntry>>
function persistVocabularyState(state: VocabularyBankState, languageCode: string): void
function loadVocabularyState(languageCode: string): VocabularyBankState

// lessonManager.ts
async function getLessonsForTier(tier: 'A2' | 'B1' | 'B2', languageCode: string): Promise<Lesson[]>

// audioPlayer.ts
function getAudioSource(entry: WordEntry, ttsLocale: string): AudioSource
```

### Migration Utility

A client-side migration function runs once on app startup (before any language is selected):

```typescript
function migrateLocalStorageLegacyKeys(): { migrated: boolean; error?: string } {
  // Migrates tla_progress → tla_progress_tagalog
  // Migrates tla_vocabulary → tla_vocabulary_tagalog
  // Returns { migrated: true } on success, { migrated: false, error } on failure
  // On failure: legacy keys are left intact
}
```

---

## Data Models

### Language-Scoped Content Paths

```
content/
  lessons/
    tagalog/
      a2/  lesson-001.json ... lesson-010.json
      b1/  lesson-001.json ... lesson-010.json
      b2/  lesson-001.json ... lesson-010.json
    dutch/
      a2/  lesson-001.json ... lesson-010.json
      b1/  lesson-001.json ... lesson-010.json
      b2/  lesson-001.json ... lesson-010.json
  vocabulary/
    tagalog/  master-word-list.json
    dutch/    master-word-list.json
```

### Language-Scoped localStorage Keys

| Key pattern | Type | Description |
|---|---|---|
| `tla_progress_{lang}` | `ProgressState` | Progress for a specific language |
| `tla_vocabulary_{lang}` | `VocabularyBankState` | Vocabulary state for a specific language |
| `tla_active_language` | `string` | The last selected language code |

### WordEntry Extension

The `WordEntry` type gains a `languageCode` field to make entries self-describing:

```typescript
interface WordEntry {
  id: string;
  languageCode: string;          // NEW: 'tagalog' | 'dutch' | ...
  targetWord: string;            // replaces tagalog-specific 'tagalog' field
  english: string;
  exampleSentence: string;
  exampleSentenceTranslation: string;
  cefr: 'A2' | 'B1' | 'B2';
  topic: string;
  audioFile?: string;
  phoneticTranscription: string;
}
```

> Note: The existing `tagalog` field on `WordEntry` is aliased to `targetWord` during migration. Existing Tagalog content files are updated by `setup.sh` to use `targetWord`.

### LanguageProfile Configuration (client-side)

Stored in `client/src/config/languages.ts` — the single file that must be edited to add a new language:

```typescript
export const SUPPORTED_LANGUAGES: LanguageProfile[] = [
  { code: 'tagalog', displayName: 'Tagalog', ttsLocale: 'fil-PH', flag: '🇵🇭' },
  { code: 'dutch',   displayName: 'Dutch',   ttsLocale: 'nl-NL',  flag: '🇳🇱' },
];
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Language_Profile structural completeness

*For any* `LanguageProfile` in the supported languages configuration, the profile should have a non-empty `code`, a non-empty `displayName`, and a non-empty `ttsLocale`.

**Validates: Requirements 7.3**

---

### Property 2: Content path scoping

*For any* language code and CEFR tier, the lesson path constructed by `Content_Router` should contain the language code as a path segment and match the pattern `content/lessons/{language_code}/{tier}/`. Similarly, the vocabulary path should match `content/vocabulary/{language_code}/master-word-list.json`.

**Validates: Requirements 2.1, 2.2**

---

### Property 3: Storage key scoping

*For any* language code, the progress key returned by `LanguageManager.getProgressKey()` should equal `tla_progress_{language_code}`, and the vocabulary key returned by `LanguageManager.getVocabularyKey()` should equal `tla_vocabulary_{language_code}`.

**Validates: Requirements 3.1, 3.2**

---

### Property 4: Language switch preserves other language state

*For any* two distinct language codes A and B, switching the active language from A to B and then performing any write operation (lesson completion, vocabulary update) should leave the stored state under the key for language A unchanged.

**Validates: Requirements 1.5, 3.3, 3.4**

---

### Property 5: TTS locale matches active language

*For any* `LanguageProfile` and any `WordEntry` without a pre-recorded audio file, the `AudioSource` returned by `getAudioSource(entry, profile.ttsLocale)` should be of type `tts` with `lang` equal to `profile.ttsLocale`.

**Validates: Requirements 5.1, 5.2, 5.3, 5.4**

---

### Property 6: Dashboard data reflects active language

*For any* language code and its corresponding `ProgressState`, the dashboard data returned by `getDashboardData(state)` should reflect the `currentTier`, `lastLessonAccessed`, and `vocabularyCount` from that language's progress state — not from any other language's state.

**Validates: Requirements 6.5**

---

### Property 7: Legacy progress migration round trip

*For any* valid `ProgressState` stored under the legacy key `tla_progress`, after calling `migrateLocalStorageLegacyKeys()` the same state should be retrievable under `tla_progress_tagalog` and the legacy key `tla_progress` should no longer exist.

**Validates: Requirements 8.3**

---

### Property 8: Legacy vocabulary migration round trip

*For any* valid `VocabularyBankState` stored under the legacy key `tla_vocabulary`, after calling `migrateLocalStorageLegacyKeys()` the same state should be retrievable under `tla_vocabulary_tagalog` and the legacy key `tla_vocabulary` should no longer exist.

**Validates: Requirements 8.4**

---

### Property 9: Corrupted language-scoped storage yields fresh state

*For any* language code and any invalid or malformed string stored under `tla_progress_{language_code}`, calling `loadProgress(languageCode)` should return `null` (triggering fresh state initialization) rather than throwing an error.

**Validates: Requirements 3.5** *(edge case)*

---

### Property 10: Migration failure preserves legacy data

*For any* valid state stored under the legacy key `tla_progress`, if `migrateLocalStorageLegacyKeys()` encounters an error during migration, the legacy key `tla_progress` should still be present with its original value after the call returns.

**Validates: Requirements 8.5** *(edge case)*

---

## Error Handling

### Language Selection Errors

- If `tla_active_language` is missing or contains an unrecognized code: default to `tagalog` and show the language selector prompt.
- If the language configuration array is empty (misconfiguration): throw at startup with a clear error message rather than silently failing.

### Content Loading Errors

- If `/api/content/:lang/lessons/:tier` returns 404 (language directory does not exist): display an error message with a suggestion to run `setup.sh` to initialize content for that language.
- If a lesson JSON is malformed: skip that lesson and log a warning; do not crash the lesson list.

### Migration Errors

- If reading the legacy key succeeds but writing the new key fails (e.g. quota exceeded): leave the legacy key intact, set `migrated: false`, and display a toast notification.
- If the legacy key contains invalid JSON: skip migration for that key, leave it intact, and notify the learner.

### Audio Errors (language-aware)

- If TTS is requested with a locale not supported by the browser's speech synthesis engine: fall back to phonetic transcription display. The `getAudioSource` function always returns a non-null source.

### Storage Errors

- All `localStorage` reads are wrapped in try/catch. Any parse failure returns `null` / empty state.
- `localStorage.setItem` quota errors are caught and surfaced as toast warnings without crashing.

---

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required and complementary:

- **Unit tests**: specific examples, content validation counts, migration scenarios, integration points
- **Property tests**: universal invariants across randomly generated inputs (language codes, word entries, progress states)

### Property-Based Testing

**Library**: `fast-check` (already used in the project)

Each correctness property maps to exactly one property-based test. Minimum 100 iterations per test.

Tag format:
```
// Feature: multi-language-support, Property N: <property_text>
```

Example:

```typescript
// Feature: multi-language-support, Property 3: Storage key scoping
it('progress key equals tla_progress_{code}', () => {
  fc.assert(
    fc.property(fc.string({ minLength: 1 }), (code) => {
      const manager = createLanguageManager(code);
      return manager.getProgressKey() === `tla_progress_${code}`;
    }),
    { numRuns: 100 }
  );
});
```

Properties to implement as property-based tests:
- Property 1: Language_Profile structural completeness
- Property 2: Content path scoping
- Property 3: Storage key scoping
- Property 4: Language switch preserves other language state
- Property 5: TTS locale matches active language
- Property 6: Dashboard data reflects active language
- Property 7: Legacy progress migration round trip
- Property 8: Legacy vocabulary migration round trip
- Property 9: Corrupted language-scoped storage yields fresh state (edge case)
- Property 10: Migration failure preserves legacy data (edge case)

### Unit Tests

Unit tests focus on:

- **Content validation**: For each supported language and tier, assert >= 10 lesson files exist. Assert Dutch vocabulary has >= 30 entries.
- **Language selector rendering**: Assert the `LanguageSelector` renders all supported languages as options.
- **Migration examples**: Verify that a known legacy state is correctly migrated to the new key format.
- **Legacy API redirect**: Verify that the legacy `/api/content/lessons/:tier` route redirects to the Tagalog-scoped path.
- **First-launch flow**: Verify that with no `tla_active_language` key, the app renders the language selection prompt before lesson content.

### Test File Structure

New test files added alongside existing ones:

```
client/src/__tests__/
  language-manager.property.test.ts   ← Properties 1–6
  migration.property.test.ts          ← Properties 7–10
  content-validation.unit.test.ts     ← extended with Dutch content checks
```
