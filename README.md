# Todo

A simple, beautiful todo app built with Node.js and Tailwind CSS.

Full CRUD todos with a modern, responsive UI: add, edit, complete/incomplete,
delete, filter by status, and persistent storage that survives server restarts.

## Tech stack

- **Backend:** Node.js + [Express](https://expressjs.com/) REST API
- **Storage:** [lowdb](https://github.com/typicode/lowdb) — a file-based JSON
  store (`db.json`), no external database required
- **Frontend:** static HTML + vanilla JS, styled with
  [Tailwind CSS](https://tailwindcss.com/)

## Requirements

- Node.js 18+ (uses `crypto.randomUUID`)

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Build the Tailwind stylesheet (public/styles.css)
npm run build:css
```

## Running

```bash
npm start
```

Then open http://localhost:3000.

Set a custom port with the `PORT` environment variable:

```bash
PORT=4000 npm start
```

## Development

Run the server with auto-reload and rebuild CSS on change in two terminals:

```bash
npm run dev        # restart server on file changes (nodemon)
npm run watch:css  # rebuild Tailwind CSS on change
```

## REST API

Base path: `/api/todos`

| Method   | Path                     | Description                        |
| -------- | ------------------------ | ---------------------------------- |
| `GET`    | `/api/todos`             | List all todos (newest first)      |
| `POST`   | `/api/todos`             | Create a todo — body `{ text }`    |
| `PUT`    | `/api/todos/:id`         | Update `text` and/or `completed`   |
| `PATCH`  | `/api/todos/:id/toggle`  | Toggle the `completed` flag        |
| `DELETE` | `/api/todos/:id`         | Delete a todo                      |

A todo looks like:

```json
{
  "id": "uuid",
  "text": "Buy milk",
  "completed": false,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

## Persistence

Todos are stored in `db.json` at the project root and are reloaded on startup,
so they persist across server restarts.

## Project structure

```
public/            # Static frontend
  index.html       # Single-page UI
  app.js           # Fetch-based UI logic
  styles.css       # Generated Tailwind output (git-ignored)
src/
  server.js        # Express app + static serving
  db.js            # lowdb data-access helpers
  routes/todos.js  # REST API routes
  styles/input.css # Tailwind entry point
db.json            # File-based todo store
```
