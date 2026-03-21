import type { Exercise } from '../types';

export interface ExerciseEditRecord {
  exerciseId: string;       // primary key
  lessonId: string;         // parent lesson ID (indexed)
  exercise: Exercise;       // the full modified Exercise object
  lastModified: string;     // ISO 8601 timestamp
}

const DB_NAME = 'question-editor-db';
const DB_VERSION = 1;
const STORE_NAME = 'exercise-edits';

let db: IDBDatabase | null = null;

/** Initialize the IndexedDB database. Called once at app startup. */
export function initEditDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (db) {
      resolve(db);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const database = (event.target as IDBOpenDBRequest).result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        const store = database.createObjectStore(STORE_NAME, { keyPath: 'exerciseId' });
        store.createIndex('lessonId', 'lessonId', { unique: false });
      }
    };

    request.onsuccess = (event) => {
      db = (event.target as IDBOpenDBRequest).result;
      resolve(db);
    };

    request.onerror = (event) => {
      const error = (event.target as IDBOpenDBRequest).error;
      reject(new Error(`Failed to open IndexedDB: ${error?.message ?? 'unknown error'}`));
    };
  });
}

function getDb(): IDBDatabase {
  if (!db) {
    throw new Error('IndexedDB is not initialized. Call initEditDatabase() first.');
  }
  return db;
}

/** Save or overwrite an edited exercise. */
export function saveExerciseEdit(record: ExerciseEditRecord): Promise<void> {
  return new Promise((resolve, reject) => {
    const database = getDb();
    const tx = database.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.put(record);

    request.onsuccess = () => resolve();
    tx.onerror = () => {
      reject(new Error(`Failed to save exercise edit for "${record.exerciseId}": ${tx.error?.message ?? 'unknown error'}`));
    };
  });
}

/** Get a single edit by exercise ID. Returns undefined if not found. */
export function getExerciseEdit(exerciseId: string): Promise<ExerciseEditRecord | undefined> {
  return new Promise((resolve, reject) => {
    const database = getDb();
    const tx = database.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(exerciseId);

    request.onsuccess = () => resolve(request.result as ExerciseEditRecord | undefined);
    tx.onerror = () => {
      reject(new Error(`Failed to get exercise edit for "${exerciseId}": ${tx.error?.message ?? 'unknown error'}`));
    };
  });
}

/** Get all edits for a given lesson. */
export function getEditsForLesson(lessonId: string): Promise<ExerciseEditRecord[]> {
  return new Promise((resolve, reject) => {
    const database = getDb();
    const tx = database.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const index = store.index('lessonId');
    const request = index.getAll(lessonId);

    request.onsuccess = () => resolve(request.result as ExerciseEditRecord[]);
    tx.onerror = () => {
      reject(new Error(`Failed to get edits for lesson "${lessonId}": ${tx.error?.message ?? 'unknown error'}`));
    };
  });
}

/** Delete a single edit (used for reset). */
export function deleteExerciseEdit(exerciseId: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const database = getDb();
    const tx = database.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.delete(exerciseId);

    request.onsuccess = () => resolve();
    tx.onerror = () => {
      reject(new Error(`Failed to delete exercise edit for "${exerciseId}": ${tx.error?.message ?? 'unknown error'}`));
    };
  });
}

/** Check if an exercise has a local edit. */
export function hasEdit(exerciseId: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const database = getDb();
    const tx = database.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.getKey(exerciseId);

    request.onsuccess = () => resolve(request.result !== undefined);
    tx.onerror = () => {
      reject(new Error(`Failed to check edit existence for "${exerciseId}": ${tx.error?.message ?? 'unknown error'}`));
    };
  });
}
