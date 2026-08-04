'use strict';

const path = require('path');
const crypto = require('crypto');
const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');

// Path to the JSON store. Kept at the project root so todos persist
// across server restarts without any external database.
const DB_FILE = path.join(__dirname, '..', 'db.json');

const adapter = new FileSync(DB_FILE);
const db = low(adapter);

// Ensure the store has the expected shape on first run.
db.defaults({ todos: [] }).write();

/**
 * Return all todos, newest first.
 */
function getTodos() {
  return db
    .get('todos')
    .orderBy(['createdAt'], ['desc'])
    .value();
}

/**
 * Find a single todo by id.
 */
function getTodo(id) {
  return db.get('todos').find({ id }).value();
}

/**
 * Create a new todo from the given text.
 */
function createTodo(text) {
  const now = new Date().toISOString();
  const todo = {
    id: crypto.randomUUID(),
    text,
    completed: false,
    createdAt: now,
    updatedAt: now,
  };
  db.get('todos').push(todo).write();
  return todo;
}

/**
 * Update the mutable fields (text / completed) of a todo.
 * Returns the updated todo, or undefined if it does not exist.
 */
function updateTodo(id, changes) {
  const todo = getTodo(id);
  if (!todo) return undefined;

  const patch = { updatedAt: new Date().toISOString() };
  if (typeof changes.text === 'string') patch.text = changes.text;
  if (typeof changes.completed === 'boolean') patch.completed = changes.completed;

  return db.get('todos').find({ id }).assign(patch).write();
}

/**
 * Toggle the completed flag of a todo.
 * Returns the updated todo, or undefined if it does not exist.
 */
function toggleTodo(id) {
  const todo = getTodo(id);
  if (!todo) return undefined;
  return updateTodo(id, { completed: !todo.completed });
}

/**
 * Delete a todo by id. Returns true if something was removed.
 */
function deleteTodo(id) {
  const removed = db.get('todos').remove({ id }).write();
  return removed.length > 0;
}

module.exports = {
  db,
  getTodos,
  getTodo,
  createTodo,
  updateTodo,
  toggleTodo,
  deleteTodo,
};
