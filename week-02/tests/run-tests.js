import assert from "node:assert/strict";
import fs from "node:fs";
import { filterTasks, addTask, deleteTaskById } from "../src/taskService.js";
import { loadTasks, saveTasks, STORAGE_KEY } from "../src/storageService.js";
import { fetchWeather } from "../src/weatherService.js";

function createMockStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

async function localFixtureFetch(url) {
  const filePath = new URL(`../${url.replace("./", "")}`, import.meta.url);
  if (!fs.existsSync(filePath)) {
    return { ok: false, status: 404, json: async () => ({}) };
  }
  const text = fs.readFileSync(filePath, "utf8");
  return {
    ok: true,
    status: 200,
    json: async () => JSON.parse(text),
  };
}

async function run() {
  console.log("=== Running Week 02 Verification Suite ===");

  // 1. Pure filterTasks immutability check
  const original = [
    { id: "t1", title: "Read Docs", completed: false },
    { id: "t2", title: "Write Code", completed: true },
  ];
  const snapshot = JSON.stringify(original);
  const openTasks = filterTasks(original, "open");
  const completedTasks = filterTasks(original, "completed");
  const allTasks = filterTasks(original, "all");

  assert.equal(openTasks.length, 1);
  assert.equal(completedTasks.length, 1);
  assert.equal(allTasks.length, 2);
  assert.notEqual(allTasks, original, "filterTasks must return a shallow copy for 'all'");
  assert.equal(JSON.stringify(original), snapshot, "Original array must never be mutated");
  console.log("[PASS] Pure filterTasks() preserves original array immutability");

  // 2. Blank task rejection
  const blankRes = addTask(original, "    ");
  assert.equal(blankRes.ok, false);
  assert.equal(blankRes.tasks.length, 2);
  console.log("[PASS] Blank/whitespace task rejected");

  // 3. Repeated task names with unique stable IDs & ID-based deletion
  const firstAdd = addTask(original, "Revise Promises");
  const secondAdd = addTask(firstAdd.tasks, "Revise Promises");
  assert.equal(secondAdd.ok, true);
  assert.equal(secondAdd.duplicateNameWarning, true);
  assert.notEqual(firstAdd.task.id, secondAdd.task.id, "Repeated names must have distinct IDs");

  const afterDelete = deleteTaskById(secondAdd.tasks, firstAdd.task.id);
  assert.equal(afterDelete.length, 3);
  assert.equal(
    afterDelete.some((t) => t.id === secondAdd.task.id),
    true,
    "Deleting first task by ID must preserve second task with identical name"
  );
  console.log("[PASS] Repeated task names coexist and delete independently by stable ID");

  // 4. LocalStorage malformed JSON fallback
  const badStorage = createMockStorage({ [STORAGE_KEY]: "{not-valid-json" });
  const loaded = loadTasks(badStorage);
  assert.equal(loaded.recovered, true);
  assert.equal(loaded.tasks.length, 2);
  saveTasks(loaded.tasks, badStorage);
  assert.doesNotThrow(() => JSON.parse(badStorage.getItem(STORAGE_KEY)));
  console.log("[PASS] Malformed localStorage JSON falls back safely");

  // 5. Weather fixtures (valid, malformed, missing)
  const hyd = await fetchWeather("fixture:hyderabad", localFixtureFetch);
  assert.equal(hyd.city, "Hyderabad");
  console.log("[PASS] Valid fixture loaded:", hyd.city, `${hyd.tempC}°C`);

  await assert.rejects(
    () => fetchWeather("fixture:malformed", localFixtureFetch),
    /Malformed JSON/
  );
  console.log("[PASS] Malformed JSON fixture caught cleanly");

  await assert.rejects(
    () => fetchWeather("fixture:missing", localFixtureFetch),
    /404/
  );
  console.log("[PASS] Missing fixture file caught cleanly");

  console.log("=== All Verification Checks Passed ===");
}

run();
