const test = require('node:test');
const assert = require('node:assert');
const {
  addTask,
  toggleTask,
  deleteTask,
  formatTaskCount,
  saveTasks,
  loadTasks,
  addTaskAndSave,
  toggleTaskAndSave,
  deleteTaskAndSave,
  toggleTheme,
  saveTheme,
  loadTheme,
} = require('../todo.js');

test('formats the task count with correct singular and plural', () => {
  assert.strictEqual(formatTaskCount(0), '0 tasks');
  assert.strictEqual(formatTaskCount(1), '1 task');
  assert.strictEqual(formatTaskCount(3), '3 tasks');
});

test('adds a task with id, title and done=false', () => {
  const result = addTask([], 'Buy milk');
  assert.deepStrictEqual(result, [{ id: 1, title: 'Buy milk', done: false }]);
});

test('appends to existing tasks with a new unique id and does not mutate', () => {
  const tasks = [{ id: 1, title: 'A', done: false }];
  const result = addTask(tasks, 'B');
  assert.strictEqual(result.length, 2);
  assert.strictEqual(result[1].id, 2);
  assert.strictEqual(tasks.length, 1);
});

test('trims the title', () => {
  assert.strictEqual(addTask([], '  hello  ')[0].title, 'hello');
});

test('rejects empty and whitespace-only titles', () => {
  assert.deepStrictEqual(addTask([], ''), []);
  assert.deepStrictEqual(addTask([], '   \t '), []);
  assert.deepStrictEqual(addTask([], undefined), []);
});

test('keeps HTML in titles as literal text', () => {
  assert.strictEqual(addTask([], '<b>x</b>')[0].title, '<b>x</b>');
});

const sample = () => [
  { id: 1, title: 'A', done: false },
  { id: 2, title: 'B', done: false },
];

test('toggles a task on without touching others or mutating', () => {
  const tasks = sample();
  const result = toggleTask(tasks, 2);
  assert.deepStrictEqual(result, [
    { id: 1, title: 'A', done: false },
    { id: 2, title: 'B', done: true },
  ]);
  assert.strictEqual(tasks[1].done, false);
});

test('toggles a done task back off', () => {
  const result = toggleTask(toggleTask(sample(), 1), 1);
  assert.deepStrictEqual(result, sample());
});

test('deletes only the task with the given id', () => {
  const tasks = sample();
  const result = deleteTask(tasks, 1);
  assert.deepStrictEqual(result, [{ id: 2, title: 'B', done: false }]);
  assert.strictEqual(tasks.length, 2);
});

test('deleting an unknown id changes nothing', () => {
  assert.deepStrictEqual(deleteTask(sample(), 99), sample());
  assert.deepStrictEqual(toggleTask(sample(), 99), sample());
});

function stubStorage(initial) {
  const data = Object.assign({}, initial);
  return {
    data: data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = String(value);
    },
  };
}

test('save then load round-trips tasks including done state', () => {
  const storage = stubStorage();
  const tasks = [
    { id: 1, title: 'A', done: true },
    { id: 3, title: 'B', done: false },
  ];
  saveTasks(storage, tasks);
  assert.deepStrictEqual(loadTasks(storage), tasks);
});

test('load returns an empty list for empty storage', () => {
  assert.deepStrictEqual(loadTasks(stubStorage()), []);
});

test('load returns an empty list for invalid JSON', () => {
  assert.deepStrictEqual(loadTasks(stubStorage({ 'todo.tasks': 'not json' })), []);
});

test('load returns an empty list for non-array JSON', () => {
  assert.deepStrictEqual(loadTasks(stubStorage({ 'todo.tasks': '{"id":1}' })), []);
  assert.deepStrictEqual(loadTasks(stubStorage({ 'todo.tasks': '"text"' })), []);
  assert.deepStrictEqual(loadTasks(stubStorage({ 'todo.tasks': 'null' })), []);
});

test('save does not throw when storage fails', () => {
  const broken = {
    getItem: () => null,
    setItem: () => {
      throw new Error('quota');
    },
  };
  assert.doesNotThrow(() => saveTasks(broken, [{ id: 1, title: 'A', done: false }]));
});

test('add, toggle and delete each save the new state', () => {
  const storage = stubStorage();
  let tasks = [];
  tasks = addTaskAndSave(storage, tasks, 'A');
  tasks = addTaskAndSave(storage, tasks, 'B');
  tasks = addTaskAndSave(storage, tasks, 'C');
  assert.deepStrictEqual(loadTasks(storage), tasks);
  assert.strictEqual(loadTasks(storage).length, 3);

  tasks = toggleTaskAndSave(storage, tasks, 2);
  assert.deepStrictEqual(loadTasks(storage), tasks);
  assert.strictEqual(loadTasks(storage)[1].done, true);

  tasks = deleteTaskAndSave(storage, tasks, 1);
  assert.deepStrictEqual(loadTasks(storage), [
    { id: 2, title: 'B', done: true },
    { id: 3, title: 'C', done: false },
  ]);
});

test('adding an empty title saves nothing', () => {
  const storage = stubStorage();
  addTaskAndSave(storage, [], '  ');
  assert.strictEqual(storage.getItem('todo.tasks'), null);
});

test('toggleTheme switches between light and dark', () => {
  assert.strictEqual(toggleTheme('light'), 'dark');
  assert.strictEqual(toggleTheme('dark'), 'light');
  assert.strictEqual(toggleTheme('bogus'), 'dark');
});

test('loadTheme returns light when missing or invalid, and the saved valid value', () => {
  const storage = stubStorage();
  assert.strictEqual(loadTheme(storage), 'light');
  storage.setItem('todo.theme', 'purple');
  assert.strictEqual(loadTheme(storage), 'light');
  storage.setItem('todo.theme', 'dark');
  assert.strictEqual(loadTheme(storage), 'dark');
  storage.setItem('todo.theme', 'light');
  assert.strictEqual(loadTheme(storage), 'light');
});

test('loadTheme returns light when storage throws', () => {
  const broken = { getItem() { throw new Error('denied'); }, setItem() {} };
  assert.strictEqual(loadTheme(broken), 'light');
});

test('saveTheme round-trips and ignores storage errors', () => {
  const storage = stubStorage();
  saveTheme(storage, 'dark');
  assert.strictEqual(storage.getItem('todo.theme'), 'dark');
  assert.strictEqual(loadTheme(storage), 'dark');
  const broken = { getItem() { return null; }, setItem() { throw new Error('quota'); } };
  assert.doesNotThrow(() => saveTheme(broken, 'dark'));
});
