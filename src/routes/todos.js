'use strict';

const express = require('express');
const store = require('../db');

const router = express.Router();

// Normalize and validate incoming todo text.
function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// GET /api/todos - list all todos
router.get('/', (req, res) => {
  res.json(store.getTodos());
});

// POST /api/todos - create a todo
router.post('/', (req, res) => {
  const text = cleanText(req.body && req.body.text);
  if (!text) {
    return res.status(400).json({ error: 'Todo text is required.' });
  }
  const todo = store.createTodo(text);
  res.status(201).json(todo);
});

// PUT /api/todos/:id - update text and/or completed
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const body = req.body || {};
  const changes = {};

  if (body.text !== undefined) {
    const text = cleanText(body.text);
    if (!text) {
      return res.status(400).json({ error: 'Todo text cannot be empty.' });
    }
    changes.text = text;
  }

  if (body.completed !== undefined) {
    if (typeof body.completed !== 'boolean') {
      return res.status(400).json({ error: 'completed must be a boolean.' });
    }
    changes.completed = body.completed;
  }

  if (Object.keys(changes).length === 0) {
    return res.status(400).json({ error: 'Nothing to update.' });
  }

  const updated = store.updateTodo(id, changes);
  if (!updated) {
    return res.status(404).json({ error: 'Todo not found.' });
  }
  res.json(updated);
});

// PATCH /api/todos/:id/toggle - flip the completed flag
router.patch('/:id/toggle', (req, res) => {
  const updated = store.toggleTodo(req.params.id);
  if (!updated) {
    return res.status(404).json({ error: 'Todo not found.' });
  }
  res.json(updated);
});

// DELETE /api/todos/:id - remove a todo
router.delete('/:id', (req, res) => {
  const removed = store.deleteTodo(req.params.id);
  if (!removed) {
    return res.status(404).json({ error: 'Todo not found.' });
  }
  res.status(204).end();
});

module.exports = router;
