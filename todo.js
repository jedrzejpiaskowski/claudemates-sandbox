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
    const next = addTask(tasks, input.value);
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
      tasks = toggleTask(tasks, id);
      render();
    } else if (event.target.matches('button.delete')) {
      if (window.confirm('Delete this task?')) {
        tasks = deleteTask(tasks, id);
        render();
      }
    }
  });

  render();
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    addTask: addTask,
    toggleTask: toggleTask,
    deleteTask: deleteTask,
    formatTaskCount: formatTaskCount,
  };
}

if (typeof document !== 'undefined') {
  initApp();
}
