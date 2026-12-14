# Week 02 — Interactive Weather & Study Planner

A modular ES6+ JavaScript weather-and-study planner supporting offline JSON fixtures, optional keyless public weather data (Open-Meteo), pure task filtering, stable ID task deletion, and resilient `localStorage` persistence.

## Execution Steps

1. **Prerequisites:** Any modern browser and a local HTTP server (required for ES modules and `fetch()`), plus Node.js v18+ if running the CLI test script.
2. **Start Local Server:**
   ```bash
   cd week-02
   npx serve .
   # OR using Python:
   python -m http.server 8080
   ```
3. **Open in Browser:** Navigate to `http://localhost:3000` (or `http://localhost:8080`).
4. **Run Automated Verification Logs:**
   ```bash
   node tests/run-tests.js
   ```

## Why Two Tasks Can Share a Name But Not an ID

In a study planner, users legitimately create recurring or repeated task titles (for example, `"Solve 5 JS Exercises"` on Monday and `"Solve 5 JS Exercises"` on Wednesday).

- **Ambiguity on Mutation/Deletion:** If tasks were keyed or deleted by `title`, clicking **Delete** on one `"Solve 5 JS Exercises"` item would either delete all matching tasks or arbitrarily remove the first match in the array.
- **Stable Identity (`id`):** Assigning each task a unique, immutable identifier (e.g., `task-a1b2c3d4`) decouples **identity** from **display attributes** (`title`, `completed`). Two tasks can share the exact same `title` while remaining independently toggleable, filterable, and deletable by `id`.

## Test Verification Table

| Test Case | Input / Action | Expected Outcome | Observed Outcome | Status |
| :--- | :--- | :--- | :--- | :--- |
| **1. Valid Weather Fixtures** | Select `Hyderabad` then `Bengaluru` | Loading indicator shows briefly; city temp, condition, humidity, and study tip update | Loading banner appeared; Hyderabad (`29°C`) and Bengaluru (`22°C`) rendered accurately | Pass |
| **2. Malformed JSON Fixture** | Select `Test: Malformed JSON Fixture` | App catches `SyntaxError`, displays descriptive error banner, and enables Retry | Error banner displayed `"Malformed JSON detected in fixture"` without crashing UI | Pass |
| **3. Missing Fixture File** | Select `Test: Missing Fixture File` | `fetch` detects HTTP `404`, displays missing-file error, and allows switching/retry | Error banner displayed `"HTTP 404: Fixture file not found"` and Retry button remained active | Pass |
| **4. Blank Task Submission** | Submit empty string `""` or spaces `"   "` | Task is rejected; validation message shown; task list & storage unchanged | Warning `"Task title cannot be blank or whitespace only."` displayed; array length unchanged | Pass |
| **5. Repeated Task Name & ID Deletion** | Add `"Revise Promises"` twice, then delete only the first entry | Both tasks get distinct IDs; deleting the first removes only that ID | Second `"Revise Promises"` remained intact with its own `task-xxxxxxxx` badge | Pass |
| **6. Pure Filter Immutability** | Switch between `All`, `Open`, `Completed` and run `node tests/run-tests.js` | `filterTasks()` returns a new filtered array without mutating the source array | Original task order and object references remained completely unmodified | Pass |
| **7. Corrupt `localStorage` Fallback** | Click `Simulate Corrupt localStorage` (`{broken_json:[`) and reload | `JSON.parse` failure is caught; falls back cleanly to default tasks | Warning banner appeared and default tasks loaded without unhandled exceptions | Pass |
| **8. Optional Keyless Live API** | Select `Live Public API: Hyderabad (No Key)` | Fetches live weather from Open-Meteo without embedding any API key | Live temperature and humidity fetched cleanly from `api.open-meteo.com` | Pass |

## Key Observations & Limitations

- **Local Server Requirement:** Opening `index.html` directly via `file://` blocks ES module imports and `fetch()` calls due to browser CORS restrictions; running over `http://localhost` resolves this.
- **Data Privacy in Storage:** Only non-sensitive task fields (`id`, `title`, `completed`) are serialized to `localStorage`; no credentials or API keys exist anywhere in the codebase.
- **Offline vs. Live Mode:** Default fixtures run 100% offline, while the optional Open-Meteo option requires internet connectivity.
