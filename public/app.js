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
  progressBar: document.getElementById('progress-bar'),
  progressLabel: document.getElementById('progress-label'),
  progressPercent: document.getElementById('progress-percent'),
  progressFill: document.getElementById('progress-fill'),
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

// Build icon nodes via the SVG DOM API (rather than innerHTML) so no
// HTML-string parsing of any kind touches the page, even for these
// fixed, non-user-controlled icons.
function buildSvgIcon(paths) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2.2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('class', 'h-5 w-5');
  for (const [tag, attrs] of paths) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
    svg.appendChild(el);
  }
  return svg;
}

const TOAST_ICON_NODES = {
  success: buildSvgIcon([
    ['path', { d: 'M9 12l2 2 4-4' }],
    ['circle', { cx: '12', cy: '12', r: '9' }],
  ]),
  error: buildSvgIcon([
    ['circle', { cx: '12', cy: '12', r: '9' }],
    ['path', { d: 'M12 8v5M12 16.5v.5' }],
  ]),
};

const TOAST_STYLES = {
  success:
    'bg-success-50 text-success-600 border border-success-100 dark:bg-success-500/15 dark:text-success-500 dark:border-success-500/20',
  error:
    'bg-danger-50 text-danger-600 border border-danger-100 dark:bg-danger-500/15 dark:text-danger-500 dark:border-danger-500/20',
};

function showToast(type, message) {
  const node = els.toastTemplate.content.firstElementChild.cloneNode(true);
  node.classList.add('animate-toast-in');
  TOAST_STYLES[type].split(' ').forEach((c) => node.classList.add(c));
  node.querySelector('.toast-icon').replaceChildren(TOAST_ICON_NODES[type].cloneNode(true));
  node.querySelector('.toast-text').textContent = message;
  els.toasts.appendChild(node);

  const remove = () => {
    node.classList.remove('animate-toast-in');
    node.classList.add('animate-toast-out');
    setTimeout(() => node.remove(), 200);
  };
  setTimeout(remove, type === 'error' ? 4000 : 2500);
}

function showError(message) {
  showToast('error', message);
}

function showSuccess(message) {
  showToast('success', message);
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
  const completed = todos.filter((t) => t.completed).length;
  const remaining = total - completed;
  els.count.textContent = `${remaining} item${remaining === 1 ? '' : 's'} left`;

  // Progress indicator: "N of M done" + animated bar.
  els.progress.classList.toggle('hidden', total === 0);

  // Keep ARIA attributes in sync so assistive technologies can announce progress.
  els.progressBar.setAttribute('aria-valuemin', '0');
  els.progressBar.setAttribute('aria-valuemax', String(total));
  els.progressBar.setAttribute('aria-valuenow', String(completed));

  if (total > 0) {
    const percent = Math.round((completed / total) * 100);
    els.progressLabel.textContent = `${completed} of ${total} done`;
    els.progressPercent.textContent = `${percent}%`;
    els.progressFill.style.width = `${percent}%`;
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
  updateFilterButtons();
}

function renderItem(todo) {
  const node = els.template.content.firstElementChild.cloneNode(true);
  node.dataset.id = todo.id;
  node.classList.add('animate-todo-enter');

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
    showSuccess('Todo added.');
  } catch (err) {
    showError(err.message);
  }
}

async function toggleTodo(todo) {
  try {
    const updated = await request(`${API}/${todo.id}/toggle`, { method: 'PATCH' });
    Object.assign(todo, updated);
    render();
    showSuccess(updated.completed ? 'Todo completed.' : 'Todo marked active.');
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
    showSuccess('Todo updated.');
  } catch (err) {
    showError(err.message);
  } finally {
    render();
  }
}

async function deleteTodo(todo, node) {
  try {
    await request(`${API}/${todo.id}`, { method: 'DELETE' });
    node.classList.add('animate-todo-leave');
    setTimeout(() => {
      todos = todos.filter((t) => t.id !== todo.id);
      render();
    }, 180);
    showSuccess('Todo deleted.');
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

els.themeToggle.addEventListener('click', () => {
  const isDark = document.documentElement.classList.toggle('dark');
  try {
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  } catch (_) {
    /* localStorage may be unavailable (e.g. private mode); theme still applies for this session */
  }
});

loadTodos();
