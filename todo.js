/* Pure state logic: no DOM access, so it can be tested in Node. */

/**
 * Returns a new task array with a task added. Titles are trimmed;
 * an empty or whitespace-only title leaves the tasks unchanged.
 */
function addTask(tasks, title) {
  const trimmed = typeof title === 'string' ? title.trim() : '';
  if (trimmed === '') {
    return tasks;
  }
  const id = tasks.reduce((max, task) => Math.max(max, task.id), 0) + 1;
  return tasks.concat([{ id: id, title: trimmed, done: false }]);
}

/** Returns a new task array with the done state of the task with the given id flipped. */
function toggleTask(tasks, id) {
  return tasks.map(function (task) {
    return task.id === id ? { id: task.id, title: task.title, done: !task.done } : task;
  });
}

/** Returns a new task array without the task with the given id. Unknown ids change nothing. */
function deleteTask(tasks, id) {
  return tasks.filter(function (task) {
    return task.id !== id;
  });
}

/** Returns a label such as "0 tasks", "1 task" or "3 tasks". */
function formatTaskCount(count) {
  return count + (count === 1 ? ' task' : ' tasks');
}

var STORAGE_KEY = 'todo.tasks';

/** Saves the tasks as JSON under a single key. Storage errors (quota, private mode) are ignored. */
function saveTasks(storage, tasks) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    /* Persistence is best effort; the in-memory list keeps working. */
  }
}

/** Loads the tasks. Returns [] when nothing is stored or the stored value is invalid or not an array. */
function loadTasks(storage) {
  try {
    const parsed = JSON.parse(storage.getItem(STORAGE_KEY));
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

/** Like addTask, but saves the new state when it changed. Returns the new tasks. */
function addTaskAndSave(storage, tasks, title) {
  const next = addTask(tasks, title);
  if (next !== tasks) {
    saveTasks(storage, next);
  }
  return next;
}

/** Like toggleTask, but saves the new state. Returns the new tasks. */
function toggleTaskAndSave(storage, tasks, id) {
  const next = toggleTask(tasks, id);
  saveTasks(storage, next);
  return next;
}

/** Like deleteTask, but saves the new state. Returns the new tasks. */
function deleteTaskAndSave(storage, tasks, id) {
  const next = deleteTask(tasks, id);
  saveTasks(storage, next);
  return next;
}

var THEME_KEY = 'todo.theme';

/** Returns the other theme: 'dark' becomes 'light', anything else becomes 'dark'. */
function toggleTheme(theme) {
  return theme === 'dark' ? 'light' : 'dark';
}

/** Saves the theme. Storage errors are ignored. */
function saveTheme(storage, theme) {
  try {
    storage.setItem(THEME_KEY, theme);
  } catch (error) {
    /* Best effort. */
  }
}

/** Loads the theme. Returns 'light' unless 'dark' is stored (missing, invalid or failing storage). */
function loadTheme(storage) {
  try {
    return storage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch (error) {
    return 'light';
  }
}

/* DOM wiring: only runs in a browser. */
function initApp() {
  let storage = null;
  try {
    storage = window.localStorage;
  } catch (error) {
    storage = null;
  }
  const noStorage = { getItem: function () { return null; }, setItem: function () {} };
  if (!storage) {
    storage = noStorage;
  }
  let tasks = loadTasks(storage);
  const form = document.getElementById('add-form');
  const input = document.getElementById('title-input');
  const list = document.getElementById('task-list');
  const count = document.getElementById('task-count');

  function render() {
    count.textContent = formatTaskCount(tasks.length);
    list.textContent = '';
    tasks.forEach(function (task) {
      const li = document.createElement('li');
      li.dataset.id = String(task.id);
      if (task.done) {
        li.className = 'done';
      }
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = task.done;
      checkbox.setAttribute('aria-label', 'Mark "' + task.title + '" as done');
      const title = document.createElement('span');
      title.className = 'title';
      title.textContent = task.title;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'delete';
      remove.textContent = 'Delete';
      li.appendChild(checkbox);
      li.appendChild(title);
      li.appendChild(remove);
      list.appendChild(li);
    });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    const next = addTaskAndSave(storage, tasks, input.value);
    if (next !== tasks) {
      tasks = next;
      input.value = '';
      render();
    }
  });

  list.addEventListener('click', function (event) {
    const li = event.target.closest('li');
    if (!li) {
      return;
    }
    const id = Number(li.dataset.id);
    if (event.target.matches('input[type="checkbox"]')) {
      tasks = toggleTaskAndSave(storage, tasks, id);
      render();
    } else if (event.target.matches('button.delete')) {
      if (window.confirm('Delete this task?')) {
        tasks = deleteTaskAndSave(storage, tasks, id);
        render();
      }
    }
  });

  const themeButton = document.getElementById('theme-toggle');
  let theme = loadTheme(storage);

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', theme);
    themeButton.textContent = theme === 'dark' ? '☀️' : '🌙';
    themeButton.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  }

  themeButton.addEventListener('click', function () {
    theme = toggleTheme(theme);
    saveTheme(storage, theme);
    applyTheme();
  });

  applyTheme();
  render();
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    addTask: addTask,
    toggleTask: toggleTask,
    deleteTask: deleteTask,
    formatTaskCount: formatTaskCount,
    saveTasks: saveTasks,
    loadTasks: loadTasks,
    addTaskAndSave: addTaskAndSave,
    toggleTaskAndSave: toggleTaskAndSave,
    deleteTaskAndSave: deleteTaskAndSave,
    toggleTheme: toggleTheme,
    saveTheme: saveTheme,
    loadTheme: loadTheme,
  };
}

if (typeof document !== 'undefined') {
  initApp();
}
