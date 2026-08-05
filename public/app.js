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
  toasts: document.getElementById('toasts'),
  toastTemplate: document.getElementById('toast-template'),
  themeToggle: document.getElementById('theme-toggle'),
  progress: document.getElementById('progress'),
  progressBar: document.getElementById('progress-bar'),
  progressLabel: document.getElementById('progress-label'),
  progressPercent: document.getElementById('progress-percent'),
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

// --- Toasts ----------------------------------------------------------------

// Draw an inline SVG icon from a set of <path>/<line>/<polyline> specs so the
// markup is built structurally (no innerHTML) and inherits currentColor.
function buildIcon(shapes) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2.4');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('class', 'h-5 w-5');
  for (const shape of shapes) {
    const el = document.createElementNS(SVG_NS, shape.tag);
    for (const [attr, value] of Object.entries(shape.attrs)) {
      el.setAttribute(attr, value);
    }
    svg.appendChild(el);
  }
  return svg;
}

const TOAST_ICONS = {
  success: [{ tag: 'polyline', attrs: { points: '20 6 9 17 4 12' } }],
  error: [
    { tag: 'circle', attrs: { cx: '12', cy: '12', r: '10' } },
    { tag: 'line', attrs: { x1: '12', y1: '8', x2: '12', y2: '12' } },
    { tag: 'line', attrs: { x1: '12', y1: '16', x2: '12.01', y2: '16' } },
  ],
};

const TOAST_STYLES = {
  success:
    'bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-100',
  error: 'bg-red-600 text-white',
};

function showToast(message, type = 'success') {
  const node = els.toastTemplate.content.firstElementChild.cloneNode(true);
  const iconWrap = node.querySelector('.toast-icon');
  const messageEl = node.querySelector('.toast-message');

  node.classList.add(...TOAST_STYLES[type].split(' '));
  iconWrap.classList.add(type === 'error' ? 'text-white' : 'text-emerald-500');
  iconWrap.appendChild(buildIcon(TOAST_ICONS[type] || TOAST_ICONS.success));
  messageEl.textContent = message;

  els.toasts.appendChild(node);

  const remove = () => {
    node.classList.remove('toast-enter');
    node.classList.add('toast-leave');
    setTimeout(() => node.remove(), 240);
  };
  setTimeout(remove, type === 'error' ? 4500 : 2500);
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
  const remaining = todos.filter((t) => !t.completed).length;
  els.count.textContent = `${remaining} item${remaining === 1 ? '' : 's'} left`;
}

function updateProgress() {
  const total = todos.length;
  const done = todos.filter((t) => t.completed).length;
  els.progress.classList.toggle('hidden', total === 0);
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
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
    text.classList.add('line-through', 'text-slate-400', 'dark:text-slate-500');
  }

  checkbox.addEventListener('change', () => toggleTodo(todo));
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
    }, 180);
  } catch (err) {
    showError(err.message);
  }
}

// --- Dark mode -------------------------------------------------------------

function applyTheme(theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  try {
    localStorage.setItem('theme', theme);
  } catch (_) {
    /* ignore storage failures */
  }
}

els.themeToggle.addEventListener('click', () => {
  const isDark = document.documentElement.classList.contains('dark');
  applyTheme(isDark ? 'light' : 'dark');
});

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

loadTodos();
