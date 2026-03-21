# Requirements Document

## Introduction

The Tagalog language learning app currently evaluates answers using exact string matching in the `quizEngine.ts` service. This works for multiple choice but fails for free-text exercises (translation, fill-in-the-blank) where multiple valid answers exist due to synonyms, alternate word order, acceptable spelling variations, and natural language nuance. This feature introduces an AI-powered answer verification service that evaluates learner answers using a language model, providing nuanced correctness judgments and constructive feedback for all exercise types.

Beyond answer verification, the AI model also dynamically generates exercises tailored to the learner's current proficiency level and lesson context. Instead of relying solely on static, pre-authored exercises, the system can produce translation, fill-in-the-blank, multiple choice, and sentence reorder questions on demand, adapting difficulty and vocabulary to the learner's progress. The system tracks learner proficiency across CEFR levels (A2, B1, B2) based on quiz performance and lesson completion, and uses this assessment to select appropriate content and recommend level transitions.

## Glossary

- **Verification_Service**: The server-side service that accepts a learner answer and exercise context, calls an AI model, and returns a structured verification result.
- **AI_Model**: The external large language model API (e.g., OpenAI, Anthropic, or Amazon Bedrock) used to evaluate answer correctness.
- **Verification_Result**: The structured response from the Verification_Service containing correctness status, confidence score, feedback text, and the canonical correct answer.
- **Quiz_Engine**: The existing client-side module (`quizEngine.ts`) that evaluates answers and calculates scores.
- **Exercise**: A single question within a lesson, having a type (multiple_choice, fill_in_blank, translation, sentence_reorder), a prompt, and a correct answer.
- **Learner**: The user of the Tagalog learning app who submits answers to exercises.
- **Confidence_Score**: A numeric value between 0 and 1 indicating how confident the AI_Model is in its correctness judgment.
- **Fallback_Evaluation**: The existing exact string matching logic used when the Verification_Service is unavailable.
- **Verification_Request**: The payload sent from the client to the Verification_Service containing the exercise context and the learner's submitted answer.
- **LessonPlayer**: The client-side page component that renders exercises and handles answer submission.
- **Question_Generator**: The server-side module within the Verification_Service that constructs prompts for the AI_Model to produce new exercises dynamically.
- **Generated_Exercise**: An Exercise produced by the Question_Generator at runtime, conforming to the same Exercise schema as static lesson exercises (id, type, prompt, options, correctAnswer, explanation).
- **Generation_Request**: The payload sent from the client to the Question_Generator endpoint containing the target exercise type, CEFR tier, lesson topic, and optional vocabulary scope.
- **Proficiency_Tracker**: The client-side module that assesses and records the learner's current CEFR proficiency level based on quiz scores, lesson completion rates, and AI-verified answer quality.
- **Proficiency_Level**: One of the CEFR tiers supported by the app: A2 (Elementary), B1 (Intermediate), or B2 (Upper-Intermediate).
- **Proficiency_Assessment**: A computed evaluation of the learner's current skill level, derived from recent quiz scores, tier completion percentages, and AI verification confidence scores.
- **Level_Transition**: The event of a learner being promoted or demoted to a different Proficiency_Level based on sustained performance thresholds.

## Requirements

### Requirement 1: Server-Side Verification Endpoint

**User Story:** As a developer, I want a server-side API endpoint that accepts exercise answers and returns AI-evaluated results, so that answer verification logic is centralized and the AI API key is kept secure.

#### Acceptance Criteria

1. WHEN a Verification_Request is received at the `/api/verify-answer` endpoint, THE Verification_Service SHALL accept a JSON body containing the exercise type, prompt, correct answer, and the learner's submitted answer.
2. WHEN a valid Verification_Request is received, THE Verification_Service SHALL return a Verification_Result containing a boolean `correct` field, a `confidenceScore` field (0 to 1), a `feedback` string, and the `correctAnswer` field.
3. IF the Verification_Request is missing required fields, THEN THE Verification_Service SHALL return an HTTP 400 response with a descriptive error message.
4. IF the AI_Model API call fails or times out, THEN THE Verification_Service SHALL fall back to exact string matching and include a `fallbackUsed: true` flag in the Verification_Result.
5. THE Verification_Service SHALL complete each verification request within 5 seconds, including AI_Model latency.

### Requirement 2: AI Model Prompt Construction

**User Story:** As a developer, I want the verification service to construct well-structured prompts for the AI model, so that the model can accurately evaluate Tagalog language answers across all exercise types.

#### Acceptance Criteria

1. WHEN constructing a prompt for a translation exercise, THE Verification_Service SHALL include the source text, the expected translation, and the learner's translation, and instruct the AI_Model to accept semantically equivalent translations.
2. WHEN constructing a prompt for a fill_in_blank exercise, THE Verification_Service SHALL include the sentence with the blank, the expected answer, and the learner's answer, and instruct the AI_Model to accept grammatically correct alternatives.
3. WHEN constructing a prompt for a sentence_reorder exercise, THE Verification_Service SHALL include the target sentence, the learner's word ordering, and instruct the AI_Model to accept grammatically valid reorderings that preserve the intended meaning.
4. WHEN constructing a prompt for a multiple_choice exercise, THE Verification_Service SHALL use exact matching against the correct option without calling the AI_Model.
5. THE Verification_Service SHALL instruct the AI_Model to return a JSON object with fields `correct` (boolean), `confidenceScore` (number), and `feedback` (string).

### Requirement 3: Client-Side Integration

**User Story:** As a learner, I want my answers to be evaluated by AI so that I receive credit for valid alternative answers and helpful feedback on my responses.

#### Acceptance Criteria

1. WHEN a learner submits an answer to a translation or fill_in_blank exercise, THE LessonPlayer SHALL send the answer to the Verification_Service instead of using local exact matching.
2. WHEN the Verification_Service returns a Verification_Result, THE LessonPlayer SHALL display the `correct` status and the `feedback` text to the learner.
3. WHILE the Verification_Service is processing a request, THE LessonPlayer SHALL display a loading indicator and disable the submit button to prevent duplicate submissions.
4. IF the Verification_Service request fails due to a network error, THEN THE LessonPlayer SHALL fall back to the existing local exact matching in the Quiz_Engine and display the result without interruption.
5. WHEN a learner submits an answer to a multiple_choice or sentence_reorder exercise, THE LessonPlayer SHALL continue to use the existing local evaluation in the Quiz_Engine.

### Requirement 4: Verification Result Feedback

**User Story:** As a learner, I want to receive constructive feedback on my answers, so that I can understand my mistakes and learn from them.

#### Acceptance Criteria

1. WHEN the AI_Model determines an answer is incorrect, THE Verification_Result SHALL include feedback explaining why the answer is wrong and what the correct answer is.
2. WHEN the AI_Model determines an answer is correct but uses a non-canonical form, THE Verification_Result SHALL include feedback acknowledging the answer and noting the canonical form.
3. WHEN the AI_Model determines an answer is correct and matches the expected answer, THE Verification_Result SHALL include brief positive feedback.
4. THE Verification_Service SHALL return feedback text that contains no more than 200 characters to maintain readability in the exercise UI.

### Requirement 5: Score Calculation with AI Verification

**User Story:** As a learner, I want my lesson scores to accurately reflect AI-verified answers, so that I am not penalized for valid alternative answers.

#### Acceptance Criteria

1. WHEN calculating the lesson score, THE Quiz_Engine SHALL use the `correct` field from the Verification_Result for exercises that were AI-verified.
2. THE Quiz_Engine SHALL produce a score between 0 and 100 as a percentage of correct answers, consistent with the existing scoring logic.
3. WHEN a Verification_Result includes `fallbackUsed: true`, THE Quiz_Engine SHALL use the fallback correctness value for score calculation without additional penalty.

### Requirement 6: API Key Configuration

**User Story:** As a developer, I want the AI model API key to be configured via environment variables, so that credentials are not hardcoded or exposed to the client.

#### Acceptance Criteria

1. THE Verification_Service SHALL read the AI model API key from the `AI_MODEL_API_KEY` environment variable.
2. THE Verification_Service SHALL read the AI model identifier from the `AI_MODEL_ID` environment variable, defaulting to a preconfigured model if the variable is not set.
3. IF the `AI_MODEL_API_KEY` environment variable is not set, THEN THE Verification_Service SHALL log a warning at startup and use Fallback_Evaluation for all requests.
4. THE Verification_Service SHALL transmit the API key only in server-to-AI_Model communication and SHALL NOT expose the key in any client-facing response or log output.

### Requirement 7: Request Validation and Rate Limiting

**User Story:** As a developer, I want the verification endpoint to validate inputs and limit request rates, so that the AI model API is not abused or overwhelmed.

#### Acceptance Criteria

1. THE Verification_Service SHALL reject any Verification_Request where the submitted answer exceeds 500 characters, returning an HTTP 400 response.
2. THE Verification_Service SHALL enforce a rate limit of 30 requests per minute per client IP address.
3. IF a client exceeds the rate limit, THEN THE Verification_Service SHALL return an HTTP 429 response with a `Retry-After` header.
4. WHEN a rate-limited request is received, THE LessonPlayer SHALL fall back to local exact matching and display the result without error messaging to the learner.


### Requirement 8: AI-Powered Exercise Generation Endpoint

**User Story:** As a learner, I want the app to generate fresh exercises tailored to my level and current lesson topic, so that I get varied practice beyond the static question set.

#### Acceptance Criteria

1. WHEN a Generation_Request is received at the `/api/generate-exercise` endpoint, THE Question_Generator SHALL accept a JSON body containing the target exercise type, CEFR tier (A2, B1, or B2), lesson topic, and an optional list of vocabulary words to focus on.
2. WHEN a valid Generation_Request is received, THE Question_Generator SHALL return a Generated_Exercise conforming to the Exercise schema, including id, type, prompt, correctAnswer, explanation, and options (for multiple_choice and sentence_reorder types).
3. IF the Generation_Request specifies an exercise type of multiple_choice, THEN THE Question_Generator SHALL return exactly four options, with exactly one option matching the correctAnswer.
4. IF the Generation_Request specifies an exercise type of sentence_reorder, THEN THE Question_Generator SHALL return the correctAnswer as an ordered array of words and the options as a shuffled array of those same words.
5. IF the Generation_Request is missing required fields or specifies an unsupported exercise type, THEN THE Question_Generator SHALL return an HTTP 400 response with a descriptive error message.
6. IF the AI_Model API call fails or times out during generation, THEN THE Question_Generator SHALL return an HTTP 503 response with a `retryAfter` field indicating the suggested wait time in seconds.
7. THE Question_Generator SHALL complete each generation request within 8 seconds, including AI_Model latency.

### Requirement 9: Exercise Generation Prompt Construction

**User Story:** As a developer, I want the question generator to construct well-structured prompts for the AI model, so that generated exercises are pedagogically appropriate and structurally valid.

#### Acceptance Criteria

1. WHEN constructing a generation prompt, THE Question_Generator SHALL include the target CEFR tier, the lesson topic, the target language name, and the exercise type in the prompt sent to the AI_Model.
2. WHEN generating a translation exercise, THE Question_Generator SHALL instruct the AI_Model to produce a source sentence appropriate for the specified CEFR tier and a single correct translation.
3. WHEN generating a fill_in_blank exercise, THE Question_Generator SHALL instruct the AI_Model to produce a sentence with one blank and a single correct word that fills the blank.
4. WHEN generating a multiple_choice exercise, THE Question_Generator SHALL instruct the AI_Model to produce a question, four plausible options, and identify the single correct option.
5. WHEN generating a sentence_reorder exercise, THE Question_Generator SHALL instruct the AI_Model to produce a target sentence and a set of words that can be rearranged to form the sentence.
6. WHEN a vocabulary scope is provided in the Generation_Request, THE Question_Generator SHALL instruct the AI_Model to incorporate those vocabulary words into the generated exercise.
7. THE Question_Generator SHALL instruct the AI_Model to return a JSON object conforming to the Exercise schema, and SHALL validate the response structure before returning the Generated_Exercise to the client.

### Requirement 10: Generated Exercise Validation

**User Story:** As a developer, I want generated exercises to be validated before being served to learners, so that malformed or nonsensical AI output does not reach the user.

#### Acceptance Criteria

1. WHEN the AI_Model returns a generated exercise, THE Question_Generator SHALL validate that the response contains all required Exercise fields (id, type, prompt, correctAnswer, explanation).
2. WHEN the generated exercise is of type multiple_choice, THE Question_Generator SHALL validate that the options array contains exactly four items and that the correctAnswer matches one of the options.
3. WHEN the generated exercise is of type sentence_reorder, THE Question_Generator SHALL validate that the correctAnswer array and options array contain the same set of words.
4. WHEN the generated exercise is of type fill_in_blank, THE Question_Generator SHALL validate that the prompt contains exactly one blank placeholder.
5. IF the AI_Model response fails validation, THEN THE Question_Generator SHALL retry the generation once with the same parameters before returning an HTTP 502 response.
6. THE Question_Generator SHALL assign a unique id to each Generated_Exercise using the format `gen-{type}-{timestamp}`.

### Requirement 11: Client-Side Exercise Generation Integration

**User Story:** As a learner, I want to practice with AI-generated exercises within my lessons, so that I have unlimited practice material at my level.

#### Acceptance Criteria

1. WHEN a learner completes all static exercises in a lesson and requests additional practice, THE LessonPlayer SHALL send a Generation_Request to the Question_Generator with the current lesson's tier, topic, and exercise type.
2. WHEN the Question_Generator returns a Generated_Exercise, THE LessonPlayer SHALL render the exercise using the same exercise components (MultipleChoice, FillInBlank, Translation, SentenceReorder) used for static exercises.
3. WHILE the Question_Generator is processing a request, THE LessonPlayer SHALL display a loading indicator with the text "Generating exercise..." and disable the generate button.
4. IF the Question_Generator request fails, THEN THE LessonPlayer SHALL display a message indicating that exercise generation is temporarily unavailable and allow the learner to retry or return to the lesson list.
5. THE LessonPlayer SHALL visually distinguish Generated_Exercises from static exercises using a label or badge indicating the exercise is AI-generated.
6. WHEN a learner submits an answer to a Generated_Exercise, THE LessonPlayer SHALL send the answer to the Verification_Service for AI-powered evaluation.

### Requirement 12: Proficiency Level Assessment

**User Story:** As a learner, I want the app to assess my language proficiency based on my performance, so that I can see my current level and track my improvement.

#### Acceptance Criteria

1. WHEN a learner completes a lesson quiz, THE Proficiency_Tracker SHALL update the Proficiency_Assessment using the quiz score, the lesson's CEFR tier, and the tier completion percentage.
2. THE Proficiency_Tracker SHALL compute a proficiency score for each CEFR tier as a weighted average: 60% from average quiz scores in that tier and 40% from the tier completion percentage.
3. THE Proficiency_Tracker SHALL classify the learner's current Proficiency_Level as the highest tier where the proficiency score is at least 70.
4. WHEN the learner has no quiz history, THE Proficiency_Tracker SHALL default the Proficiency_Level to the starting level selected during onboarding.
5. THE Proficiency_Tracker SHALL persist the Proficiency_Assessment to local storage alongside the existing ProgressState.
6. THE Proficiency_Tracker SHALL recalculate the Proficiency_Assessment each time a quiz score is recorded, not on a scheduled interval.

### Requirement 13: Proficiency-Based Level Transitions

**User Story:** As a learner, I want to be promoted to a higher level when I demonstrate mastery, and guided back to review when I struggle, so that the content matches my ability.

#### Acceptance Criteria

1. WHEN the proficiency score for the learner's current tier reaches 80 or above and the next tier exists, THE Proficiency_Tracker SHALL trigger a Level_Transition recommending promotion to the next tier.
2. WHEN a Level_Transition promotion is triggered, THE LessonPlayer SHALL display a notification congratulating the learner and offering to start lessons at the new tier.
3. WHEN the proficiency score for the learner's current tier drops below 50 and a lower tier exists, THE Proficiency_Tracker SHALL trigger a Level_Transition recommending review of the lower tier.
4. WHEN a Level_Transition review recommendation is triggered, THE LessonPlayer SHALL display a suggestion to revisit lessons in the lower tier without forcing the transition.
5. THE Proficiency_Tracker SHALL require a minimum of 3 completed quizzes in a tier before triggering any Level_Transition for that tier.
6. THE Proficiency_Tracker SHALL record each Level_Transition event with a timestamp and the source and target tiers.

### Requirement 14: Proficiency Display and Progress Dashboard

**User Story:** As a learner, I want to see my assessed proficiency level and per-tier scores on the progress dashboard, so that I understand where I stand.

#### Acceptance Criteria

1. THE ProgressPage SHALL display the learner's current assessed Proficiency_Level prominently alongside the existing tier completion bars.
2. THE ProgressPage SHALL display the proficiency score (0 to 100) for each CEFR tier (A2, B1, B2) as a numeric value and a visual progress indicator.
3. WHEN a Level_Transition has occurred, THE ProgressPage SHALL display the transition history showing the date, previous level, and new level.
4. WHEN the learner has insufficient data for a Proficiency_Assessment in a tier, THE ProgressPage SHALL display "Not enough data" for that tier's proficiency score instead of a numeric value.

### Requirement 15: Adaptive Exercise Generation Based on Proficiency

**User Story:** As a learner, I want AI-generated exercises to match my assessed proficiency, so that practice material is neither too easy nor too hard.

#### Acceptance Criteria

1. WHEN the LessonPlayer sends a Generation_Request, THE LessonPlayer SHALL include the learner's current assessed Proficiency_Level from the Proficiency_Tracker.
2. WHEN the Generation_Request includes a Proficiency_Level, THE Question_Generator SHALL instruct the AI_Model to calibrate vocabulary complexity and sentence structure to that level.
3. WHEN the learner's proficiency score for the requested tier is below 50, THE Question_Generator SHALL instruct the AI_Model to generate exercises focusing on foundational vocabulary and simple sentence patterns for that tier.
4. WHEN the learner's proficiency score for the requested tier is 80 or above, THE Question_Generator SHALL instruct the AI_Model to generate exercises using advanced vocabulary and complex sentence structures appropriate for the next tier.
