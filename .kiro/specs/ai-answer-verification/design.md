# Design Document: AI Answer Verification & Exercise Generation

## Overview

This feature adds AI-powered answer verification, dynamic exercise generation, and proficiency tracking to the Tagalog learning app. The system introduces two new server-side API endpoints (`/api/verify-answer` and `/api/generate-exercise`) that communicate with an external AI model, a client-side verification service that integrates with the existing `LessonPlayer` and `quizEngine`, a proficiency tracking module that assesses CEFR levels from quiz performance, and dashboard enhancements to display proficiency data.

The existing architecture is a monorepo with an Express server (`server/`) serving a React SPA (`client/`). The server currently only serves static content. This feature extends it with AI-backed endpoints while keeping the client resilient through fallback to local exact matching when the server is unavailable.

### Key Design Decisions

1. **Server-side AI calls only**: API keys never reach the client. The server proxies all AI model interactions.
2. **Graceful degradation**: Every AI-dependent path has a fallback. Verification falls back to exact matching; generation returns a 503 with retry guidance.
3. **Existing schema reuse**: Generated exercises conform to the existing `Exercise` type, so all current exercise components render them without modification.
4. **Client-side proficiency**: Proficiency assessment runs entirely in the client using localStorage, consistent with the existing `progressTracker` pattern. No server-side user state is needed.
5. **Rate limiting via in-memory store**: Simple IP-based rate limiting using an in-memory map, appropriate for the single-server deployment model.

## Architecture

```mermaid
graph TD
    subgraph Client [React SPA]
        LP[LessonPlayer]
        QE[quizEngine]
        VS[verificationService]
        EG[exerciseGeneratorClient]
        PT[proficiencyTracker]
        PP[ProgressPage]
        DB[Dashboard]
    end

    subgraph Server [Express Server]
        VA[/api/verify-answer]
        GE[/api/generate-exercise]
        PC[promptConstructor]
        EV[exerciseValidator]
        RL[rateLimiter middleware]
    end

    AI[AI Model API]

    LP -->|submit answer| VS
    VS -->|POST| VA
    VS -->|fallback| QE
    VA --> PC
    PC --> AI
    VA -->|Verification_Result| VS

    LP -->|request exercise| EG
    EG -->|POST| GE
    GE --> PC
    GE --> EV
    PC --> AI
    EV -->|validated| GE
    GE -->|Generated_Exercise| EG

    LP --> QE
    LP --> PT
    PT --> PP
    PT --> DB
    RL --> VA
    RL --> GE
```

### Request Flow: Answer Verification

```mermaid
sequenceDiagram
    participant L as LessonPlayer
    participant V as verificationService
    participant S as /api/verify-answer
    participant AI as AI Model

    L->>V: submitForVerification(exercise, answer)
    V->>S: POST {exerciseType, prompt, correctAnswer, submittedAnswer}
    S->>S: Validate request fields
    alt multiple_choice type
        S->>S: Exact match (no AI call)
    else translation/fill_in_blank/sentence_reorder
        S->>AI: Constructed prompt
        AI-->>S: {correct, confidenceScore, feedback}
    end
    S-->>V: Verification_Result
    V-->>L: {correct, confidenceScore, feedback, correctAnswer}
    alt Network/server error
        V->>V: fallback to quizEngine.evaluateAnswer()
        V-->>L: local result with fallbackUsed: true
    end
```

## Components and Interfaces

### Server Components

#### 1. `server/src/routes/verify.ts` — Verification Endpoint

Express router handling `POST /api/verify-answer`.

```typescript
interface VerificationRequest {
  exerciseType: ExerciseType;
  prompt: string;
  correctAnswer: string | string[];
  submittedAnswer: string | string[];
}

interface VerificationResult {
  correct: boolean;
  confidenceScore: number; // 0–1
  feedback: string;        // max 200 chars
  correctAnswer: string | string[];
  fallbackUsed: boolean;
}
```

#### 2. `server/src/routes/generate.ts` — Generation Endpoint

Express router handling `POST /api/generate-exercise`.

```typescript
interface GenerationRequest {
  exerciseType: ExerciseType;
  tier: 'A2' | 'B1' | 'B2';
  topic: string;
  vocabularyScope?: string[];
  proficiencyScore?: number; // 0–100, from client
}

// Response conforms to the existing Exercise interface
// with id format: gen-{type}-{timestamp}
```

#### 3. `server/src/services/promptConstructor.ts` — Prompt Builder

Builds AI model prompts for both verification and generation. Separate functions per exercise type and operation (verify vs. generate).

```typescript
function buildVerificationPrompt(req: VerificationRequest): string;
function buildGenerationPrompt(req: GenerationRequest): string;
```

#### 4. `server/src/services/aiClient.ts` — AI Model Client

Wraps the external AI model API call. Reads `AI_MODEL_API_KEY` and `AI_MODEL_ID` from environment variables. Handles timeouts and error mapping.

```typescript
interface AIClientConfig {
  apiKey: string;
  modelId: string;
  timeoutMs: number;
}

function callAIModel(prompt: string, config: AIClientConfig): Promise<string>;
```

#### 5. `server/src/services/exerciseValidator.ts` — Generated Exercise Validator

Validates AI model output conforms to the `Exercise` schema before returning to client.

```typescript
function validateGeneratedExercise(raw: unknown, exerciseType: ExerciseType): Exercise | null;
```

#### 6. `server/src/middleware/rateLimiter.ts` — Rate Limiter

In-memory IP-based rate limiter. 30 requests/minute per IP. Returns 429 with `Retry-After` header when exceeded.

```typescript
function createRateLimiter(maxRequests: number, windowMs: number): express.RequestHandler;
```

### Client Components

#### 7. `client/src/services/verificationService.ts` — Verification Client

Sends answers to the server for AI verification, falls back to local `evaluateAnswer` on failure.

```typescript
interface VerificationResult {
  correct: boolean;
  confidenceScore: number;
  feedback: string;
  correctAnswer: string | string[];
  fallbackUsed: boolean;
}

async function verifyAnswer(
  exercise: Exercise,
  submittedAnswer: string | string[]
): Promise<VerificationResult>;
```

#### 8. `client/src/services/exerciseGeneratorClient.ts` — Generation Client

Sends generation requests to the server, returns `Exercise` objects or throws on failure.

```typescript
async function generateExercise(
  exerciseType: ExerciseType,
  tier: 'A2' | 'B1' | 'B2',
  topic: string,
  vocabularyScope?: string[],
  proficiencyScore?: number
): Promise<Exercise>;
```

#### 9. `client/src/services/proficiencyTracker.ts` — Proficiency Tracker

Computes and persists proficiency assessments to localStorage.

```typescript
interface ProficiencyAssessment {
  tierScores: Record<'A2' | 'B1' | 'B2', number | null>; // null = insufficient data
  currentLevel: 'A2' | 'B1' | 'B2';
  transitions: LevelTransition[];
}

interface LevelTransition {
  timestamp: string;
  fromTier: 'A2' | 'B1' | 'B2';
  toTier: 'A2' | 'B1' | 'B2';
  reason: 'promotion' | 'review_recommendation';
}

function computeProficiencyScore(
  tier: 'A2' | 'B1' | 'B2',
  quizScores: number[],
  tierCompletion: number
): number;

function assessProficiency(
  progressState: ProgressState,
  existingAssessment: ProficiencyAssessment | null
): ProficiencyAssessment;

function checkLevelTransition(
  assessment: ProficiencyAssessment,
  currentTier: 'A2' | 'B1' | 'B2',
  quizCountPerTier: Record<string, number>
): LevelTransition | null;
```

## Data Models

### Extended Types (`client/src/types/index.ts`)

```typescript
// Add to existing AnswerResult
export interface AnswerResult {
  correct: boolean;
  correctAnswer: string | string[];
  explanation: string;
  confidenceScore?: number;  // NEW: 0–1 from AI verification
  feedback?: string;         // NEW: AI-generated feedback text
  fallbackUsed?: boolean;    // NEW: true if local matching was used
}

// New: Proficiency types
export interface ProficiencyAssessment {
  tierScores: Record<'A2' | 'B1' | 'B2', number | null>;
  currentLevel: 'A2' | 'B1' | 'B2';
  transitions: LevelTransition[];
}

export interface LevelTransition {
  timestamp: string;
  fromTier: 'A2' | 'B1' | 'B2';
  toTier: 'A2' | 'B1' | 'B2';
  reason: 'promotion' | 'review_recommendation';
}

// Extend ProgressState
export interface ProgressState {
  // ... existing fields ...
  quizScoresPerTier?: Record<'A2' | 'B1' | 'B2', number[]>; // NEW: all scores per tier
  proficiency?: ProficiencyAssessment;                        // NEW
}
```

### Server-Side Types (`server/src/types.ts`)

```typescript
export type ExerciseType = 'multiple_choice' | 'fill_in_blank' | 'translation' | 'sentence_reorder';

export interface VerificationRequest {
  exerciseType: ExerciseType;
  prompt: string;
  correctAnswer: string | string[];
  submittedAnswer: string | string[];
}

export interface VerificationResult {
  correct: boolean;
  confidenceScore: number;
  feedback: string;
  correctAnswer: string | string[];
  fallbackUsed: boolean;
}

export interface GenerationRequest {
  exerciseType: ExerciseType;
  tier: 'A2' | 'B1' | 'B2';
  topic: string;
  vocabularyScope?: string[];
  proficiencyScore?: number;
}

export interface Exercise {
  id: string;
  type: ExerciseType;
  prompt: string;
  options?: string[];
  correctAnswer: string | string[];
  explanation: string;
}
```

### localStorage Keys

| Key | Content |
|-----|---------|
| `tla_progress_{lang}` | Extended `ProgressState` with `quizScoresPerTier` and `proficiency` fields |

No new localStorage keys are introduced. Proficiency data is stored within the existing `ProgressState` object to maintain a single source of truth.

