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
  error: document.getElementById('error'),
  count: document.getElementById('count'),
  filters: document.getElementById('filters'),
  template: document.getElementById('todo-template'),
  progress: document.getElementById('progress'),
  progressBar: document.getElementById('progress-bar'),
  progressText: document.getElementById('progress-text'),
  progressPercent: document.getElementById('progress-percent'),
  themeToggle: document.getElementById('theme-toggle'),
  toastContainer: document.getElementById('toast-container'),
  toastTemplate: document.getElementById('toast-template'),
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
    box: ['border-emerald-200', 'bg-emerald-50/95', 'text-emerald-800',
      'dark:border-emerald-500/30', 'dark:bg-emerald-500/10', 'dark:text-emerald-200'],
    icon: 'text-emerald-500',
    svg:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><path d="M20 6L9 17l-5-5"/></svg>',
  },
  error: {
    box: ['border-red-200', 'bg-red-50/95', 'text-red-800',
      'dark:border-red-500/30', 'dark:bg-red-500/10', 'dark:text-red-200'],
    icon: 'text-red-500',
    svg:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>',
  },
};

function showToast(message, type = 'error') {
  const style = TOAST_STYLES[type] || TOAST_STYLES.error;
  const node = els.toastTemplate.content.firstElementChild.cloneNode(true);
  node.classList.add('animate-toast-in', ...style.box);

  const icon = node.querySelector('.toast-icon');
  icon.classList.add(style.icon);
  icon.innerHTML = style.svg;
  node.querySelector('.toast-message').textContent = message;

  els.toastContainer.appendChild(node);

  const dismiss = () => {
    node.classList.remove('animate-toast-in');
    node.classList.add('animate-toast-out');
    node.addEventListener('animationend', () => node.remove(), { once: true });
  };

  const timer = setTimeout(dismiss, 4000);
  node.addEventListener('click', () => {
    clearTimeout(timer);
    dismiss();
  });
}

// Kept as the shared entry point for surfacing failures (now a toast).
function showError(message) {
  showToast(message, 'error');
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
}

function updateProgress() {
  const total = todos.length;
  const done = todos.filter((t) => t.completed).length;
  const percent = total ? Math.round((done / total) * 100) : 0;

  els.progress.classList.toggle('hidden', total === 0);
  els.progressText.textContent = `${done} of ${total} done`;
  els.progressPercent.textContent = `${percent}%`;
  els.progressBar.style.width = `${percent}%`;
}

// --- Theme -----------------------------------------------------------------

function toggleTheme() {
  const isDark = document.documentElement.classList.toggle('dark');
  try {
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  } catch (_) {
    /* ignore storage errors */
  }
}

function updateFilterButtons() {
  els.filters.querySelectorAll('.filter-btn').forEach((btn) => {
    const isActive = btn.dataset.filter === filter;
    btn.classList.toggle('bg-white', isActive);
    btn.classList.toggle('dark:bg-slate-700', isActive);
    btn.classList.toggle('text-accent-600', isActive);
    btn.classList.toggle('dark:text-accent-300', isActive);
    btn.classList.toggle('shadow-sm', isActive);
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
  updateProgress();
  updateFilterButtons();
}

function renderItem(todo) {
  const node = els.template.content.firstElementChild.cloneNode(true);
  node.dataset.id = todo.id;

  const checkbox = node.querySelector('.toggle');
  const text = node.querySelector('.text-content');
  const editInput = node.querySelector('.edit-input');
  const editBtn = node.querySelector('.edit-btn');
  const deleteBtn = node.querySelector('.delete-btn');

  checkbox.checked = todo.completed;
  text.textContent = todo.text;
  if (todo.completed) {
    text.classList.add('line-through', 'text-slate-400');
  }

  const checkMark = node.querySelector('.check-mark');
  checkbox.addEventListener('change', () => {
    if (checkbox.checked && checkMark) {
      checkMark.classList.remove('animate-check-pop');
      // Force reflow so the animation restarts each time.
      void checkMark.offsetWidth;
      checkMark.classList.add('animate-check-pop');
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
    showToast('Todo added.', 'success');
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
      showToast('Todo deleted.', 'success');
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

if (els.themeToggle) {
  els.themeToggle.addEventListener('click', toggleTheme);
}

loadTodos();
