'use strict';

const path = require('path');
const express = require('express');
const todosRouter = require('./routes/todos');

const app = express();
const PORT = process.env.PORT || 3000;

// Parse JSON request bodies.
app.use(express.json());

// Serve the static frontend from /public.
app.use(express.static(path.join(__dirname, '..', 'public')));

// REST API for todos.
app.use('/api/todos', todosRouter);

// 404 for unknown API routes.
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

// Centralized error handler returning JSON error bodies.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body.' });
  }
  res.status(500).json({ error: 'Something went wrong.' });
});

app.listen(PORT, () => {
  console.log(`Todo app running at http://localhost:${PORT}`);
});

module.exports = app;
