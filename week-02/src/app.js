import { loadTasks, saveTasks, DEFAULT_TASKS, STORAGE_KEY } from "./storageService.js";
import {
  filterTasks,
  addTask,
  deleteTaskById,
  toggleTaskById,
} from "./taskService.js";
import { fetchWeather } from "./weatherService.js";

// Application State
let tasks = [];
let currentFilter = "all";
let currentWeatherKey = "fixture:hyderabad";

// DOM Elements
const citySelect = document.getElementById("city-select");
const retryWeatherBtn = document.getElementById("retry-weather-btn");
const weatherStatus = document.getElementById("weather-status");
const weatherCity = document.getElementById("weather-city");
const weatherTemp = document.getElementById("weather-temp");
const weatherCondition = document.getElementById("weather-condition");
const weatherHumidity = document.getElementById("weather-humidity");
const weatherAdvice = document.getElementById("weather-advice");
const weatherSource = document.getElementById("weather-source");

const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const taskFeedback = document.getElementById("task-feedback");
const taskList = document.getElementById("task-list");
const filterButtons = document.querySelectorAll(".filter-btn");
const countAll = document.getElementById("count-all");
const countOpen = document.getElementById("count-open");
const countCompleted = document.getElementById("count-completed");
const corruptStorageBtn = document.getElementById("corrupt-storage-btn");
const resetTasksBtn = document.getElementById("reset-tasks-btn");

function setWeatherBanner(type, message) {
  if (!message) {
    weatherStatus.className = "status-banner hidden";
    weatherStatus.textContent = "";
    return;
  }
  weatherStatus.className = `status-banner ${type}`;
  weatherStatus.textContent = message;
}

function showTaskFeedback(type, message) {
  if (!message) {
    taskFeedback.className = "feedback-msg hidden";
    taskFeedback.textContent = "";
    return;
  }
  taskFeedback.className = `feedback-msg ${type}`;
  taskFeedback.textContent = message;
}

async function loadWeatherData(selectionKey) {
  currentWeatherKey = selectionKey;
  setWeatherBanner("loading", "Loading weather data...");
  retryWeatherBtn.disabled = true;

  try {
    const weather = await fetchWeather(selectionKey);
    weatherCity.textContent = weather.city;
    weatherTemp.textContent = `${weather.tempC}°C`;
    weatherCondition.textContent = weather.condition;
    weatherHumidity.textContent = weather.humidity;
    weatherAdvice.textContent = weather.advice;
    weatherSource.textContent = weather.source;
    setWeatherBanner(null, "");
  } catch (err) {
    weatherCity.textContent = "Unavailable";
    weatherTemp.textContent = "—°C";
    weatherCondition.textContent = "—";
    weatherHumidity.textContent = "—";
    weatherAdvice.textContent = "Resolve the data issue or switch fixtures, then click Retry.";
    weatherSource.textContent = "Error";
    setWeatherBanner("error", `Weather Load Failed: ${err.message}`);
  } finally {
    retryWeatherBtn.disabled = false;
  }
}

function renderTasks() {
  const visibleTasks = filterTasks(tasks, currentFilter);

  countAll.textContent = filterTasks(tasks, "all").length;
  countOpen.textContent = filterTasks(tasks, "open").length;
  countCompleted.textContent = filterTasks(tasks, "completed").length;

  taskList.innerHTML = "";

  if (visibleTasks.length === 0) {
    const emptyLi = document.createElement("li");
    emptyLi.className = "task-item";
    emptyLi.textContent = `No ${currentFilter === "all" ? "" : currentFilter + " "}tasks to display.`;
    taskList.appendChild(emptyLi);
    return;
  }

  visibleTasks.forEach((task) => {
    const li = document.createElement("li");
    li.className = `task-item ${task.completed ? "completed" : ""}`;

    const left = document.createElement("div");
    left.className = "task-left";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `Mark "${task.title}" completed`);
    checkbox.addEventListener("change", () => {
      tasks = toggleTaskById(tasks, task.id);
      saveTasks(tasks);
      renderTasks();
    });

    const titleSpan = document.createElement("span");
    titleSpan.className = "task-title";
    titleSpan.textContent = task.title;

    const idTag = document.createElement("span");
    idTag.className = "task-id-tag";
    idTag.textContent = task.id;

    left.append(checkbox, titleSpan, idTag);

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => {
      tasks = deleteTaskById(tasks, task.id);
      saveTasks(tasks);
      showTaskFeedback(null, "");
      renderTasks();
    });

    li.append(left, deleteBtn);
    taskList.appendChild(li);
  });
}

function init() {
  const { tasks: initialTasks, recovered } = loadTasks();
  tasks = initialTasks;

  if (recovered) {
    showTaskFeedback(
      "warning",
      "Corrupt localStorage JSON detected on startup. Recovered safely using default fallback tasks."
    );
  }

  renderTasks();
  loadWeatherData(citySelect.value);

  citySelect.addEventListener("change", (e) => {
    loadWeatherData(e.target.value);
  });

  retryWeatherBtn.addEventListener("click", () => {
    loadWeatherData(currentWeatherKey);
  });

  taskForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const result = addTask(tasks, taskInput.value);

    if (!result.ok) {
      showTaskFeedback("error", result.error);
      return;
    }

    tasks = result.tasks;
    saveTasks(tasks);
    taskInput.value = "";

    if (result.duplicateNameWarning) {
      showTaskFeedback(
        "warning",
        `Added repeated task name "${result.task.title}" with unique ID (${result.task.id}).`
      );
    } else {
      showTaskFeedback(null, "");
    }

    renderTasks();
  });

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.dataset.filter;
      renderTasks();
    });
  });

  corruptStorageBtn.addEventListener("click", () => {
    window.localStorage.setItem(STORAGE_KEY, "{broken_json:[");
    const reloadResult = loadTasks();
    tasks = reloadResult.tasks;
    renderTasks();
    showTaskFeedback(
      "warning",
      "Simulated malformed localStorage JSON — fallback recovery triggered and clean state restored."
    );
  });

  resetTasksBtn.addEventListener("click", () => {
    tasks = [...DEFAULT_TASKS];
    saveTasks(tasks);
    renderTasks();
    showTaskFeedback(null, "");
  });
}

init();
