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
  themeToggle: document.getElementById('theme-toggle'),
  progress: document.getElementById('progress'),
  progressLabel: document.getElementById('progress-label'),
  progressPercent: document.getElementById('progress-percent'),
  progressTrack: document.getElementById('progress-track'),
  progressBar: document.getElementById('progress-bar'),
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

// Toast-style transient notification. `type` is 'success' or 'error'.
function showToast(message, type = 'error') {
  if (!els.toastTemplate) return;
  const toast = els.toastTemplate.content.firstElementChild.cloneNode(true);
  const messageEl = toast.querySelector('.toast-message');
  const successIcon = toast.querySelector('.toast-icon-success');
  const errorIcon = toast.querySelector('.toast-icon-error');

  messageEl.textContent = message;
  if (type === 'success') {
    successIcon.classList.remove('hidden');
    toast.setAttribute('role', 'status');
  } else {
    errorIcon.classList.remove('hidden');
    toast.setAttribute('role', 'alert');
  }

  toast.classList.add('animate-toast-in');
  els.toasts.appendChild(toast);

  const dismiss = () => {
    toast.classList.remove('animate-toast-in');
    toast.classList.add('animate-toast-out');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
    // Fallback in case the animation is disabled (reduced motion).
    setTimeout(() => toast.remove(), 400);
  };

  setTimeout(dismiss, 4000);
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
  const total = todos.length;
  const done = todos.filter((t) => t.completed).length;
  const remaining = total - done;

  els.count.textContent = `${remaining} item${remaining === 1 ? '' : 's'} left`;

  // Progress bar: hidden when there are no todos at all.
  els.progress.classList.toggle('hidden', total === 0);
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  els.progressLabel.textContent = `${done} of ${total} done`;
  els.progressPercent.textContent = `${percent}%`;
  els.progressBar.style.width = `${percent}%`;
  els.progressTrack.setAttribute('aria-valuenow', String(percent));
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
  const checkIcon = node.querySelector('.check-icon');
  const text = node.querySelector('.text-content');
  const editInput = node.querySelector('.edit-input');
  const editBtn = node.querySelector('.edit-btn');
  const deleteBtn = node.querySelector('.delete-btn');

  checkbox.checked = todo.completed;
  text.textContent = todo.text;
  if (todo.completed) {
    text.classList.add('line-through', 'text-slate-400', 'dark:text-slate-500');
  }

  checkbox.addEventListener('change', () => {
    // Play the pop animation when checking the box.
    if (checkbox.checked && checkIcon) {
      checkIcon.classList.remove('animate-check-pop');
      // Force reflow so the animation can replay.
      void checkIcon.offsetWidth;
      checkIcon.classList.add('animate-check-pop');
    }
    toggleTodo(todo);
  });
  deleteBtn.addEventListener('click', () => deleteTodo(todo, node));

  // Editing: click the pencil or double-click the text.
  const beginEdit = () => startEditing(todo, text, editInput, checkbox);
  editBtn.addEventListener('click', beginEdit);
  text.addEventListener('dblclick', beginEdit);

  editInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') commitEdit(todo, editInput);
    if (e.key === 'Escape') render();
  });
  editInput.addEventListener('blur', () => commitEdit(todo, editInput));

  return node;
}

function startEditing(todo, text, editInput, checkbox) {
  text.classList.add('hidden');
  checkbox.classList.add('invisible');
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
    showToast(err.message, 'error');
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
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function toggleTodo(todo) {
  try {
    const updated = await request(`${API}/${todo.id}/toggle`, { method: 'PATCH' });
    Object.assign(todo, updated);
    render();
  } catch (err) {
    showToast(err.message, 'error');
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
    showToast(err.message, 'error');
  } finally {
    render();
  }
}

async function deleteTodo(todo, node) {
  try {
    await request(`${API}/${todo.id}`, { method: 'DELETE' });
    node.classList.remove('todo-enter');
    node.classList.add('todo-leave');
    setTimeout(() => {
      todos = todos.filter((t) => t.id !== todo.id);
      render();
    }, 180);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// --- Theme -----------------------------------------------------------------

function toggleTheme() {
  const root = document.documentElement;
  const isDark = root.classList.toggle('dark');
  try {
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  } catch (_) {
    /* ignore storage errors */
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

if (els.themeToggle) {
  els.themeToggle.addEventListener('click', toggleTheme);
}

loadTodos();
