const test = require('node:test');
const assert = require('node:assert');
const { addTask, formatTaskCount } = require('../todo.js');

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
