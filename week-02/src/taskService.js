/**
 * Generates a stable, unique ID for each task independent of its title.
 */
export function createTaskId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `task-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * PURE FUNCTION: Returns matching tasks for 'all' | 'open' | 'completed'
 * without mutating the original tasks array or task objects.
 */
export function filterTasks(tasks, filter = "all") {
  if (!Array.isArray(tasks)) return [];

  switch (filter) {
    case "open":
      return tasks.filter((task) => !task.completed);
    case "completed":
      return tasks.filter((task) => task.completed);
    case "all":
    default:
      return [...tasks];
  }
}

/**
 * Validates and creates a new task object.
 * Rejects blank/whitespace-only titles; allows repeated titles with distinct IDs.
 */
export function addTask(tasks, rawTitle) {
  const trimmedTitle = typeof rawTitle === "string" ? rawTitle.trim() : "";
  if (!trimmedTitle) {
    return {
      ok: false,
      error: "Task title cannot be blank or whitespace only.",
      tasks,
    };
  }

  const isDuplicateName = tasks.some(
    (t) => t.title.toLowerCase() === trimmedTitle.toLowerCase()
  );

  const newTask = {
    id: createTaskId(),
    title: trimmedTitle,
    completed: false,
  };

  return {
    ok: true,
    duplicateNameWarning: isDuplicateName,
    task: newTask,
    tasks: [...tasks, newTask],
  };
}

/**
 * Deletes a task strictly by its stable ID without mutating the input array.
 */
export function deleteTaskById(tasks, taskId) {
  return tasks.filter((task) => task.id !== taskId);
}

/**
 * Toggles completion state by stable ID without mutating the input array.
 */
export function toggleTaskById(tasks, taskId) {
  return tasks.map((task) =>
    task.id === taskId ? { ...task, completed: !task.completed } : task
  );
}
