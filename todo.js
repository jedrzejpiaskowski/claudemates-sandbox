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

/** Returns a label such as "0 tasks", "1 task" or "3 tasks". */
function formatTaskCount(count) {
  return count + (count === 1 ? ' task' : ' tasks');
}

/* DOM wiring: only runs in a browser. */
function initApp() {
  let tasks = [];
  const form = document.getElementById('add-form');
  const input = document.getElementById('title-input');
  const list = document.getElementById('task-list');
  const count = document.getElementById('task-count');

  function render() {
    count.textContent = formatTaskCount(tasks.length);
    list.textContent = '';
    tasks.forEach(function (task) {
      const li = document.createElement('li');
      li.textContent = task.title;
      list.appendChild(li);
    });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    const next = addTask(tasks, input.value);
    if (next !== tasks) {
      tasks = next;
      input.value = '';
      render();
    }
  });

  render();
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { addTask: addTask, formatTaskCount: formatTaskCount };
}

if (typeof document !== 'undefined') {
  initApp();
}
