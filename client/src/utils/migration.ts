/**
 * Migrates legacy localStorage keys to language-scoped keys.
 * Legacy keys: tla_progress, tla_vocabulary
 * New keys:    tla_progress_tagalog, tla_vocabulary_tagalog
 */
export function migrateLocalStorageLegacyKeys(): { migrated: boolean; error?: string } {
  const migrations = [
    { legacy: 'tla_progress', scoped: 'tla_progress_tagalog' },
    { legacy: 'tla_vocabulary', scoped: 'tla_vocabulary_tagalog' },
  ];

  let anyFound = false;

  try {
    for (const { legacy, scoped } of migrations) {
      let value: string | null;
      try {
        value = localStorage.getItem(legacy);
      } catch (e) {
        return { migrated: false, error: `Failed to read legacy key "${legacy}": ${String(e)}` };
      }

      if (value === null) continue;

      anyFound = true;

      try {
        localStorage.setItem(scoped, value);
      } catch (e) {
        // Leave legacy key intact on write failure
        return { migrated: false, error: `Failed to write key "${scoped}": ${String(e)}` };
      }

      try {
        localStorage.removeItem(legacy);
      } catch {
        // Non-critical — new key is already written
      }
    }
  } catch (e) {
    return { migrated: false, error: `Unexpected migration error: ${String(e)}` };
  }

  return anyFound ? { migrated: true } : { migrated: false };
}
