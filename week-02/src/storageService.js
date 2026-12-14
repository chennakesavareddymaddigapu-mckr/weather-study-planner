const STORAGE_KEY = "week02_study_tasks_v1";

export const DEFAULT_TASKS = [
  { id: "task-101", title: "Review ES6+ Array Methods", completed: true },
  { id: "task-102", title: "Test Async Fetch Error Handling", completed: false },
];

/**
 * Loads non-sensitive tasks from localStorage with safe fallback
 * if JSON parsing fails or stored data is not a valid task array.
 */
export function loadTasks(storage = window.localStorage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return { tasks: [...DEFAULT_TASKS], recovered: false };
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error("Stored payload is not an array.");
    }

    const sanitized = parsed.filter(
      (item) =>
        item &&
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        typeof item.completed === "boolean"
    );

    return { tasks: sanitized, recovered: false };
  } catch (err) {
    console.warn("[storageService] Failed to parse localStorage; reverting to fallback:", err.message);
    saveTasks(DEFAULT_TASKS, storage);
    return { tasks: [...DEFAULT_TASKS], recovered: true };
  }
}

/**
 * Persists only non-sensitive task fields (id, title, completed) to localStorage.
 */
export function saveTasks(tasks, storage = window.localStorage) {
  const nonSensitivePayload = tasks.map(({ id, title, completed }) => ({
    id,
    title,
    completed,
  }));
  storage.setItem(STORAGE_KEY, JSON.stringify(nonSensitivePayload));
}

export { STORAGE_KEY };
