const STORAGE_KEY = "demoapp.tasks";
const taskForm = document.querySelector("#task-form");
const taskInput = document.querySelector("#task-input");
const taskList = document.querySelector("#list");
const remainingCount = document.querySelector("#remaining-count");
const totalCount = document.querySelector("#total-count");
const completedCount = document.querySelector("#completed-count");
const pendingCount = document.querySelector("#pending-count");
const emptyState = document.querySelector("#empty-state");
const emptyTitle = document.querySelector("#empty-title");
const emptyCopy = document.querySelector("#empty-copy");
const filterButtons = [...document.querySelectorAll("[data-filter]")];

function isTask(value) {
  return value !== null
    && typeof value === "object"
    && typeof value.id === "string"
    && typeof value.text === "string"
    && value.text.trim() !== ""
    && typeof value.done === "boolean"
    && ["low", "medium", "high"].includes(value.priority);
}

function loadTasks() {
  let savedTasks;

  try {
    savedTasks = localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    console.error("Could not read saved tasks from localStorage.", error);
    return [];
  }

  if (savedTasks === null) {
    return [];
  }

  let parsedTasks;

  try {
    parsedTasks = JSON.parse(savedTasks);
  } catch (error) {
    console.error("Saved tasks contain invalid JSON; starting with an empty list.", error);
    return [];
  }

  if (!Array.isArray(parsedTasks) || !parsedTasks.every(isTask)) {
    console.error("Saved tasks have an invalid format; starting with an empty list.");
    return [];
  } else {
    return parsedTasks;
  }
}

let tasks = loadTasks();
let currentFilter = "all";
let editingTaskId = null;
let nextTaskId = tasks.reduce((largestId, task) => {
  const match = /^task-(\d+)$/.exec(task.id);
  return match ? Math.max(largestId, Number(match[1])) : largestId;
}, 0) + 1;

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error("Could not save tasks to localStorage.", error);
  }
}

function saveAndRender() {
  saveTasks();
  render();
}

function addTask(text) {
  if (typeof text !== "string" || text.trim() === "") {
    taskInput.setCustomValidity("Enter a task before adding it.");
    taskInput.reportValidity();
    return;
  } else {
    taskInput.setCustomValidity("");
    tasks.push({
      id: `task-${nextTaskId}`,
      text: text.trim(),
      done: false,
      priority: "medium"
    });
    nextTaskId += 1;
    taskForm.reset();
    saveAndRender();
  }
}

function toggleTask(id) {
  const task = tasks.find(item => item.id === id);

  if (task) {
    task.done = !task.done;
    saveAndRender();
  } else {
    throw new Error(`Task not found: ${id}`);
  }
}

function deleteTask(id) {
  let found = false;
  tasks = tasks.filter(task => {
    if (task.id === id) {
      found = true;
      return false;
    } else {
      return true;
    }
  });

  if (found) {
    saveAndRender();
  } else {
    throw new Error(`Task not found: ${id}`);
  }
}

function updateTaskText(id, text) {
  if (typeof text !== "string" || text.trim() === "") {
    throw new Error("Task text cannot be empty.");
  }

  const task = tasks.find(item => item.id === id);

  if (task) {
    task.text = text.trim();
    editingTaskId = null;
    saveAndRender();
  } else {
    throw new Error(`Task not found: ${id}`);
  }
}

function countRemaining() {
  return tasks.reduce((count, task) => count + (task.done ? 0 : 1), 0);
}

function getVisibleTasks() {
  if (currentFilter === "active") {
    return tasks.filter(task => !task.done);
  } else if (currentFilter === "done") {
    return tasks.filter(task => task.done);
  } else {
    return tasks.filter(() => true);
  }
}

function render() {
  let editingInput = null;
  const visibleTasks = getVisibleTasks();
  const listItems = visibleTasks.map(task => {
    const item = document.createElement("li");
    item.className = task.done ? "task-card task-card--done" : "task-card";

    if (editingTaskId === task.id) {
      const editForm = document.createElement("form");
      const editInput = document.createElement("input");
      const editActions = document.createElement("div");
      const saveButton = document.createElement("button");
      const cancelButton = document.createElement("button");

      editForm.className = "inline-edit-form";
      editInput.id = `edit-${task.id}`;
      editInput.type = "text";
      editInput.value = task.text;
      editInput.required = true;
      editInput.setAttribute("aria-label", "Edit task");
      editActions.className = "task-actions";
      saveButton.type = "submit";
      saveButton.className = "task-action task-action--save";
      saveButton.textContent = "Save";
      cancelButton.type = "button";
      cancelButton.className = "task-action";
      cancelButton.textContent = "Cancel";
      cancelButton.addEventListener("click", () => {
        editingTaskId = null;
        render();
      });
      editForm.addEventListener("submit", event => {
        event.preventDefault();
        if (editInput.value.trim() === "") {
          editInput.setCustomValidity("Task text cannot be empty.");
          editInput.reportValidity();
        } else {
          updateTaskText(task.id, editInput.value);
        }
      });
      editInput.addEventListener("input", () => editInput.setCustomValidity(""));
      editActions.append(saveButton, cancelButton);
      editForm.append(editInput, editActions);
      item.append(editForm);
      editingInput = editInput;
      return item;
    }

    const checkbox = document.createElement("input");
    const description = document.createElement("span");
    const details = document.createElement("div");
    const priority = document.createElement("span");
    const actions = document.createElement("div");
    const editButton = document.createElement("button");
    const deleteButton = document.createElement("button");

    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = task.done;
    checkbox.setAttribute("aria-label", `Mark ${task.text} ${task.done ? "active" : "completed"}`);
    checkbox.addEventListener("change", () => toggleTask(task.id));

    details.className = "task-details";
    description.className = "task-description";
    description.textContent = task.text;
    priority.className = `priority-badge priority-badge--${task.priority}`;
    priority.textContent = task.priority;
    details.append(description, priority);

    actions.className = "task-actions";
    editButton.type = "button";
    editButton.className = "task-action";
    editButton.textContent = "Edit";
    editButton.setAttribute("aria-label", `Edit: ${task.text}`);
    editButton.addEventListener("click", () => {
      editingTaskId = task.id;
      render();
    });

    deleteButton.type = "button";
    deleteButton.className = "task-action task-action--delete";
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute("aria-label", `Delete: ${task.text}`);
    deleteButton.addEventListener("click", () => deleteTask(task.id));

    actions.append(editButton, deleteButton);
    item.append(checkbox, details, actions);
    return item;
  });

  taskList.replaceChildren(...listItems);
  emptyState.hidden = visibleTasks.length !== 0;
  emptyTitle.textContent = tasks.length === 0 ? "Nothing here just yet" : "No tasks in this view";
  emptyCopy.textContent = tasks.length === 0
    ? "Add a task above and get your momentum going."
    : "Try another filter to see more of your tasks.";
  remainingCount.textContent = String(countRemaining());
  totalCount.textContent = String(tasks.length);
  completedCount.textContent = String(tasks.filter(task => task.done).length);
  pendingCount.textContent = String(countRemaining());

  filterButtons.forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.filter === currentFilter));
  });

  if (editingInput) {
    editingInput.focus();
    editingInput.select();
  }
}

taskForm.addEventListener("submit", event => {
  event.preventDefault();
  addTask(taskInput.value);
});

taskInput.addEventListener("input", () => {
  taskInput.setCustomValidity("");
});

filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    render();
  });
});

render();
