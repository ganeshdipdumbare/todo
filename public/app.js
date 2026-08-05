'use strict';

// Simple vanilla-JS frontend talking to the REST API in src/routes/todos.js.

const API = '/api/todos';

const els = {
  form: document.getElementById('add-form'),
  input: document.getElementById('new-todo'),
  list: document.getElementById('todo-list'),
  loading: document.getElementById('loading'),
  empty: document.getElementById('empty'),
  emptyText: document.getElementById('empty-text'),
  count: document.getElementById('count'),
  filters: document.getElementById('filters'),
  template: document.getElementById('todo-template'),
  toasts: document.getElementById('toasts'),
  toastTemplate: document.getElementById('toast-template'),
  progress: document.getElementById('progress'),
  progressBar: document.getElementById('progress-bar'),
  progressLabel: document.getElementById('progress-label'),
  progressPercent: document.getElementById('progress-percent'),
  themeToggle: document.getElementById('theme-toggle'),
};

let todos = [];
let filter = 'all';

// --- API helpers -----------------------------------------------------------

async function request(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) {
    let message = 'Request failed.';
    try {
      const body = await res.json();
      if (body && body.error) message = body.error;
    } catch (_) {
      /* ignore non-JSON bodies */
    }
    throw new Error(message);
  }
  return res.status === 204 ? null : res.json();
}

// --- UI helpers ------------------------------------------------------------

const TOAST_STYLES = {
  success: {
    box: 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/80 dark:border-emerald-800 dark:text-emerald-200',
    icon: 'text-emerald-500 dark:text-emerald-400',
    path: '<path d="M20 6L9 17l-5-5"/>',
  },
  error: {
    box: 'bg-red-50 border-red-200 text-red-800 dark:bg-red-950/80 dark:border-red-800 dark:text-red-200',
    icon: 'text-red-500 dark:text-red-400',
    path: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
  },
};

function showToast(type, message) {
  const style = TOAST_STYLES[type] || TOAST_STYLES.success;
  const toast = els.toastTemplate.content.firstElementChild.cloneNode(true);

  toast.classList.add(...style.box.split(' '));
  toast.querySelector('.toast-message').textContent = message;

  const icon = toast.querySelector('.toast-icon');
  icon.classList.add(...style.icon.split(' '));
  icon.innerHTML =
    `<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${style.path}</svg>`;

  els.toasts.appendChild(toast);

  const dismiss = () => {
    toast.classList.remove('animate-toast-in');
    toast.classList.add('animate-toast-out');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
  };
  setTimeout(dismiss, 3500);
}

function showError(message) {
  showToast('error', message);
}

function setLoading(isLoading) {
  els.loading.classList.toggle('hidden', !isLoading);
}

function activeFilterLabel() {
  if (filter === 'active') return 'No active todos. Nice work!';
  if (filter === 'completed') return 'No completed todos yet.';
  return 'Nothing here yet. Add your first todo!';
}

function visibleTodos() {
  if (filter === 'active') return todos.filter((t) => !t.completed);
  if (filter === 'completed') return todos.filter((t) => t.completed);
  return todos;
}

function updateCount() {
  const remaining = todos.filter((t) => !t.completed).length;
  els.count.textContent = `${remaining} item${remaining === 1 ? '' : 's'} left`;
  updateProgress();
}

function updateProgress() {
  const total = todos.length;
  const done = todos.filter((t) => t.completed).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  els.progress.classList.toggle('hidden', total === 0);
  els.progressBar.style.width = `${percent}%`;
  els.progressLabel.textContent = `${done} of ${total} done`;
  els.progressPercent.textContent = `${percent}%`;
}

function updateFilterButtons() {
  els.filters.querySelectorAll('.filter-btn').forEach((btn) => {
    const isActive = btn.dataset.filter === filter;
    btn.classList.toggle('bg-white', isActive);
    btn.classList.toggle('text-accent-600', isActive);
    btn.classList.toggle('shadow-sm', isActive);
    btn.classList.toggle('dark:bg-slate-700', isActive);
    btn.classList.toggle('dark:text-accent-300', isActive);
    btn.classList.toggle('text-slate-500', !isActive);
    btn.classList.toggle('dark:text-slate-400', !isActive);
  });
}

// --- Rendering -------------------------------------------------------------

function render() {
  const items = visibleTodos();

  els.list.innerHTML = '';
  els.empty.classList.toggle('hidden', items.length > 0);
  els.emptyText.textContent = activeFilterLabel();

  for (const todo of items) {
    els.list.appendChild(renderItem(todo));
  }

  updateCount();
  updateFilterButtons();
}

function renderItem(todo) {
  const node = els.template.content.firstElementChild.cloneNode(true);
  node.dataset.id = todo.id;

  const checkbox = node.querySelector('.toggle');
  const checkLabel = node.querySelector('.check-label');
  const text = node.querySelector('.text-content');
  const editInput = node.querySelector('.edit-input');
  const editBtn = node.querySelector('.edit-btn');
  const deleteBtn = node.querySelector('.delete-btn');

  checkbox.checked = todo.completed;
  text.textContent = todo.text;
  if (todo.completed) {
    text.classList.add('line-through', 'text-slate-400', 'dark:text-slate-500');
  }

  checkbox.addEventListener('change', () => toggleTodo(todo));
  deleteBtn.addEventListener('click', () => deleteTodo(todo, node));

  // Editing: click the pencil or double-click the text.
  const beginEdit = () => startEditing(todo, text, editInput, checkLabel);
  editBtn.addEventListener('click', beginEdit);
  text.addEventListener('dblclick', beginEdit);

  editInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') commitEdit(todo, editInput);
    if (e.key === 'Escape') render();
  });
  editInput.addEventListener('blur', () => commitEdit(todo, editInput));

  return node;
}

function startEditing(todo, text, editInput, checkLabel) {
  text.classList.add('hidden');
  checkLabel.classList.add('invisible');
  editInput.value = todo.text;
  editInput.classList.remove('hidden');
  editInput.focus();
  editInput.setSelectionRange(editInput.value.length, editInput.value.length);
}

// --- Actions ---------------------------------------------------------------

async function loadTodos() {
  setLoading(true);
  try {
    todos = await request(API);
    render();
  } catch (err) {
    showError(err.message);
  } finally {
    setLoading(false);
  }
}

async function addTodo(textValue) {
  const value = textValue.trim();
  if (!value) return;
  try {
    const todo = await request(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: value }),
    });
    todos.unshift(todo);
    els.input.value = '';
    render();
    showToast('success', 'Task added.');
  } catch (err) {
    showError(err.message);
  }
}

async function toggleTodo(todo) {
  try {
    const updated = await request(`${API}/${todo.id}/toggle`, { method: 'PATCH' });
    Object.assign(todo, updated);
    render();
  } catch (err) {
    showError(err.message);
  }
}

async function commitEdit(todo, editInput) {
  // Ignore if editing was already cancelled/rendered away.
  if (editInput.classList.contains('hidden')) return;

  const value = editInput.value.trim();
  editInput.classList.add('hidden');

  if (!value || value === todo.text) {
    render();
    return;
  }

  try {
    const updated = await request(`${API}/${todo.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: value }),
    });
    Object.assign(todo, updated);
  } catch (err) {
    showError(err.message);
  } finally {
    render();
  }
}

async function deleteTodo(todo, node) {
  try {
    await request(`${API}/${todo.id}`, { method: 'DELETE' });
    node.classList.add('todo-leave');
    setTimeout(() => {
      todos = todos.filter((t) => t.id !== todo.id);
      render();
    }, 180);
  } catch (err) {
    showError(err.message);
  }
}

// --- Wiring ----------------------------------------------------------------

els.form.addEventListener('submit', (e) => {
  e.preventDefault();
  addTodo(els.input.value);
});

els.filters.addEventListener('click', (e) => {
  const btn = e.target.closest('.filter-btn');
  if (!btn) return;
  filter = btn.dataset.filter;
  render();
});

// Dark-mode toggle: flip the `dark` class on <html> and persist the choice.
// The initial theme is applied by an inline script in index.html to avoid a
// flash of the wrong color scheme before this file loads.
if (els.themeToggle) {
  els.themeToggle.addEventListener('click', () => {
    const isDark = document.documentElement.classList.toggle('dark');
    try {
      localStorage.setItem('theme', isDark ? 'dark' : 'light');
    } catch (_) {
      /* ignore storage failures (e.g. private mode) */
    }
  });
}

loadTodos();
