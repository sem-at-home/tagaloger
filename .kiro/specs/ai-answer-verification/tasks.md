# Implementation Plan: AI Answer Verification & Exercise Generation

## Overview

This plan implements AI-powered answer verification, dynamic exercise generation, and proficiency tracking. Work proceeds server-side first (types, middleware, services, routes), then client-side (services, type extensions, UI integration), and finally dashboard enhancements. Each task builds incrementally on the previous.

## Tasks

- [x] 1. Define server-side types and AI client infrastructure
  - [x] 1.1 Create `server/src/types.ts` with shared server types
    - Define `ExerciseType`, `VerificationRequest`, `VerificationResult`, `GenerationRequest`, and `Exercise` interfaces
    - _Requirements: 1.1, 1.2, 8.1, 8.2_
  - [x] 1.2 Create `server/src/services/aiClient.ts`
    - Implement `callAIModel(prompt, config)` that reads `AI_MODEL_API_KEY` and `AI_MODEL_ID` from env vars
    - Handle timeouts (5s default) and error mapping
    - Log a warning at startup if `AI_MODEL_API_KEY` is not set
    - Never expose the API key in responses or logs
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 1.5_
  - [x] 1.3 Write unit tests for `aiClient`
    - Test timeout handling, missing API key warning, error mapping
    - _Requirements: 6.1, 6.3_

- [x] 2. Implement rate limiter middleware
  - [x] 2.1 Create `server/src/middleware/rateLimiter.ts`
    - Implement `createRateLimiter(maxRequests, windowMs)` as Express middleware
    - Use in-memory IP-based tracking (Map with sliding window)
    - Return HTTP 429 with `Retry-After` header when limit exceeded
    - Default: 30 requests/minute per IP
    - _Requirements: 7.2, 7.3_
  - [x] 2.2 Write unit tests for rate limiter
    - Test that requests within limit pass through
    - Test that exceeding limit returns 429 with Retry-After header
    - _Requirements: 7.2, 7.3_

- [x] 3. Implement prompt constructor service
  - [x] 3.1 Create `server/src/services/promptConstructor.ts`
    - Implement `buildVerificationPrompt(req)` with per-exercise-type prompt templates
    - For translation: include source text, expected translation, learner translation; instruct AI to accept semantic equivalents
    - For fill_in_blank: include sentence with blank, expected answer, learner answer; accept grammatically correct alternatives
    - For sentence_reorder: include target sentence, learner ordering; accept valid reorderings preserving meaning
    - For multiple_choice: return null (no AI call needed, use exact match)
    - Instruct AI to return JSON with `correct`, `confidenceScore`, `feedback` fields
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_
  - [x] 3.2 Implement `buildGenerationPrompt(req)` in the same file
    - Include CEFR tier, lesson topic, target language name, and exercise type
    - Per-type instructions: translation (source + correct translation), fill_in_blank (sentence with one blank + answer), multiple_choice (question + 4 options + correct), sentence_reorder (target sentence + word set)
    - When vocabularyScope provided, instruct AI to incorporate those words
    - When proficiencyScore < 50, instruct AI to use foundational vocabulary and simple patterns
    - When proficiencyScore >= 80, instruct AI to use advanced vocabulary and complex structures
    - Instruct AI to return JSON conforming to Exercise schema
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 15.2, 15.3, 15.4_
  - [x] 3.3 Write unit tests for prompt constructor
    - Verify each exercise type produces correct prompt structure
    - Verify multiple_choice verification returns null (no AI call)
    - Verify proficiency-based prompt adjustments
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 9.1, 15.3, 15.4_

- [x] 4. Implement verification endpoint
  - [x] 4.1 Create `server/src/routes/verify.ts`
    - Express router for `POST /api/verify-answer`
    - Validate required fields (exerciseType, prompt, correctAnswer, submittedAnswer); return 400 if missing
    - Reject submitted answers exceeding 500 characters with 400
    - For multiple_choice: exact match without AI call
    - For other types: call AI via promptConstructor + aiClient
    - Parse AI response into VerificationResult with correct, confidenceScore (0–1), feedback (max 200 chars), correctAnswer, fallbackUsed
    - On AI failure/timeout: fall back to exact string matching with `fallbackUsed: true`
    - Complete within 5 seconds
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.4, 4.1, 4.2, 4.3, 4.4, 7.1_
  - [x] 4.2 Register verify route and rate limiter in `server/src/index.ts`
    - Mount `/api/verify-answer` with rate limiter middleware
    - _Requirements: 7.2_
  - [x] 4.3 Write integration tests for verify endpoint
    - Test valid request returns VerificationResult shape
    - Test missing fields returns 400
    - Test answer > 500 chars returns 400
    - Test multiple_choice uses exact match (no AI)
    - Test AI failure triggers fallback
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 7.1_

- [x] 5. Checkpoint - Ensure all server verification tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement exercise validator and generation endpoint
  - [x] 6.1 Create `server/src/services/exerciseValidator.ts`
    - Implement `validateGeneratedExercise(raw, exerciseType)` returning `Exercise | null`
    - Validate required fields: id, type, prompt, correctAnswer, explanation
    - For multiple_choice: options array has exactly 4 items, correctAnswer matches one option
    - For sentence_reorder: correctAnswer array and options array contain same word set
    - For fill_in_blank: prompt contains exactly one blank placeholder
    - Assign unique id: `gen-{type}-{timestamp}`
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.6_
  - [x] 6.2 Create `server/src/routes/generate.ts`
    - Express router for `POST /api/generate-exercise`
    - Validate required fields (exerciseType, tier, topic); return 400 if missing or unsupported type
    - Call AI via promptConstructor + aiClient
    - Validate AI response with exerciseValidator
    - On validation failure: retry once with same params; if still fails return 502
    - On AI failure/timeout: return 503 with `retryAfter` field
    - Complete within 8 seconds
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 10.5_
  - [x] 6.3 Register generate route in `server/src/index.ts`
    - Mount `/api/generate-exercise` with rate limiter middleware
    - _Requirements: 7.2_
  - [x] 6.4 Write integration tests for generate endpoint
    - Test valid request returns Exercise shape
    - Test missing fields returns 400
    - Test AI failure returns 503 with retryAfter
    - Test validation failure triggers retry then 502
    - _Requirements: 8.1, 8.5, 8.6, 10.5_

- [x] 7. Checkpoint - Ensure all server tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Extend client types and create verification service
  - [x] 8.1 Extend `client/src/types/index.ts`
    - Add `confidenceScore?`, `feedback?`, `fallbackUsed?` fields to `AnswerResult`
    - Add `ProficiencyAssessment` and `LevelTransition` interfaces
    - Add `quizScoresPerTier?` and `proficiency?` fields to `ProgressState`
    - _Requirements: 5.1, 12.5, 13.6_
  - [x] 8.2 Create `client/src/services/verificationService.ts`
    - Implement `verifyAnswer(exercise, submittedAnswer)` returning `VerificationResult`
    - POST to `/api/verify-answer` for translation and fill_in_blank types
    - For multiple_choice and sentence_reorder: delegate to local `evaluateAnswer`
    - On network error or 429: fall back to `evaluateAnswer` with `fallbackUsed: true`
    - _Requirements: 3.1, 3.4, 3.5, 7.4_
  - [x] 8.3 Write unit tests for verificationService
    - Test translation exercises call server
    - Test multiple_choice exercises use local evaluation
    - Test network error triggers fallback
    - _Requirements: 3.1, 3.4, 3.5_

- [x] 9. Create exercise generator client
  - [x] 9.1 Create `client/src/services/exerciseGeneratorClient.ts`
    - Implement `generateExercise(exerciseType, tier, topic, vocabularyScope?, proficiencyScore?)` returning `Promise<Exercise>`
    - POST to `/api/generate-exercise`
    - Include proficiencyScore from proficiency tracker when available
    - Throw on failure (caller handles UI)
    - _Requirements: 11.1, 15.1_
  - [x] 9.2 Write unit tests for exerciseGeneratorClient
    - Test successful generation returns Exercise
    - Test failure throws error
    - _Requirements: 11.1_

- [x] 10. Implement proficiency tracker
  - [x] 10.1 Create `client/src/services/proficiencyTracker.ts`
    - Implement `computeProficiencyScore(tier, quizScores, tierCompletion)`: weighted average (60% quiz avg, 40% completion)
    - Implement `assessProficiency(progressState, existingAssessment)`: compute per-tier scores, classify currentLevel as highest tier with score >= 70, default to starting level if no quiz history
    - Implement `checkLevelTransition(assessment, currentTier, quizCountPerTier)`: promote at score >= 80 (next tier exists, min 3 quizzes), recommend review at score < 50 (lower tier exists, min 3 quizzes)
    - Record transitions with timestamp, fromTier, toTier, reason
    - Persist assessment within ProgressState to localStorage
    - Recalculate on each quiz score recording
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 13.1, 13.3, 13.5, 13.6_
  - [x] 10.2 Write property tests for proficiency tracker
    - **Property 1: Proficiency score is always 0–100**
    - **Validates: Requirements 12.2**
  - [x] 10.3 Write property tests for level transitions
    - **Property 2: No transition triggered with fewer than 3 quizzes**
    - **Validates: Requirements 13.5**
  - [x] 10.4 Write unit tests for proficiency tracker
    - Test weighted average calculation
    - Test currentLevel classification (highest tier >= 70)
    - Test default to starting level with no history
    - Test promotion at 80+, review recommendation at < 50
    - _Requirements: 12.2, 12.3, 12.4, 13.1, 13.3_

- [x] 11. Checkpoint - Ensure all client service tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 12. Integrate verification into LessonPlayer
  - [x] 12.1 Update `client/src/pages/LessonPlayer.tsx` to use verificationService
    - For translation/fill_in_blank: call `verifyAnswer` instead of `evaluateAnswer`
    - Show loading indicator and disable submit button while verification is in progress
    - Display `feedback` text from VerificationResult alongside correct/incorrect status
    - Use `correct` field from VerificationResult for score calculation
    - Handle fallback gracefully (display result without error messaging)
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 5.1, 5.3_
  - [x] 12.2 Update score calculation to respect AI verification
    - Ensure `calculateScore` uses the `correct` field from VerificationResult for AI-verified exercises
    - Score remains 0–100 percentage
    - Fallback results treated equally (no penalty)
    - _Requirements: 5.1, 5.2, 5.3_

- [x] 13. Integrate exercise generation into LessonPlayer
  - [x] 13.1 Add "Generate Exercise" UI to LessonPlayer
    - Show generate button after all static exercises are completed
    - On click: call `generateExercise` with current lesson tier, topic, and proficiency score
    - Display loading indicator with "Generating exercise..." text, disable button
    - On failure: show message that generation is temporarily unavailable with retry option
    - _Requirements: 11.1, 11.3, 11.4, 15.1_
  - [x] 13.2 Render generated exercises and distinguish from static
    - Use existing exercise components (MultipleChoice, FillInBlank, Translation, SentenceReorder)
    - Add "AI Generated" badge/label to distinguish from static exercises
    - Submit generated exercise answers to verificationService for AI evaluation
    - _Requirements: 11.2, 11.5, 11.6_

- [x] 14. Integrate proficiency tracking into LessonPlayer and progress flow
  - [x] 14.1 Wire proficiency tracker into lesson completion flow
    - After quiz score is recorded, update `quizScoresPerTier` in ProgressState
    - Call `assessProficiency` and persist updated assessment
    - Call `checkLevelTransition` and handle result
    - On promotion: display congratulations notification offering to start new tier lessons
    - On review recommendation: display suggestion to revisit lower tier (non-forcing)
    - _Requirements: 12.1, 12.5, 12.6, 13.1, 13.2, 13.3, 13.4_

- [x] 15. Enhance ProgressPage and Dashboard with proficiency data
  - [x] 15.1 Update `client/src/pages/ProgressPage.tsx`
    - Display current assessed Proficiency_Level prominently alongside tier completion bars
    - Display per-tier proficiency score (0–100) as numeric value and visual progress indicator
    - Show "Not enough data" for tiers with insufficient quiz history
    - Display level transition history (date, previous level, new level)
    - _Requirements: 14.1, 14.2, 14.3, 14.4_
  - [x] 15.2 Update `client/src/pages/Dashboard.tsx`
    - Show current proficiency level on dashboard
    - _Requirements: 14.1_

- [x] 16. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- The design uses TypeScript throughout (server and client)
- Server tests use Jest (existing setup), client tests use Vitest with fast-check for property tests
