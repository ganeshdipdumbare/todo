'use strict';

// Simple vanilla-JS frontend talking to the REST API in src/routes/todos.js.

const API = '/api/todos';
const SVG_NS = 'http://www.w3.org/2000/svg';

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
  toastTemplate: document.getElementById('toast-template'),
  toastContainer: document.getElementById('toast-container'),
  themeToggle: document.getElementById('theme-toggle'),
  progress: document.getElementById('progress'),
  progressBar: document.getElementById('progress-bar'),
  progressLabel: document.getElementById('progress-label'),
  progressPercent: document.getElementById('progress-percent'),
  progressTrack: document.getElementById('progress-track'),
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

// --- Icon helpers (safe DOM construction, no innerHTML) --------------------

// Icon path data keyed by name (Lucide-style stroke paths).
const ICON_PATHS = {
  success: ['M20 6 9 17l-5-5'],
  error: ['M12 9v4', 'M12 17h.01', 'M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z'],
};

function makeIcon(name) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2.2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'h-5 w-5');
  for (const d of ICON_PATHS[name] || []) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  }
  return svg;
}

// --- Theme -----------------------------------------------------------------

function isDark() {
  return document.documentElement.classList.contains('dark');
}

function setTheme(dark) {
  document.documentElement.classList.toggle('dark', dark);
  try {
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  } catch (_) {
    /* ignore storage errors */
  }
}

// --- Toasts ----------------------------------------------------------------

const TOAST_STYLES = {
  success:
    'border-emerald-200 bg-emerald-50/90 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200',
  error:
    'border-red-200 bg-red-50/90 text-red-800 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-200',
};

const TOAST_ICON_COLORS = {
  success: 'text-emerald-500 dark:text-emerald-300',
  error: 'text-red-500 dark:text-red-300',
};

function showToast(message, type = 'success') {
  if (!els.toastTemplate || !els.toastContainer) return;

  const toast = els.toastTemplate.content.firstElementChild.cloneNode(true);
  const styles = TOAST_STYLES[type] || TOAST_STYLES.success;
  styles.split(' ').forEach((cls) => toast.classList.add(cls));

  const iconWrap = toast.querySelector('.toast-icon');
  const iconColor = TOAST_ICON_COLORS[type] || TOAST_ICON_COLORS.success;
  iconColor.split(' ').forEach((cls) => iconWrap.classList.add(cls));
  iconWrap.appendChild(makeIcon(type === 'error' ? 'error' : 'success'));

  toast.querySelector('.toast-message').textContent = message;
  if (type === 'error') toast.setAttribute('role', 'alert');

  els.toastContainer.appendChild(toast);

  const remove = () => {
    toast.classList.add('todo-leave');
    setTimeout(() => toast.remove(), 200);
  };
  setTimeout(remove, type === 'error' ? 5000 : 3000);
}

function showError(message) {
  showToast(message, 'error');
}

// --- UI helpers ------------------------------------------------------------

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

  // Progress indicator: "N of M done" + a percentage bar.
  if (total === 0) {
    els.progress.classList.add('hidden');
    return;
  }
  els.progress.classList.remove('hidden');
  const percent = Math.round((done / total) * 100);
  els.progressLabel.textContent = `${done} of ${total} done`;
  els.progressPercent.textContent = `${percent}%`;
  els.progressBar.style.width = `${percent}%`;
  els.progressTrack.setAttribute('aria-valuenow', String(percent));
}

function updateFilterButtons() {
  els.filters.querySelectorAll('.filter-btn').forEach((btn) => {
    const isActive = btn.dataset.filter === filter;
    btn.classList.toggle('bg-white', isActive);
    btn.classList.toggle('text-brand-600', isActive);
    btn.classList.toggle('shadow-sm', isActive);
    btn.classList.toggle('dark:bg-white/10', isActive);
    btn.classList.toggle('dark:text-brand-300', isActive);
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
    if (checkbox.checked && checkIcon) {
      checkIcon.classList.remove('check-pop');
      // Force reflow so the animation replays on every check.
      void checkIcon.offsetWidth;
      checkIcon.classList.add('check-pop');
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
  checkbox.closest('label').classList.add('invisible');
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
    showToast('Todo added.');
  } catch (err) {
    showError(err.message);
  }
}

async function toggleTodo(todo) {
  try {
    const updated = await request(`${API}/${todo.id}/toggle`, { method: 'PATCH' });
    Object.assign(todo, updated);
    render();
    showToast(todo.completed ? 'Todo completed.' : 'Todo reopened.');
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
    showToast('Todo updated.');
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
      showToast('Todo deleted.');
    }, 200);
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
  els.themeToggle.addEventListener('click', () => setTheme(!isDark()));
}

loadTodos();
