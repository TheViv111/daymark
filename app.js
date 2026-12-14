/* Daymark — desktop workspace.
   Layout of this file:
     1. helpers            2. icons            3. data model + migration
     4. persistence        5. ui state         6. shell (rail, organizer, detail)
     7. tasks              8. habits           9. calendar
    10. countdowns/matrix  11. focus/notes/stats/settings
    12. render            13. dialogs         14. actions + gestures
    15. platform integrations (cloud, Android bridge, service worker)
*/

/* ------------------------------------------------------------------ 1. helpers */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (value = '') => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => isoDate(new Date());
const plus = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return isoDate(d); };
const parseDay = (iso) => new Date(`${iso}T12:00:00`);
const startOfWeek = (iso) => { const d = parseDay(iso); d.setDate(d.getDate() - d.getDay()); return d; };
const fmtDay = (iso, opts) => parseDay(iso).toLocaleDateString(undefined, opts || { month: 'short', day: 'numeric' });
const label = (d) => (!d ? '' : d === today() ? 'Today' : d === plus(1) ? 'Tomorrow' : d === plus(-1) ? 'Yesterday' : fmtDay(d));
const minutesFromTime = (time) => { const [h, m] = String(time || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
const timeFromMinutes = (mins) => `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
const monthName = (y, m) => new Date(y, m, 1).toLocaleDateString(undefined, { month: 'long' });

/* ------------------------------------------------------------------ 2. icons */
const icons = {
  checkbox: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m7 12 3 3 7-7"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  inbox: '<path d="M4 4h16v16H4z"/><path d="M4 13h4l2 3h4l2-3h4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2m-17.1 7.1 1.4-1.4m11.4-11.4 1.4-1.4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
  habit: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/><path d="m9 16 2 2 4-4"/>',
  focus: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  matrix: '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>',
  chart: '<path d="M3 3v18h18m-13-7 4-4 4 3 5-7"/>',
  widgets: '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/>',
  settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  close: '<path d="m18 6-12 12M6 6l12 12"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  arrowLeft: '<path d="M19 12H5m6-6-6 6 6 6"/>',
  arrowRight: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  filter: '<path d="M4 6h16M7 12h10m-7 6h4"/>',
  flag: '<path d="M5 21V5m0 0c5-4 9 4 14 0v11c-5 4-9-4-14 0"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  note: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8m-8 4h8"/>',
  sort: '<path d="M4 6h16M7 12h10m-7 6h4"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4m4-5 5 5 5-5m-5 5V3"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  pin: '<path d="M9 4h6l-1 7 3.5 3.5V16H6.5v-1.5L10 11l-1-7Z"/><path d="M12 16v5"/>',
  flame: '<path d="M8 14a4 4 0 0 0 8 0c0-4-4-5-4-10 0 3-2 4-3 6-1 2-1 3 0 4Z"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"/><circle cx="7.6" cy="7.6" r="1.3"/>',
  trash: '<path d="M4 7h16M9 7V5h6v2m-8 0 1 13h8l1-13"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3.6 6h.01M3.6 12h.01M3.6 18h.01"/>',
  board: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="9.5" y="4" width="5" height="11" rx="1.5"/><rect x="16" y="4" width="5" height="14" rx="1.5"/>',
  timeline: '<rect x="2" y="5" width="10" height="4" rx="1.5"/><rect x="8" y="10" width="10" height="4" rx="1.5"/><rect x="13" y="15" width="9" height="4" rx="1.5"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-5-5L5 20"/>',
  link: '<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  sliders: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>'
};
const ic = (name, size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.note}</svg>`;

/* ------------------------------------------------------------------ 3. data model */
const LIST_COLORS = ['#838bc5', '#d29370', '#64a68b', '#bd7ba7', '#5f8fc4', '#c9a24c'];
const TAG_COLORS = ['#6f78b4', '#b4796a', '#5c9c85', '#a877b0', '#4f8fb5', '#b09250'];
const DEFAULT_STATE = {
  tasks: [],
  lists: [{ id: uid(), name: 'Personal', color: LIST_COLORS[0], sections: [] }],
  tags: [],
  habits: [],
  countdowns: [],
  externalCalendars: [],
  focus: { minutes: 25, shortBreak: 5, longBreak: 15, seconds: 1500, running: false, mode: 'Focus', sessions: 0, minutesToday: 0, records: [], sound: 'off', taskId: null, stopwatchSeconds: 0 },
  appearance: 'light',
  accent: 'blue'
};

const DEMO_TASKS = new Set(['t1|Review the Q3 product roadmap', 't2|Reply to Maya about the launch plan', 't3|Pick up groceries for dinner', 't4|Read 20 pages', 't5|Send the revised project brief', 't6|Book a dentist appointment', 't7|Plan next week', 't8|Draft onboarding email']);

/* Move a task's legacy `tag` string into the `tags` array and register tag colors. */
function migrate(data) {
  const next = { ...DEFAULT_STATE, ...(data || {}), focus: { ...DEFAULT_STATE.focus, ...(data?.focus || {}) } };
  next.tasks = (next.tasks || []).filter((t) => !DEMO_TASKS.has(`${t.id}|${t.title}`));
  next.habits = (next.habits || []).filter((h) => !(/^h[1-4]$/.test(h.id) && ['Morning walk', 'Read for 20 minutes', 'Drink enough water', 'Stretch and reset'].includes(h.name)));
  next.lists = (next.lists || DEFAULT_STATE.lists).map((l, i) => ({ id: l.id || uid(), name: l.name, color: l.color || LIST_COLORS[i % LIST_COLORS.length], sections: l.sections || [] }));
  next.tags = next.tags || [];
  next.countdowns = next.countdowns || [];
  next.externalCalendars = next.externalCalendars || [];
  next.focus.records = next.focus.records || [];
  const ensureTag = (name) => { if (name && !next.tags.some((t) => t.name === name)) next.tags.push({ name, color: TAG_COLORS[next.tags.length % TAG_COLORS.length] }); };
  next.tasks = next.tasks.map((t) => {
    const tags = Array.isArray(t.tags) ? [...t.tags] : (t.tag ? [t.tag] : []);
    tags.forEach(ensureTag);
    return {
      id: t.id || uid(),
      title: t.title || '',
      type: t.type || 'task',
      list: t.list || 'Personal',
      sectionId: t.sectionId || null,
      tags,
      due: t.due || '',
      time: t.time || '',
      duration: Number(t.duration) || 25,
      priority: t.priority || '',
      description: t.description || '',
      notes: t.notes || '',
      image: t.image || '',
      checks: t.checks || [],
      recurrence: t.recurrence || '',
      reminder: t.reminder || '',
      remindedAt: t.remindedAt || null,
      pinned: !!t.pinned,
      done: !!t.done,
      completedAt: t.completedAt || null,
      deletedAt: t.deletedAt || null,
      order: t.order || Date.now(),
      createdAt: t.createdAt || new Date().toISOString()
    };
  });
  next.countdowns = next.countdowns.map((c) => ({ id: c.id || uid(), name: c.name || '', date: c.date || '', display: c.display || c.unit || 'days', image: c.image || '' }));
  next.habits = next.habits.map((h) => ({ id: h.id || uid(), name: h.name || '', desc: h.desc || '', icon: h.icon || 'habit', group: h.group || 'Every day', color: h.color || '', log: h.log || {} }));
  // Drop list entries that only existed to hold demo tasks.
  next.lists = next.lists.filter((l) => !((l.name === 'Work' || l.name === 'Learning') && !next.tasks.some((t) => t.list === l.name) && l.sections.length === 0));
  return next;
}

/* ------------------------------------------------------------------ 4. persistence */
let state;
try { state = migrate(JSON.parse(localStorage.getItem('daymark-data') || '{}')); } catch { state = structuredClone(DEFAULT_STATE); }
state.appearance = state.appearance || 'light';
state.accent = state.accent || 'blue';

let cloudSaveTimer;
function queueCloudSave() {
  if (!window.DaymarkCloud?.hasPassword()) return;
  clearTimeout(cloudSaveTimer);
  localStorage.setItem('daymark-cloud-dirty', '1');
  cloudSaveTimer = setTimeout(() => window.DaymarkCloud.write(state)
    .then(() => { localStorage.setItem('daymark-last-sync', new Date().toISOString()); localStorage.removeItem('daymark-cloud-dirty'); })
    .catch((e) => { console.warn('Daymark cloud sync failed', e); toast('Saved locally. Cloud sync failed; check Settings.'); }), 900);
}
function save(syncNative = true, syncCloud = true) {
  const data = JSON.stringify(state);
  localStorage.setItem('daymark-data', data);
  if (syncNative) { try { window.DaymarkBridge?.saveWorkspace(data); } catch (e) { console.warn('Android widget sync failed', e); } }
  if (syncCloud) queueCloudSave();
}
const getTask = (id) => state.tasks.find((t) => t.id === id);
const getList = (name) => state.lists.find((l) => l.name === name);
const liveTasks = () => state.tasks.filter((t) => !t.deletedAt);
const listColor = (name) => getList(name)?.color || '#878fc7';
const tagColor = (name) => state.tags.find((t) => t.name === name)?.color || '#6f78b4';
const openTasks = () => liveTasks().filter((t) => !t.done && t.type !== 'note');

/* ------------------------------------------------------------------ 5. ui state */
const ui = {
  module: 'tasks',
  view: 'today',
  list: null,
  tag: null,
  filter: null,
  listMode: 'list',
  selected: null,
  query: '',
  sort: 'time',
  calendarView: 'month',
  calendarDate: today(),
  calendarHidden: new Set(),
  calendarMonth: new Date().getMonth(),
  calendarYear: new Date().getFullYear(),
  habitsView: 'week',
  habitWeek: 0,
  habitMonth: new Date().getMonth(),
  habitYear: new Date().getFullYear(),
  habitSelected: null,
  countdownFormat: {},
  matrixFocus: false,
  selecting: false,
  sel: new Set(),
  navOpen: false,
  mobileMore: false,
  bandExpanded: false,
  arrangeOpen: false,
  searchOpen: false,
  searchSel: 0
};

const toast = (message, undo) => {
  const el = $('#toast');
  el.innerHTML = undo ? `${esc(message)}<button type="button" class="toast-action">Undo</button>` : esc(message);
  if (undo) el.querySelector('button').onclick = () => { undo(); el.classList.remove('show'); };
  el.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove('show'), undo ? 6000 : 2300);
};

/* ------------------------------------------------------------------ 6. shell */
const PRIMARY_RAIL = [
  ['tasks', 'checkbox', 'Tasks'],
  ['calendar', 'calendar', 'Calendar'],
  ['focus', 'focus', 'Focus'],
  ['habits', 'habit', 'Habits'],
  ['countdowns', 'clock', 'Countdowns'],
  ['matrix', 'matrix', 'Matrix'],
  ['notes', 'note', 'Notes'],
  ['statistics', 'chart', 'Statistics']
];

function rail() {
  const item = ([mod, icon, title]) => `<button class="rail-button ${ui.module === mod ? 'active' : ''}" data-module="${mod}" title="${title}" aria-label="${title}">${ic(icon, 20)}<span class="rail-tip">${title}</span></button>`;
  return `<nav class="rail" aria-label="Main navigation">
    <div class="rail-brand" title="Daymark">${ic('check', 19)}</div>
    <div class="rail-group">${PRIMARY_RAIL.map(item).join('')}</div>
    <div class="rail-bottom">
      <button class="rail-button" data-action="search" title="Search" aria-label="Search">${ic('search', 20)}<span class="rail-tip">Search</span></button>
      <button class="rail-button ${ui.module === 'settings' ? 'active' : ''}" data-module="settings" title="Settings" aria-label="Settings">${ic('settings', 20)}<span class="rail-tip">Settings</span></button>
    </div>
  </nav>`;
}

function organizer() {
  const counts = {
    today: openTasks().filter((t) => t.due && t.due <= today()).length,
    next7: openTasks().filter((t) => t.due > today() && t.due <= plus(6)).length,
    inbox: openTasks().filter((t) => !t.due && t.type !== 'note').length
  };
  const entry = (view, icon, name, count, extra = '') => `<button class="org-row ${ui.view === view && !extra ? 'active' : ''}" data-view="${view}" ${extra}>
    <span class="org-icon">${ic(icon, 16)}</span><span class="org-name">${esc(name)}</span>${count ? `<span class="count">${count}</span>` : ''}</button>`;
  const listRows = state.lists.map((l) => {
    const n = openTasks().filter((t) => t.list === l.name).length;
    return `<div class="org-row-wrap">
      <button class="org-row ${ui.view === 'list' && ui.list === l.name ? 'active' : ''}" data-view="list" data-name="${esc(l.name)}">
        <span class="project-dot" style="background:${esc(l.color)}"></span><span class="org-name">${esc(l.name)}</span>${n ? `<span class="count">${n}</span>` : ''}
      </button>
      <button class="org-mini" data-action="new-section" data-name="${esc(l.name)}" title="Add section">${ic('plus', 13)}</button>
    </div>`;
  }).join('');
  const tagRows = state.tags.length ? `<div class="org-label">Tags</div>${state.tags.map((t) => {
    const n = openTasks().filter((x) => (x.tags || []).includes(t.name)).length;
    return `<button class="org-row ${ui.view === 'tag' && ui.tag === t.name ? 'active' : ''}" data-view="tag" data-name="${esc(t.name)}">
      <span class="tag-dot" style="background:${esc(t.color)}"></span><span class="org-name">${esc(t.name)}</span>${n ? `<span class="count">${n}</span>` : ''}</button>`;
  }).join('')}` : '';
  return `<aside class="organizer ${ui.module === 'tasks' ? '' : 'hidden'}" aria-label="Task organizer">
    ${entry('today', 'sun', 'Today', counts.today)}
    ${entry('next7', 'calendar', 'Next 7 Days', counts.next7)}
    ${entry('inbox', 'inbox', 'Inbox', counts.inbox)}
    <div class="org-label">Lists</div>
    ${listRows}
    <button class="org-row org-add" data-action="new-list"><span class="org-icon">${ic('plus', 15)}</span><span class="org-name">New list</span></button>
    ${tagRows}
    <div class="org-label">More</div>
    ${entry('completed', 'check', 'Completed', 0)}
    ${entry('trash', 'trash', 'Trash', 0)}
  </aside>`;
}

/* Row used by task lists, search results, and pickers. */
function taskRow(t, opts = {}) {
  const chips = [];
  if (t.time) chips.push(`${ic('clock', 11)} ${esc(t.time)}`);
  if (t.list) chips.push(`<span class="row-list" style="--dot:${esc(listColor(t.list))}">${esc(t.list)}</span>`);
  (t.tags || []).forEach((tag) => chips.push(`<span class="tag" style="--tag:${esc(tagColor(tag))}">${esc(tag)}</span>`));
  if (t.checks?.length) chips.push(`${ic('check', 11)} ${t.checks.filter((c) => c.done).length}/${t.checks.length}`);
  if (t.recurrence) chips.push(ic('repeat', 11));
  const selectable = ui.selecting;
  const selected = selectable && ui.sel.has(t.id);
  return `<div class="task-row ${t.done ? 'done' : ''} ${selectable ? 'selectable' : ''} ${selected ? 'selected' : ''} ${ui.selected === t.id ? 'focused' : ''}" data-id="${esc(t.id)}">
    <button class="task-check ${selectable ? 'select-check' : ''} priority-${esc(t.priority || 'none')}" data-action="${selectable ? 'select-toggle' : 'toggle'}" data-id="${esc(t.id)}" aria-label="${selectable ? 'Select task' : 'Complete task'}">
      <svg class="check-tick" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>
    </button>
    <div class="task-main" data-action="${selectable ? 'select-toggle' : 'select'}" data-id="${esc(t.id)}" ${selectable ? '' : 'draggable="true"'}>
      <div class="task-title">${esc(t.title)}</div>
      ${chips.length ? `<div class="task-meta">${chips.join(' · ')}</div>` : ''}
    </div>
    <div class="task-side">
      ${t.due ? `<span class="task-date">${esc(label(t.due))}</span>` : ''}
      ${t.pinned ? `<span class="pin-mark">${ic('pin', 12)}</span>` : ''}
      ${selectable ? '' : `<span class="priority-mark ${esc(t.priority || '')}" title="${esc(t.priority || 'No')} priority"></span><button class="subtle-icon" data-action="select" data-id="${esc(t.id)}">${ic('more', 15)}</button>`}
    </div>
  </div>`;
}

/* Detail editor shown in the right column on Tasks and Habits. */
function emptyDetail() {
  return `<div class="detail-empty"><div class="detail-empty-mark">${ic('checkbox', 26)}</div><strong>Nothing selected</strong><p>Pick a task to see its list, tags, date, checklist, and notes.</p></div>`;
}

function detailPanel() {
  if (ui.module === 'habits') return habitDetailPanel();
  const t = ui.selected ? getTask(ui.selected) : null;
  if (!t) return emptyDetail();
  const list = state.lists.find((l) => l.name === t.list);
  const sections = list?.sections || [];
  const tags = state.tags.map((tag) => `<button class="tag-chip ${t.tags.includes(tag.name) ? 'on' : ''}" style="--tag:${esc(tag.color)}" data-action="detail-tag" data-name="${esc(tag.name)}">${esc(tag.name)}</button>`).join('');
  return `<div class="detail-panel" data-id="${esc(t.id)}">
    <div class="detail-head">
      <span class="detail-kicker">${t.type === 'note' ? 'Note' : 'Task'}</span>
      <div class="detail-head-actions">
        <button class="subtle-icon" data-action="detail-more" data-id="${esc(t.id)}" title="More">${ic('more', 16)}</button>
        <button class="subtle-icon" data-action="close-detail" title="Close">${ic('close', 16)}</button>
      </div>
    </div>
    <div class="detail-scroll">
      <div class="detail-title-row">
        <button class="task-check priority-${esc(t.priority || 'none')}" data-action="toggle" data-id="${esc(t.id)}" aria-label="Complete task"><svg class="check-tick" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg></button>
        <div class="rich-title" contenteditable="true" data-rich="title" data-id="${esc(t.id)}" data-placeholder="Task name">${esc(t.title)}</div>
      </div>

      <div class="detail-rows">
        <label class="detail-field"><span>List</span>
          <select data-field="list" data-id="${esc(t.id)}">${state.lists.map((l) => `<option value="${esc(l.name)}" ${l.name === t.list ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select>
        </label>
        <label class="detail-field"><span>Section</span>
          <select data-field="sectionId" data-id="${esc(t.id)}"><option value="">None</option>${sections.map((s) => `<option value="${esc(s.id)}" ${t.sectionId === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>
        </label>
        <label class="detail-field"><span>Due date</span>
          <input type="date" data-field="due" data-id="${esc(t.id)}" value="${esc(t.due)}">
        </label>
        <label class="detail-field"><span>Time</span>
          <input type="time" data-field="time" data-id="${esc(t.id)}" value="${esc(t.time)}">
        </label>
        <label class="detail-field"><span>Duration (min)</span>
          <input type="number" min="5" step="5" data-field="duration" data-id="${esc(t.id)}" value="${Number(t.duration) || 25}">
        </label>
        <label class="detail-field"><span>Priority</span>
          <select data-field="priority" data-id="${esc(t.id)}">${[['', 'None'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']].map(([v, l]) => `<option value="${v}" ${(t.priority || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
        </label>
        <label class="detail-field"><span>Repeat</span>
          <select data-field="recurrence" data-id="${esc(t.id)}"><option value="">Does not repeat</option>${['Daily', 'Weekdays', 'Weekly', 'Monthly', 'Yearly'].map((r) => `<option ${t.recurrence === r ? 'selected' : ''}>${r}</option>`).join('')}</select>
        </label>
        <label class="detail-field"><span>Reminder</span>
          <select data-field="reminder" data-id="${esc(t.id)}"><option value="">No reminder</option>${['At time', '5 minutes before', '30 minutes before'].map((r) => `<option ${t.reminder === r ? 'selected' : ''}>${r}</option>`).join('')}</select>
        </label>
      </div>

      <div class="detail-block">
        <div class="detail-block-label">Tags</div>
        <div class="tag-picker">${tags}<input class="tag-input" data-action="tag-input" data-id="${esc(t.id)}" placeholder="Add tag" aria-label="Add a tag"></div>
      </div>

      <div class="detail-block">
        <div class="detail-block-label">Description</div>
        <div class="rich-body" contenteditable="true" data-rich="description" data-id="${esc(t.id)}" data-placeholder="Write freely — bold, lists, links.">${t.description || ''}</div>
        <div class="rich-toolbar">
          <button type="button" data-action="rich" data-cmd="bold" data-id="${esc(t.id)}"><b>B</b></button>
          <button type="button" data-action="rich" data-cmd="italic" data-id="${esc(t.id)}"><i>I</i></button>
          <button type="button" data-action="rich" data-cmd="insertUnorderedList" data-id="${esc(t.id)}">${ic('list', 14)}</button>
          <button type="button" data-action="rich-link" data-id="${esc(t.id)}">${ic('link', 14)}</button>
        </div>
      </div>

      <div class="detail-block">
        <div class="detail-block-label">Checklist</div>
        ${(t.checks || []).map((c, i) => { const item = typeof c === 'string' ? { title: c, done: false } : c; return `<div class="detail-check"><input type="checkbox" data-action="check-item" data-id="${esc(t.id)}" data-index="${i}" ${item.done ? 'checked' : ''}><input class="check-title" aria-label="Checklist item" value="${esc(item.title)}" data-action="edit-check" data-id="${esc(t.id)}" data-index="${i}"><button class="check-delete" type="button" data-action="delete-check" data-id="${esc(t.id)}" data-index="${i}">${ic('close', 13)}</button></div>`; }).join('')}
        <form class="checklist-editor" id="check-form" data-id="${esc(t.id)}"><input name="check" placeholder="Add an item"><button class="soft-button">${ic('plus', 14)}</button></form>
      </div>

      <div class="detail-block">
        <div class="detail-block-label">Notes</div>
        <textarea class="detail-notes" data-field="notes" data-id="${esc(t.id)}" placeholder="Links, context, or a reference.">${esc(t.notes)}</textarea>
      </div>

      ${t.image ? `<img class="detail-attachment" src="${esc(t.image)}" alt="Task attachment">` : ''}
    </div>
    <div class="detail-foot">
      <button class="soft-button" data-action="convert-note" data-id="${esc(t.id)}">${t.type === 'note' ? 'Convert to task' : 'Convert to note'}</button>
      <button class="soft-button danger-text" data-action="delete" data-id="${esc(t.id)}">${ic('trash', 14)} Delete</button>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ 7. tasks */
function tasksForView() {
  if (ui.view === 'trash') return state.tasks.filter((t) => t.deletedAt).sort((a, b) => (b.deletedAt || '').localeCompare(a.deletedAt || ''));
  let items = liveTasks().filter((t) => t.type !== 'note');
  if (ui.view === 'today') items = items.filter((t) => t.due && t.due <= today());
  else if (ui.view === 'next7') items = items.filter((t) => t.due > today() && t.due <= plus(6));
  else if (ui.view === 'inbox') items = items.filter((t) => !t.due);
  else if (ui.view === 'list') items = items.filter((t) => t.list === ui.list);
  else if (ui.view === 'tag') items = items.filter((t) => (t.tags || []).includes(ui.tag));
  else if (ui.view === 'completed') items = items.filter((t) => t.done);
  if (ui.view !== 'completed') items = items.filter((t) => !t.done || ui.view === 'trash');
  const f = ui.filter;
  if (f) {
    if (['high', 'medium', 'low'].includes(f.priority || '')) items = items.filter((t) => t.priority === f.priority);
    if (f.due === 'today') items = items.filter((t) => t.due === today());
    if (f.due === 'week') items = items.filter((t) => t.due && t.due >= today() && t.due <= plus(6));
    if (f.due === 'overdue') items = items.filter((t) => t.due && t.due < today());
    if (f.list) items = items.filter((t) => t.list === f.list);
    if (f.tag) items = items.filter((t) => (t.tags || []).includes(f.tag));
  }
  const rank = { high: 0, medium: 1, low: 2 };
  items.sort((a, b) => Number(a.done) - Number(b.done)
    || Number(!!b.pinned) - Number(!!a.pinned)
    || (ui.sort === 'manual' ? (a.order || 0) - (b.order || 0)
      : ui.sort === 'priority' ? (rank[a.priority] ?? 3) - (rank[b.priority] ?? 3)
        : ui.sort === 'due' ? (a.due || '9999').localeCompare(b.due || '9999')
          : (a.time || '99:99').localeCompare(b.time || '99:99')));
  return items;
}

function viewTitle() {
  if (ui.view === 'today') return ['Today', 'A little progress adds up.'];
  if (ui.view === 'next7') return ['Next 7 Days', 'Today through the next six days.'];
  if (ui.view === 'inbox') return ['Inbox', 'A quiet place to capture everything.'];
  if (ui.view === 'list') return [ui.list, `${tasksForView().length} tasks in this list`];
  if (ui.view === 'tag') return [`#${ui.tag}`, 'Everything with this tag.'];
  if (ui.view === 'completed') return ['Completed', 'Everything you finished, by day.'];
  if (ui.view === 'trash') return ['Trash', 'Deleted tasks can be restored here.'];
  return ['Tasks', ''];
}

function groupByDay(items) {
  const map = new Map();
  items.forEach((t) => { const key = (t.completedAt || '').slice(0, 10) || 'No date'; (map.get(key) || map.set(key, []).get(key)).push(t); });
  return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
}

function trashRow(t) {
  return `<div class="task-row trash" data-id="${esc(t.id)}">
    <div class="task-main"><div class="task-title">${esc(t.title)}</div><div class="task-meta">${esc(t.list || 'Inbox')} · deleted ${t.deletedAt ? new Date(t.deletedAt).toLocaleDateString() : ''}</div></div>
    <div class="task-side"><button class="soft-button" data-action="restore" data-id="${esc(t.id)}">Restore</button><button class="soft-button danger-text" data-action="purge" data-id="${esc(t.id)}">Delete</button></div>
  </div>`;
}

function tasksPage() {
  const items = tasksForView();
  const [title, subtitle] = viewTitle();
  const list = getList(ui.list);
  const showMode = ui.view === 'list' && list;
  const heading = `<header class="page-head">
    <div class="page-head-main">
      <h1 class="page-title">${esc(title)}</h1>
      <div class="page-subtitle">${esc(subtitle)}</div>
    </div>
    <div class="page-actions">
      ${showMode ? `<div class="segmented">${[['list', 'list', 'List'], ['board', 'board', 'Board'], ['timeline', 'timeline', 'Timeline']].map(([m, i, l]) => `<button class="seg ${ui.listMode === m ? 'active' : ''}" data-action="list-mode" data-value="${m}" title="${l}">${ic(i, 15)}<span>${l}</span></button>`).join('')}</div>` : ''}
      ${ui.view === 'today' && !ui.selecting ? `<button class="soft-button" data-action="plan-day">${ic('calendar', 14)} Plan day</button>` : ''}
      <button class="soft-button ${ui.selecting ? 'selected' : ''}" data-action="select-mode">${ic('check', 14)} Select</button>
      <button class="soft-button" data-action="sort">${ic('sort', 14)} ${esc(ui.sort)}</button>
      <button class="soft-button" data-action="filter-menu">${ic('filter', 14)} Filter${ui.filter ? ' •' : ''}</button>
    </div>
  </header>`;

  const filterBar = ui.filter ? `<div class="filter-bar"><span class="filter-chip">${filterLabel(ui.filter)} <button data-action="filter-clear">${ic('close', 12)}</button></span></div>` : '';

  if (ui.view === 'trash') {
    return `${heading}${filterBar}<section class="task-panel">${items.length ? items.map(trashRow).join('') : `<div class="empty-state"><strong>Trash is empty</strong>Deleted tasks stay here until you remove them.</div>`}</section>`;
  }

  if (ui.view === 'completed') {
    const groups = groupByDay(items);
    return `${heading}<section class="task-panel">${groups.length ? groups.map(([day, list2]) => `<div class="section-label">${day === 'No date' ? 'Completed' : fmtDay(day, { weekday: 'long', month: 'long', day: 'numeric' })}<span class="line"></span></div><div class="task-list">${list2.map((t) => taskRow(t)).join('')}</div>`).join('') : `<div class="empty-state"><strong>Nothing completed yet</strong>Finished tasks collect here by day.</div>`}</section>`;
  }

  if (showMode && ui.listMode === 'board') return `${heading}${boardView(list)}`;
  if (showMode && ui.listMode === 'timeline') return `${heading}${timelineView(items)}`;

  const inlineAdd = `<form class="inline-add-form" id="inline-add" data-list="${esc(ui.list || '')}">${ic('plus', 15)}<input name="title" placeholder="Add a task…" autocomplete="off"><button class="primary-button" type="submit">Add</button></form>`;

  let body;
  if (showMode && (list.sections || []).length) {
    const ungrouped = items.filter((t) => !t.sectionId);
    body = `${ungrouped.length ? `<div class="task-list">${ungrouped.map((t) => taskRow(t)).join('')}</div>` : ''}
      ${list.sections.map((s) => {
      const secItems = items.filter((t) => t.sectionId === s.id);
      return `<div class="list-section"><div class="section-label"><span class="section-name" contenteditable="true" data-action="rename-section" data-name="${esc(list.name)}" data-id="${esc(s.id)}">${esc(s.name)}</span><span class="line"></span><button class="subtle-icon" data-action="delete-section" data-name="${esc(list.name)}" data-id="${esc(s.id)}" title="Remove section">${ic('close', 13)}</button></div>
        <div class="task-list">${secItems.map((t) => taskRow(t)).join('')}</div></div>`;
    }).join('')}
      <button class="inline-add" data-action="new-section" data-name="${esc(list.name)}">${ic('plus', 15)} Add section</button>`;
  } else {
    const pending = items.filter((t) => !t.done);
    const done = items.filter((t) => t.done);
    body = `${pending.length ? `<div class="task-list">${pending.map((t) => taskRow(t)).join('')}</div>` : `<div class="empty-state"><strong>Nothing on your list</strong>Take a breath, or add something new.</div>`}
      ${incrementalDone(done)}`;
  }

  const selectBar = ui.selecting ? `<div class="select-bar"><span class="select-count">${ui.sel.size} selected</span><button class="soft-button" data-action="sel-done">${ic('check', 14)} Done</button><button class="soft-button danger-text" data-action="sel-delete">${ic('trash', 14)} Delete</button><button class="soft-button" data-action="sel-clear">Cancel</button></div>` : '';
  return `${heading}${filterBar}${selectBar}<section class="task-panel">${inlineAdd}${body}</section>`;
}

function incrementalDone(done) {
  return done.length ? `<div class="section-label">Completed<span class="line"></span></div><div class="task-list">${done.map((t) => taskRow(t)).join('')}</div>` : '';
}

function boardView(list) {
  const columns = [{ id: '', name: 'No section' }, ...(list.sections || [])];
  const items = tasksForView();
  return `<div class="board">${columns.map((col) => {
    const colItems = items.filter((t) => (t.sectionId || '') === col.id);
    return `<section class="board-column"><header class="board-head"><span class="section-name" ${col.id ? `contenteditable="true" data-action="rename-section" data-name="${esc(list.name)}" data-id="${esc(col.id)}"` : ''}>${esc(col.name)}</span><span class="count">${colItems.length}</span></header>
      <div class="board-body">${colItems.map((t) => `<button class="board-card" data-action="select" data-id="${esc(t.id)}" draggable="true"><span class="board-card-title">${esc(t.title)}</span>${t.due ? `<span class="board-card-meta">${ic('calendar', 11)} ${esc(label(t.due))}</span>` : ''}</button>`).join('')}
      <button class="inline-add" data-action="new-task" data-section="${esc(col.id)}">${ic('plus', 14)} Add</button></div></section>`;
  }).join('')}<button class="board-add" data-action="new-section" data-name="${esc(list.name)}">${ic('plus', 16)} Add section</button></div>`;
}

/* Timeline (Gantt) view for a list: each task is a bar across the days it spans. */
function timelineView(items) {
  const dated = items.filter((t) => t.due).sort((a, b) => a.due.localeCompare(b.due));
  if (!dated.length) return `<section class="task-panel"><div class="empty-state"><strong>No dated tasks</strong>Add dates to see them on the timeline.</div></section>`;
  const first = parseDay(dated[0].due);
  const last = parseDay(dated[dated.length - 1].due);
  const days = [];
  for (let d = new Date(first); d <= last; d.setDate(d.getDate() + 1)) days.push(new Date(d));
  if (days.length < 7) for (let i = days.length; i < 7; i++) { const d = new Date(days[days.length - 1]); d.setDate(d.getDate() + 1); days.push(d); }
  const colWidth = 46;
  const grid = `grid-template-columns:220px repeat(${days.length},${colWidth}px)`;
  const todayIso = today();
  const head = `<div class="gantt-row gantt-head" style="${grid}"><div class="gantt-name">Task</div>${days.map((d) => `<div class="gantt-day ${isoDate(d) === todayIso ? 'today' : ''}"><span>${d.toLocaleDateString(undefined, { weekday: 'short' })}</span><b>${d.getDate()}</b></div>`).join('')}</div>`;
  const offset = (iso) => Math.round((parseDay(iso) - parseDay(isoDate(first))) / 86400000);
  const rows = dated.map((t) => {
    const start = offset(t.due);
    const span = clamp(Math.ceil((Number(t.duration) || 25) / (8 * 60)), 1, 3);
    return `<div class="gantt-row" style="${grid}" data-id="${esc(t.id)}">
      <button class="gantt-name" data-action="select" data-id="${esc(t.id)}"><span class="project-dot" style="background:${esc(listColor(t.list))}"></span>${esc(t.title)}</button>
      ${days.map((d, i) => i === start ? `<button class="gantt-bar" style="grid-column:${i + 2} / span ${span};--tint:${esc(listColor(t.list))}" data-action="select" data-id="${esc(t.id)}" title="${esc(t.title)}">${esc(t.title)}</button>` : (i > start && i < start + span ? '' : `<div class="gantt-cell" style="grid-column:${i + 2}"></div>`)).join('')}
    </div>`;
  }).join('');
  return `<section class="gantt-wrap"><div class="gantt-scroll">${head}${rows}</div></section>`;
}

function filterLabel(f) {
  const parts = [];
  if (f.priority) parts.push(`${f.priority} priority`);
  if (f.due) parts.push(f.due === 'week' ? 'due this week' : `due ${f.due}`);
  if (f.list) parts.push(`in ${f.list}`);
  if (f.tag) parts.push(`#${f.tag}`);
  return parts.join(', ') || 'Filtered';
}
/* ------------------------------------------------------------------ 8. habits */
function habitStreak(h) {
  let d = new Date();
  if (!h.log?.[isoDate(d)]) d.setDate(d.getDate() - 1);
  let n = 0;
  while (h.log?.[isoDate(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function habitMonthRate(h) {
  const y = ui.habitYear, m = ui.habitMonth;
  const total = new Date(y, m + 1, 0).getDate();
  let hit = 0;
  for (let i = 1; i <= total; i++) if (h.log?.[isoDate(new Date(y, m, i))]) hit++;
  return { hit, total, rate: Math.round((hit / total) * 100) };
}
function habitTotal(h) { return Object.values(h.log || {}).filter(Boolean).length; }
function weekDaysFor(offset) {
  const d = new Date();
  d.setDate(d.getDate() - d.getDay() + offset * 7);
  return Array.from({ length: 7 }, (_, i) => { const x = new Date(d); x.setDate(x.getDate() + i); return isoDate(x); });
}

function habitsPage() {
  const days = weekDaysFor(ui.habitWeek);
  const fullDay = (iso) => state.habits.length > 0 && state.habits.every((h) => h.log?.[iso]);
  const strip = `<div class="habit-strip">${days.map((iso) => `<button class="habit-strip-day ${iso === today() ? 'today' : ''}" data-action="habit-open-day" data-date="${iso}">
      <span>${parseDay(iso).toLocaleDateString(undefined, { weekday: 'short' })}</span><b>${parseDay(iso).getDate()}</b>
      <i class="strip-check ${fullDay(iso) ? 'on' : ''}">${fullDay(iso) ? ic('check', 11) : ''}</i></button>`).join('')}</div>`;

  const groups = new Map();
  state.habits.forEach((h) => { const g = h.group || 'Every day'; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(h); });
  const groupMarkup = [...groups.entries()].map(([name, habits]) => `<div class="habit-group"><div class="section-label">${esc(name)}<span class="line"></span></div>
    <div class="habit-cards">${habits.map((h) => `<article class="habit-card ${ui.habitSelected === h.id ? 'active' : ''}" data-action="habit-select" data-id="${esc(h.id)}">
      <div class="habit-card-top"><span class="habit-card-icon">${ic(h.icon || 'habit', 16)}</span>
        <div class="habit-card-name">${esc(h.name)}<small>${esc(h.desc || '')}</small></div></div>
      <div class="habit-card-stats"><span>${habitTotal(h)} check-ins</span><span class="streak">${ic('flame', 11)} ${habitStreak(h)}</span></div>
      <div class="habit-dots">${days.map((iso) => `<button class="habit-dot ${h.log?.[iso] ? 'on' : ''}" data-action="habit" data-id="${esc(h.id)}" data-date="${iso}" aria-label="Check in ${esc(h.name)}">${h.log?.[iso] ? ic('check', 12) : ''}</button>`).join('')}</div>
    </article>`).join('')}</div></div>`).join('');

  return `<header class="page-head"><div class="page-head-main"><h1 class="page-title">Habits</h1><div class="page-subtitle">Small things, done consistently.</div></div>
    <div class="page-actions">
      <button class="subtle-icon" data-action="habit-week" data-value="-1">${ic('left', 16)}</button>
      <button class="soft-button" data-action="habit-week" data-value="0">This week</button>
      <button class="subtle-icon" data-action="habit-week" data-value="1">${ic('right', 16)}</button>
      <button class="primary-button" data-action="new-habit">${ic('plus', 15)} New habit</button>
    </div></header>
    <section class="habit-board">
      ${strip}
      ${state.habits.length ? groupMarkup : `<div class="empty-state"><strong>No habits yet</strong>Add a small routine you want to keep.</div>`}
      ${state.habits.length ? habitHeat() : ''}
    </section>`;
}

function heatDays() { const end = new Date(); const start = new Date(end); start.setDate(start.getDate() - 83); return Array.from({ length: 84 }, (_, i) => { const d = new Date(start); d.setDate(d.getDate() + i); return isoDate(d); }); }
function habitHeat() {
  const days = heatDays();
  return `<div class="habit-heat"><div class="habit-heat-head"><span>Last 12 weeks</span><span>${label(days[0])} – ${label(days[days.length - 1])}</span></div>
    ${state.habits.map((h) => `<div class="habit-heat-row"><div class="habit-heat-name">${ic(h.icon || 'habit', 13)} ${esc(h.name)}</div>
      <div class="habit-heat-cells">${days.map((d) => `<button class="heat-cell ${h.log?.[d] ? 'on' : ''}" data-action="habit" data-id="${esc(h.id)}" data-date="${d}" aria-label="${esc(h.name)} on ${d}"></button>`).join('')}</div></div>`).join('')}</div>`;
}

function habitDetailPanel() {
  const h = ui.habitSelected ? state.habits.find((x) => x.id === ui.habitSelected) : null;
  if (!h) return `<div class="detail-empty"><div class="detail-empty-mark">${ic('habit', 26)}</div><strong>No habit selected</strong><p>Choose a habit to see its streak, monthly rate, and check-in calendar.</p></div>`;
  const { hit, total, rate } = habitMonthRate(h);
  const y = ui.habitYear, m = ui.habitMonth;
  const first = new Date(y, m, 1);
  const startPad = first.getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startPad; i++) cells.push('<span class="habit-cal-cell muted"></span>');
  for (let d = 1; d <= daysInMonth; d++) { const iso = isoDate(new Date(y, m, d)); const on = h.log?.[iso]; cells.push(`<button class="habit-cal-cell ${on ? 'on' : ''} ${iso === today() ? 'today' : ''}" data-action="habit" data-id="${esc(h.id)}" data-date="${iso}">${d}${on ? `<i>${ic('check', 9)}</i>` : ''}</button>`); }
  return `<div class="detail-panel">
    <div class="detail-head"><span class="detail-kicker">Habit</span><button class="subtle-icon" data-action="close-detail">${ic('close', 16)}</button></div>
    <div class="detail-scroll">
      <div class="habit-detail-hero">${ic(h.icon || 'habit', 24)}<h2>${esc(h.name)}</h2><p>${esc(h.desc || '')}</p></div>
      <div class="habit-detail-stats">
        <div><strong>${hit}</strong><span>check-ins this month</span></div>
        <div><strong>${total}</strong><span>total check-ins</span></div>
        <div><strong>${rate}%</strong><span>monthly rate</span></div>
        <div><strong>${habitStreak(h)}</strong><span>day streak</span></div>
      </div>
      <div class="habit-cal-head"><button class="subtle-icon" data-action="habit-month" data-value="-1">${ic('left', 15)}</button><strong>${monthName(y, m)} ${y}</strong><button class="subtle-icon" data-action="habit-month" data-value="1">${ic('right', 15)}</button></div>
      <div class="habit-cal-weekdays">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => `<span>${d}</span>`).join('')}</div>
      <div class="habit-cal">${cells.join('')}</div>
    </div>
    <div class="detail-foot"><button class="soft-button" data-action="edit-habit" data-id="${esc(h.id)}">Edit</button><button class="soft-button danger-text" data-action="delete-habit" data-id="${esc(h.id)}">Delete</button></div>
  </div>`;
}

/* ------------------------------------------------------------------ 9. calendar */
const CAL_VIEWS = [['year', 'Year'], ['month', 'Month'], ['week', 'Week'], ['day', 'Day'], ['agenda', 'Agenda'], ['multiday', 'Multi-Day'], ['multiweek', 'Multi-Week']];
const HOUR_H = 48;
const DAY_START_BAND = 7; // midnight–7am collapses into one band

function tasksOn(iso) { return liveTasks().filter((t) => t.due === iso && t.type !== 'note' && !ui.calendarHidden.has(t.list)); }
function externalOn(iso) {
  const out = [];
  state.externalCalendars.forEach((cal) => (cal.events || []).forEach((e) => { if ((e.start || '').slice(0, 10) === iso) out.push({ ...e, color: cal.color, calName: cal.name }); }));
  return out;
}
function calPeriodLabel() {
  const d = parseDay(ui.calendarDate);
  switch (ui.calendarView) {
    case 'year': return String(ui.calendarYear);
    case 'month': return `${monthName(ui.calendarYear, ui.calendarMonth)} ${ui.calendarYear}`;
    case 'day': return d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
    case 'multiday': return '3 days';
    case 'multiweek': return '2 weeks';
    default: { const s = startOfWeek(ui.calendarDate); const e = new Date(s); e.setDate(e.getDate() + 6); return `${fmtDay(isoDate(s))} – ${fmtDay(isoDate(e))}`; }
  }
}

function calendarPage() {
  const isTimeGrid = ['week', 'day', 'multiday'].includes(ui.calendarView);
  const heading = `<header class="page-head cal-head">
    <div class="page-head-main cal-title"><span class="cal-title-icon">${ic('calendar', 20)}</span><h1 class="page-title">${esc(calPeriodLabel())}</h1></div>
    <div class="page-actions">
      <button class="icon-button" data-action="new-task" title="Add task">${ic('plus', 18)}</button>
      <button class="soft-button" data-action="cal-menu">${ic('grid', 14)} View ${ic('chevron', 12)}</button>
      <button class="subtle-icon" data-action="cal-prev">${ic('left', 16)}</button>
      <button class="soft-button" data-action="cal-today">Today</button>
      <button class="subtle-icon" data-action="cal-next">${ic('right', 16)}</button>
      <button class="subtle-icon" data-action="cal-more" title="More">${ic('more', 16)}</button>
    </div></header>
    <div class="cal-menu ${ui.calMenu ? 'open' : ''}">${CAL_VIEWS.map(([v, l]) => `<button class="${ui.calendarView === v ? 'active' : ''}" data-action="cal-view" data-value="${v}">${l}</button>`).join('')}</div>
    <div class="cal-more-menu ${ui.moreMenu ? 'open' : ''}">
      <div class="cal-more-label">Lists</div>
      ${state.lists.map((l) => `<label class="cal-more-item"><input type="checkbox" data-action="cal-visibility" data-name="${esc(l.name)}" ${ui.calendarHidden.has(l.name) ? '' : 'checked'}><span class="project-dot" style="background:${esc(l.color)}"></span>${esc(l.name)}</label>`).join('')}
      <button class="cal-more-item" data-action="arrange">${ic('sliders', 15)} Arrange undated</button>
      <button class="cal-more-item" data-action="cal-subscribe">${ic('link', 15)} External calendars</button>
    </div>`;

  let body;
  if (ui.calendarView === 'year') body = yearView();
  else if (ui.calendarView === 'month') body = monthView();
  else if (ui.calendarView === 'agenda') body = agendaView();
  else if (ui.calendarView === 'multiweek') body = multiWeekView();
  else if (isTimeGrid) body = timeGridView();
  else body = monthView();

  const pill = `<div class="cal-pill">${CAL_VIEWS.map(([v, l]) => `<button class="${ui.calendarView === v ? 'active' : ''}" data-action="cal-view" data-value="${v}">${l}</button>`).join('')}</div>`;
  return `${heading}<div class="cal-body">${body}</div>${pill}${ui.arrangeOpen ? arrangeDrawer() : ''}`;
}

function yearView() {
  const y = ui.calendarYear;
  return `<div class="year-grid">${Array.from({ length: 12 }, (_, m) => {
    const first = new Date(y, m, 1);
    const start = new Date(y, m, 1 - first.getDay());
    const cells = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(d.getDate() + i); const iso = isoDate(d); const busy = tasksOn(iso).length; return `<button class="year-day ${d.getMonth() !== m ? 'muted' : ''} ${iso === today() ? 'today' : ''} ${busy ? 'busy' : ''}" data-action="cal-open-day" data-date="${iso}">${d.getDate()}</button>`; }).join('');
    return `<div class="year-month"><button class="year-month-name" data-action="cal-open-month" data-value="${m}">${monthName(y, m)}</button>
      <div class="year-weekdays">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((x) => `<i>${x}</i>`).join('')}</div>
      <div class="year-days">${cells}</div></div>`;
  }).join('')}</div>`;
}

function monthView() {
  const y = ui.calendarYear, m = ui.calendarMonth;
  const start = new Date(y, m, 1 - new Date(y, m, 1).getDay());
  const days = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(d.getDate() + i); return d; });
  return `<div class="month-grid">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((x) => `<div class="month-weekday">${x}</div>`).join('')}
    ${days.map((d) => {
    const iso = isoDate(d);
    const items = tasksOn(iso);
    const ext = externalOn(iso);
    return `<div class="month-cell ${d.getMonth() !== m ? 'muted' : ''}" data-date="${iso}">
        <div class="month-cell-head"><span class="month-date ${iso === today() ? 'today' : ''}">${d.getDate()}</span><button class="month-add" data-action="new-task" data-date="${iso}">${ic('plus', 12)}</button></div>
        ${items.map((t) => `<div class="cal-chip" style="--tint:${esc(listColor(t.list))}" draggable="true" data-id="${esc(t.id)}">
          <button class="chip-check ${t.done ? 'on' : ''}" data-action="toggle" data-id="${esc(t.id)}">${t.done ? ic('check', 10) : ''}</button>
          <button class="chip-main" data-action="select" data-id="${esc(t.id)}"><span class="chip-title">${esc(t.title)}</span>${t.time ? `<span class="chip-time">${esc(t.time)}</span>` : ''}</button></div>`).join('')}
        ${ext.map((e) => `<div class="cal-chip external" style="--tint:${esc(e.color)}"><span class="chip-title">${esc(e.title)}</span></div>`).join('')}
        <button class="month-cell-add" data-action="new-task" data-date="${iso}">${ic('plus', 13)}</button>
      </div>`;
  }).join('')}</div>`;
}

function agendaView() {
  const from = parseDay(ui.calendarDate);
  const days = Array.from({ length: 30 }, (_, i) => { const d = new Date(from); d.setDate(d.getDate() + i); return isoDate(d); }).filter((iso) => tasksOn(iso).length || externalOn(iso).length);
  if (!days.length) return `<div class="empty-state"><strong>Nothing ahead</strong>No dated tasks in this range.</div>`;
  return `<div class="agenda">${days.map((iso) => `<div class="agenda-day">
    <div class="agenda-date"><b>${parseDay(iso).getDate()}</b><span>${parseDay(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short' })}</span></div>
    <div class="agenda-spine">${tasksOn(iso).map((t) => `<div class="agenda-item" data-id="${esc(t.id)}"><span class="agenda-dot" style="background:${esc(listColor(t.list))}"></span>
        <button class="agenda-card" style="--tint:${esc(listColor(t.list))}" data-action="select" data-id="${esc(t.id)}"><span class="agenda-time">${t.time ? `${esc(t.time)}${t.duration ? ` · ${t.duration}m` : ''}` : 'All day'}</span><span class="agenda-title">${esc(t.title)}</span></button></div>`).join('')}
      ${externalOn(iso).map((e) => `<div class="agenda-item"><span class="agenda-dot" style="background:${esc(e.color)}"></span><div class="agenda-card external" style="--tint:${esc(e.color)}"><span class="agenda-time">${esc(e.start || '')}</span><span class="agenda-title">${esc(e.title)}</span></div></div>`).join('')}
    </div></div>`).join('')}</div>`;
}

function multiWeekView() {
  const s = startOfWeek(ui.calendarDate);
  const rows = [0, 1].map((r) => Array.from({ length: 7 }, (_, i) => { const d = new Date(s); d.setDate(d.getDate() + r * 7 + i); return d; }));
  return `<div class="multiweek">${rows.map((week) => `<div class="multiweek-row">
    <div class="month-weekday-row">${week.map((d) => `<span class="${isoDate(d) === today() ? 'today' : ''}">${d.toLocaleDateString(undefined, { weekday: 'short' })} ${d.getDate()}</span>`).join('')}</div>
    <div class="multiweek-cells">${week.map((d) => { const iso = isoDate(d); const items = tasksOn(iso); return `<div class="multiweek-cell" data-date="${iso}">
      ${items.map((t) => `<button class="cal-chip compact" style="--tint:${esc(listColor(t.list))}" data-action="select" data-id="${esc(t.id)}"><span class="chip-title">${esc(t.title)}</span></button>`).join('')}
      <button class="month-cell-add" data-action="new-task" data-date="${iso}">${ic('plus', 12)}</button></div>`; }).join('')}</div>
  </div>`).join('')}</div>`;
}

function timeGridView() {
  const count = ui.calendarView === 'day' ? 1 : ui.calendarView === 'multiday' ? 3 : 7;
  const start = ui.calendarView === 'week' ? startOfWeek(ui.calendarDate) : parseDay(ui.calendarDate);
  const dates = Array.from({ length: count }, (_, i) => { const d = new Date(start); d.setDate(d.getDate() + i); return d; });
  const hours = Array.from({ length: 24 - DAY_START_BAND }, (_, i) => i + DAY_START_BAND);
  const cols = `grid-template-columns:56px repeat(${count},minmax(0,1fr))`;
  const headRow = `<div class="timegrid-head" style="${cols}"><div></div>${dates.map((d) => `<div class="timegrid-day ${isoDate(d) === today() ? 'today' : ''}"><span>${d.toLocaleDateString(undefined, { weekday: 'short' })}</span><b>${d.getDate()}</b></div>`).join('')}</div>`;
  const allDay = `<div class="timegrid-allday" style="${cols}"><div class="timegrid-gutter">All day</div>${dates.map((d) => { const iso = isoDate(d); return `<div class="timegrid-allday-cell" data-date="${iso}">${tasksOn(iso).filter((t) => !t.time).map((t) => `<button class="cal-chip compact" style="--tint:${esc(listColor(t.list))}" data-action="select" data-id="${esc(t.id)}"><span class="chip-title">${esc(t.title)}</span></button>`).join('')}</div>`; }).join('')}</div>`;
  const band = ui.bandExpanded ? '' : `<button class="timegrid-band" style="${cols}" data-action="cal-band"><span class="timegrid-gutter">12 AM – 7 AM</span>${dates.map(() => '<span class="band-fill"></span>').join('')}</button>`;
  const bands = ui.bandExpanded ? Array.from({ length: DAY_START_BAND }, (_, i) => hourRow(i, dates, cols)).join('') : '';
  const nowHour = new Date().getHours();
  const todayIso = today();
  const body = hours.map((h) => hourRow(h, dates, cols, h === nowHour ? todayIso : null)).join('');
  return `<div class="timegrid">${headRow}${allDay}${band}${bands}${body}</div>`;
}
function hourRow(h, dates, cols, nowIso) {
  return `<div class="timegrid-row" style="${cols}"><div class="timegrid-gutter">${String(h).padStart(2, '0')}:00</div>${dates.map((d) => { const iso = isoDate(d); const line = nowIso === iso ? nowLine() : ''; return `<div class="timegrid-cell" data-date="${iso}" data-hour="${h}">${blocksFor(iso, h)}${line}</div>`; }).join('')}</div>`;
}
function blocksFor(iso, hour) {
  return tasksOn(iso).filter((t) => t.time && Math.floor(minutesFromTime(t.time) / 60) === hour).map((t) => {
    const startMin = minutesFromTime(t.time);
    const top = (startMin % 60) / 60 * HOUR_H;
    const height = clamp((Number(t.duration) || 25) / 60 * HOUR_H, 20, 720);
    const end = timeFromMinutes(startMin + (Number(t.duration) || 25));
    return `<div class="cal-block ${listTintClass(t.list)}" data-id="${esc(t.id)}" draggable="true" style="top:${top}px;height:${height}px;--tint:${esc(listColor(t.list))}">
      <button class="block-check ${t.done ? 'on' : ''}" data-action="toggle" data-id="${esc(t.id)}">${t.done ? ic('check', 10) : ''}</button>
      <div class="block-copy" data-action="select" data-id="${esc(t.id)}"><span class="block-title">${esc(t.title)}</span><span class="block-time">${esc(t.time)} – ${end}</span></div>
      <span class="block-resize" data-action="resize" data-id="${esc(t.id)}"></span></div>`;
  }).join('');
}
function listTintClass(name) { return `tint-${String(name).toLowerCase().replace(/[^a-z]/g, '')}`; }
function nowLine() {
  const top = new Date().getMinutes() / 60 * HOUR_H;
  return `<div class="now-line" style="top:${top}px"><span></span></div>`;
}
function arrangeDrawer() {
  const undated = openTasks().filter((t) => !t.due);
  return `<aside class="arrange-drawer">
    <header><strong>Arrange undated</strong><button class="subtle-icon" data-action="arrange">${ic('close', 15)}</button></header>
    <p class="settings-copy">Drag a task onto a day to schedule it.</p>
    ${undated.length ? undated.map((t) => `<div class="arrange-item" draggable="true" data-id="${esc(t.id)}"><span class="project-dot" style="background:${esc(listColor(t.list))}"></span>${esc(t.title)}</div>`).join('') : '<div class="empty-state">No undated tasks.</div>'}
  </aside>`;
}
/* ------------------------------------------------------------------ 10. countdowns + matrix */
function daysUntil(iso) { return Math.ceil((new Date(`${iso}T23:59:59`) - new Date()) / 86400000); }
function countdownText(c) {
  const days = daysUntil(c.date);
  if (days < 0) return { value: `${Math.abs(days)}`, unit: 'days ago', full: `${Math.abs(days)} days ago` };
  const mode = ui.countdownFormat[c.id] || c.display || 'days';
  if (mode === 'weeks') {
    const w = Math.floor(days / 7), d = days % 7;
    return { value: d ? `${w}w ${d}d` : `${w}w`, unit: d ? '' : 'weeks', full: d ? `${w} weeks, ${d} days` : `${w} weeks` };
  }
  if (mode === 'months') {
    const a = new Date(), b = parseDay(c.date);
    let months = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
    if (b.getDate() < a.getDate()) months -= 1;
    months = Math.max(0, months);
    const anchor = new Date(a); anchor.setMonth(anchor.getMonth() + months);
    const leftover = Math.max(0, Math.round((parseDay(c.date) - anchor) / 86400000));
    return { value: leftover ? `${months}m ${leftover}d` : `${months}m`, unit: leftover ? '' : 'months', full: leftover ? `${months} months, ${leftover} days` : `${months} months` };
  }
  return { value: `${days}`, unit: days === 1 ? 'day' : 'days', full: `${days} days` };
}
function nextCountdownMode(c) { return { days: 'weeks', weeks: 'months', months: 'days' }[ui.countdownFormat[c.id] || c.display || 'days']; }

function countdownsPage() {
  return `<header class="page-head"><div class="page-head-main"><h1 class="page-title">Countdowns</h1><div class="page-subtitle">Keep the important dates in view.</div></div>
    <div class="page-actions"><button class="primary-button" data-action="new-countdown">${ic('plus', 15)} Add countdown</button></div></header>
    <div class="countdown-grid">${state.countdowns.map((c) => {
    const t = countdownText(c);
    const mode = ui.countdownFormat[c.id] || c.display || 'days';
    return `<article class="countdown-card ${c.image ? 'has-photo' : ''}" ${c.image ? `style="--photo:url('${esc(c.image)}')"` : ''} data-action="countdown-cycle" data-id="${esc(c.id)}" title="Click to change the format">
      ${c.image ? '<div class="countdown-photo"></div>' : ''}
      <div class="countdown-top"><span class="countdown-icon">${ic('clock', 20)}</span><button class="countdown-delete" data-action="delete-countdown" data-id="${esc(c.id)}">${ic('close', 14)}</button></div>
      <h2>${esc(c.name)}</h2>
      <p>${fmtDay(c.date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
      <div class="countdown-value" data-mode="${mode}"><strong>${esc(t.value)}</strong><span>${esc(t.unit)}</span></div>
      <div class="countdown-mode">${mode}</div>
    </article>`;
  }).join('') || '<div class="empty-state"><strong>No countdowns yet</strong>Add a date you want to keep in sight.</div>'}</div>`;
}

const QUADRANTS = [
  ['Urgent & Important', 'urgent'],
  ['Not Urgent & Important', 'plan'],
  ['Urgent & Unimportant', 'delegate'],
  ['Not Urgent & Unimportant', 'later']
];
function matrixPage() {
  const groups = [[], [], [], []];
  openTasks().forEach((t) => { const urgent = t.due && t.due <= today(); const important = t.priority === 'high' || t.priority === 'medium'; groups[important ? (urgent ? 0 : 1) : (urgent ? 2 : 3)].push(t); });
  const numerals = ['I', 'II', 'III', 'IV'];
  return `<header class="page-head matrix-heading"><div class="page-head-main"><h1 class="page-title">Eisenhower Matrix</h1><div class="page-subtitle">Choose the right next thing, not just the loudest.</div></div>
    <div class="page-actions"><button class="primary-button" data-action="new-task">${ic('plus', 15)} Add task</button></div></header>
    <div class="matrix-grid">${groups.map((items, i) => `<section class="matrix-quadrant quadrant-${QUADRANTS[i][1]}">
      <div class="quadrant-head ${QUADRANTS[i][1]}"><span class="quadrant-index">${numerals[i]}</span><h2 class="quadrant-title">${QUADRANTS[i][0]}</h2><span class="count">${items.length}</span></div>
      <div class="quadrant-body">${items.length ? items.map((t) => `<div class="matrix-task" data-id="${esc(t.id)}">
        <button class="task-check priority-${esc(t.priority || 'none')}" data-action="toggle" data-id="${esc(t.id)}" aria-label="Complete task"><svg class="check-tick" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg></button>
        <button class="matrix-task-title" data-action="select" data-id="${esc(t.id)}">${esc(t.title)}</button>
        <span class="matrix-task-date">${t.due ? esc(label(t.due)) : ''}</span></div>`).join('') : '<div class="matrix-empty">No tasks</div>'}</div></section>`).join('')}</div>`;
}

/* ------------------------------------------------------------------ 11. focus / notes / stats / settings / widgets */
function focusRing(seconds, total) {
  const pct = total ? clamp(1 - seconds / total, 0, 1) : 0;
  const r = 130, circ = 2 * Math.PI * r;
  return `<div class="focus-ring"><svg viewBox="0 0 300 300" aria-hidden="true">
      <circle class="ring-track" cx="150" cy="150" r="${r}"/>
      <circle class="ring-fill" cx="150" cy="150" r="${r}" stroke-dasharray="${circ}" stroke-dashoffset="${circ * (1 - pct)}"/>
    </svg>
    <div class="focus-ring-inner"><div class="timer" id="timer">${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}</div>
      <div class="timer-label">${state.focus.mode === 'Stopwatch' ? 'Elapsed' : 'Remaining'}</div></div></div>`;
}
function focusPage() {
  const f = state.focus;
  const sw = f.stopwatchSeconds || 0;
  const seconds = f.mode === 'Stopwatch' ? sw : f.seconds;
  const total = f.mode === 'Stopwatch' ? Math.max(sw, 1) : f.minutes * 60;
  const records = f.records || [];
  const weekMinutes = records.filter((r) => (r.at || '').slice(0, 10) >= plus(-6)).reduce((s, r) => s + (r.minutes || 0), 0);
  return `<header class="page-head"><div class="page-head-main"><h1 class="page-title">Focus</h1><div class="page-subtitle">Give one thing your full attention.</div></div></header>
    <div class="focus-layout">
      <section class="focus-card">
        <div class="focus-modes">
          <button class="timer-mode ${f.mode !== 'Stopwatch' ? 'active' : ''}" data-action="timer-mode" data-mode="Focus">Pomodoro</button>
          <button class="timer-mode ${f.mode === 'Stopwatch' ? 'active' : ''}" data-action="timer-mode" data-mode="Stopwatch">Stopwatch</button>
        </div>
        ${f.mode === 'Stopwatch' ? '' : `<label class="focus-duration">Pomodoro minutes <input id="focus-duration" type="number" min="5" max="180" step="5" value="${Math.max(5, f.minutes)}"><button class="soft-button" data-action="save-focus-duration">Set</button></label>`}
        ${focusRing(seconds, total)}
        <div class="timer-controls"><button class="primary-button timer-start" data-action="timer-toggle">${f.running ? 'Pause' : (f.mode === 'Stopwatch' ? 'Start' : 'Start focus')}</button><button class="soft-button" data-action="timer-reset">Reset</button></div>
        ${openTasks().length ? `<label class="focus-task">Stay on task <select id="focus-task"><option value="">No specific task</option>${openTasks().slice(0, 60).map((t) => `<option value="${esc(t.id)}" ${f.taskId === t.id ? 'selected' : ''}>${esc(t.title)}</option>`).join('')}</select></label>` : ''}
        <label class="focus-task">Ambient sound <select id="focus-sound">${[['off', 'Off'], ['rain', 'Rain'], ['noise', 'Brown noise']].map(([v, l]) => `<option value="${v}" ${(f.sound || 'off') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      </section>
      <aside class="focus-side">
        <div class="summary-title">Today</div>
        <div class="focus-stat"><span>Focus time</span><strong>${Math.floor(f.minutesToday / 60)}h ${f.minutesToday % 60}m</strong></div>
        <div class="focus-stat"><span>Sessions</span><strong>${f.sessions}</strong></div>
        <div class="focus-stat"><span>This week</span><strong>${Math.floor(weekMinutes / 60)}h ${weekMinutes % 60}m</strong></div>
        <div class="summary-title" style="margin-top:20px">Recent focus</div>
        <div class="focus-records">${records.slice(-8).reverse().map((r) => `<div class="focus-record"><span>${esc(r.taskTitle || r.mode)}</span><strong>${r.minutes}m</strong><small>${new Date(r.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</small></div>`).join('') || '<div class="empty-state" style="padding:18px 0">No focus sessions yet.</div>'}</div>
      </aside>
    </div>`;
}

function notesPage() {
  const notes = liveTasks().filter((t) => t.type === 'note' && !t.done);
  return `<header class="page-head"><div class="page-head-main"><h1 class="page-title">Notes</h1><div class="page-subtitle">Keep ideas and reference details close.</div></div>
    <div class="page-actions"><button class="primary-button" data-action="new-note">${ic('plus', 15)} New note</button></div></header>
    <section class="note-list">${notes.length ? notes.map((t) => `<button class="note-card ${ui.selected === t.id ? 'active' : ''}" data-action="select" data-id="${esc(t.id)}"><strong>${esc(t.title)}</strong><span>${esc((t.description || t.notes || '').replace(/<[^>]+>/g, ' ').slice(0, 180))}</span></button>`).join('') : '<div class="empty-state"><strong>No notes yet</strong>Capture an idea, or convert a task into a note.</div>'}</section>`;
}

function statsPage() {
  const start = new Date(); start.setDate(start.getDate() - 6);
  const data = Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(d.getDate() + i); const iso = isoDate(d); return { day: d.toLocaleDateString(undefined, { weekday: 'short' }), n: state.tasks.filter((t) => t.done && (t.completedAt || '').slice(0, 10) === iso).length }; });
  const max = Math.max(1, ...data.map((x) => x.n));
  const done = state.tasks.filter((t) => t.done).length;
  return `<header class="page-head"><div class="page-head-main"><h1 class="page-title">Your progress</h1><div class="page-subtitle">A little reflection on how the week is going.</div></div><span class="greeting-chip">This week</span></header>
    <div class="day-layout">
      <section class="content-panel stats-panel"><div class="summary-title">Tasks completed</div><div class="stats-total">${done}<span> completed overall</span></div>
        <div class="chart-area">${data.map((x, i) => `<div class="chart-col"><span class="chart-val">${x.n || ''}</span><div class="chart-bar ${i === 6 ? 'current' : ''}" style="height:${Math.max(x.n ? 12 : 4, x.n / max * 100)}%"></div><span class="chart-day">${x.day}</span></div>`).join('')}</div></section>
      <aside class="summary-panel"><div class="summary-title">Your week</div>
        <div class="focus-stat"><span>Focus time</span><strong>${Math.floor(state.focus.minutesToday / 60)}h ${state.focus.minutesToday % 60}m</strong></div>
        <div class="focus-stat"><span>Habits checked in</span><strong>${state.habits.reduce((s, h) => s + habitTotal(h), 0)}</strong></div>
        <div class="focus-stat"><span>Open tasks</span><strong>${openTasks().length}</strong></div>
        <div class="focus-stat"><span>In Trash</span><strong>${state.tasks.filter((t) => t.deletedAt).length}</strong></div>
      </aside>
    </div>`;
}

function settingsPage() {
  const connected = window.DaymarkCloud?.hasPassword();
  const lastSync = localStorage.getItem('daymark-last-sync');
  const remindersOn = 'Notification' in window && Notification.permission === 'granted' && remindersEnabled();
  return `<header class="page-head"><div class="page-head-main"><h1 class="page-title">Settings</h1><div class="page-subtitle">Make Daymark feel like yours.</div></div></header>
    <div class="day-layout">
      <section class="content-panel">
        <div class="settings-group"><div class="settings-title">Appearance</div><p class="settings-copy">Choose light or dark surfaces independently from your accent color.</p>
          <div class="appearance-options"><button class="soft-button ${state.appearance === 'light' ? 'selected' : ''}" data-action="appearance" data-value="light">Light</button><button class="soft-button ${state.appearance === 'dark' ? 'selected' : ''}" data-action="appearance" data-value="dark">Dark</button></div></div>
        <div class="settings-group"><div class="settings-title">Accent color</div><p class="settings-copy">Used for active navigation, focus, and primary actions.</p>
          <div class="theme-row">${[['blue', '#465bb8'], ['plum', '#8653a8'], ['green', '#39745f'], ['amber', '#975923']].map(([n, c]) => `<button title="${n}" aria-label="${n} accent" class="theme-swatch ${state.accent === n ? 'selected' : ''}" style="background:${c}" data-action="accent" data-value="${n}"></button>`).join('')}</div></div>
        <div class="settings-group"><div class="settings-title">Focus timer</div><p class="settings-copy">Choose a gentle rhythm for your focus sessions.</p>
          <div class="field-grid"><div class="field"><label for="focus-min">Focus minutes</label><input id="focus-min" type="number" min="5" max="180" value="${state.focus.minutes}"></div><div class="field"><label for="break-min">Short break</label><input id="break-min" type="number" min="1" max="60" value="${state.focus.shortBreak}"></div></div>
          <button class="soft-button" data-action="save-timer-settings">Save timer settings</button></div>
        <div class="settings-group"><div class="settings-title">External calendars</div><p class="settings-copy">Subscribe to an .ics feed to overlay its events on your calendar.</p>
          ${state.externalCalendars.map((c) => `<div class="external-row"><span>${esc(c.name)}</span><button class="soft-button danger-text" data-action="cal-remove" data-id="${esc(c.id)}">Remove</button></div>`).join('')}
          <button class="soft-button" data-action="cal-subscribe">${ic('link', 14)} Add calendar</button></div>
        <div class="settings-group"><div class="settings-title">Private sync</div><p class="settings-copy">No account or sign-in screen. Use the long private sync password configured once in Supabase SQL Editor.</p>
          <form id="sync-form"><div class="field"><label for="sync-password">Sync password</label><input id="sync-password" type="password" autocapitalize="none" spellcheck="false" autocomplete="off" placeholder="Enter your private sync password"></div>
            <div class="settings-actions"><button class="primary-button">${connected ? 'Sync now' : 'Connect and sync'}</button><button class="soft-button" type="button" data-action="sync-disconnect">Disconnect</button><span class="greeting-chip">${connected ? 'Connected' : 'Local only'}</span></div></form>
          <p class="settings-copy">${esc(lastSync ? `Last synced ${new Date(lastSync).toLocaleString()}` : 'When offline, changes remain saved on this device.')}</p></div>
        <div class="settings-group"><div class="settings-title">Your data</div><p class="settings-copy">Export a backup anytime. Sync uses an encrypted HTTPS connection.</p>
          <div class="settings-actions"><button class="soft-button" data-action="export">${ic('download', 14)} Export backup</button><button class="soft-button" data-action="import">Import backup</button><button class="soft-button" data-action="ics">Export calendar (.ics)</button><button class="soft-button" data-action="open-widgets">${ic('widgets', 14)} Widget studio</button><input type="file" id="import-file" accept="application/json" hidden></div></div>
        <div class="settings-group"><div class="settings-title">Reminders</div><p class="settings-copy">Allow notifications for task and focus reminders.</p>
          <div class="settings-actions"><button class="soft-button" data-action="notifications">${remindersOn ? 'Disable reminders' : 'Enable reminders'}</button></div></div>
      </section>
      <aside class="summary-panel"><div class="summary-title">Your workspace</div>
        <div class="focus-stat"><span>Lists</span><strong>${state.lists.length}</strong></div>
        <div class="focus-stat"><span>Tasks</span><strong>${liveTasks().length}</strong></div>
        <div class="focus-stat"><span>Tags</span><strong>${state.tags.length}</strong></div>
        <div class="focus-stat"><span>Habits</span><strong>${state.habits.length}</strong></div>
      </aside>
    </div>`;
}

function widgetsPage() {
  const preset = ui.widgetPreset || 'Today';
  const tasks = openTasks().filter((t) => preset === 'Inbox' ? !t.due : preset === 'Today' ? t.due === today() : t.list === preset).slice(0, 4);
  return `<header class="page-head"><div class="page-head-main"><h1 class="page-title">Widget studio</h1><div class="page-subtitle">A glanceable home screen, shaped around your day.</div></div>
    <div class="page-actions"><button class="soft-button" data-action="module" data-module="settings">Back to settings</button></div></header>
    <div class="widget-board"><div class="phone-frame"><div class="phone-screen"><div class="phone-top">9:41 <span style="float:right">● ● ▪</span></div><div class="phone-date">${new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</div>
      <div class="widget-card"><div class="widget-head"><span>${esc(preset)} · ${tasks.length} tasks</span>${ic('more', 12)}</div>${tasks.map((t) => `<div class="widget-task"><span class="widget-mini-check"></span>${esc(t.title)}</div>`).join('') || '<div class="widget-empty">All clear. Enjoy the breathing room.</div>'}<div class="widget-add">+ Add task</div></div>
      <div class="widget-card"><div class="widget-head"><span>Focus</span>${ic('focus', 12)}</div><div class="widget-timer">${String(Math.floor(state.focus.seconds / 60)).padStart(2, '0')}:${String(state.focus.seconds % 60).padStart(2, '0')} <span>Start a session</span></div></div></div></div>
      <div class="widget-info"><span class="greeting-chip">${ic('widgets', 12)} Widget preview</span><h3>Your day, one glance away.</h3><p>Choose what your Android home screen widget should show. The native widget reads the same Today and Inbox rules.</p>
        <div class="widget-presets">${['Today', 'Inbox', ...state.lists.map((l) => l.name)].map((x) => `<button class="preset-chip ${preset === x ? 'active' : ''}" data-action="widget-preset" data-value="${esc(x)}">${esc(x)}</button>`).join('')}</div></div></div>`;
}

/* ------------------------------------------------------------------ 12. render */
const PAGE_MAP = {
  tasks: tasksPage,
  calendar: calendarPage,
  focus: focusPage,
  habits: habitsPage,
  countdowns: countdownsPage,
  matrix: matrixPage,
  notes: notesPage,
  statistics: statsPage,
  settings: settingsPage,
  widgets: widgetsPage
};

function render() {
  document.body.dataset.module = ui.module;
  document.body.dataset.appearance = state.appearance || 'light';
  document.body.dataset.accent = state.accent || 'blue';
  try { window.DaymarkBridge?.setAppearance(state.appearance || 'light'); } catch {}
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.content = state.appearance === 'dark' ? '#0d0f14' : '#f5f6fa';

  const showOrganizer = ui.module === 'tasks';
  const showDetail = ui.module === 'tasks' || ui.module === 'habits';
  const detailOpen = ui.module === 'tasks' ? !!ui.selected : !!ui.habitSelected;
  const shell = `<div class="app-shell ${showOrganizer ? 'with-organizer' : ''} ${showDetail ? 'with-detail' : ''} ${detailOpen ? 'detail-open' : ''}">
    ${rail()}
    ${organizer()}
    <main class="main-area">
      <header class="topbar">
        <button class="icon-button mobile-menu" data-action="menu" aria-label="Open navigation">${ic('menu', 22)}</button>
        <button class="icon-button" data-action="search" aria-label="Search">${ic('search', 20)}</button>
      </header>
      <div class="content-wrap">${(PAGE_MAP[ui.module] || tasksPage)()}</div>
    </main>
    ${showDetail ? `<aside class="detail-column" aria-label="Detail editor">${detailPanel()}</aside>` : ''}
  </div>${mobileNav()}${searchPalette()}`;
  $('#app').innerHTML = shell;
  const searchInput = $('#search-input');
  if (searchInput) {
    searchInput.focus();
    searchInput.setSelectionRange(searchInput.value.length, searchInput.value.length);
    searchInput.addEventListener('input', (e) => { ui.query = e.target.value; ui.searchSel = 0; paintSearch(); });
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); ui.searchSel = Math.min(ui.searchSel + 1, searchIndex.length - 1); paintSearch(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); ui.searchSel = Math.max(ui.searchSel - 1, 0); paintSearch(); }
      else if (e.key === 'Enter') { e.preventDefault(); runSearchSelection(); }
    });
  }
}

/* Floating command-palette search (⌘K / Ctrl+K). Opens a compact field near the top
   of the window and searches tasks, lists, tags, and pages without disturbing the
   page underneath. */
let searchIndex = [];

function searchEntries() {
  const q = ui.query.trim().toLowerCase();
  const entries = [];
  if (!q) {
    [['today', 'sun', 'Today'], ['inbox', 'inbox', 'Inbox'], ['next7', 'calendar', 'Next 7 days'], ['all', 'checkbox', 'All tasks']]
      .forEach(([view, icon, title]) => entries.push({ icon, title, meta: 'Tasks view', run: () => { ui.module = 'tasks'; ui.view = view; ui.list = null; ui.tag = null; ui.selected = null; } }));
    [['calendar', 'calendar', 'Calendar'], ['habits', 'habit', 'Habits'], ['focus', 'focus', 'Focus'], ['matrix', 'matrix', 'Matrix'], ['countdowns', 'clock', 'Countdowns'], ['statistics', 'chart', 'Statistics'], ['settings', 'settings', 'Settings']]
      .forEach(([m, icon, title]) => entries.push({ icon, title, meta: 'Open page', run: () => { ui.module = m; } }));
    return entries;
  }
  const hit = (t) => `${t.title} ${t.list || ''} ${(t.tags || []).join(' ')} ${t.notes || ''}`.toLowerCase().includes(q);
  liveTasks().filter(hit).slice(0, 7).forEach((t) => entries.push({
    icon: t.type === 'note' ? 'note' : 'checkbox',
    title: t.title,
    meta: `${t.list || 'Inbox'}${t.due ? ` · ${label(t.due)}` : ''}`,
    run: () => { ui.module = 'tasks'; ui.selected = t.id; }
  }));
  state.lists.filter((l) => l.name.toLowerCase().includes(q)).slice(0, 4).forEach((l) => entries.push({
    icon: 'inbox', title: l.name, meta: 'List', run: () => { ui.module = 'tasks'; ui.view = 'list'; ui.list = l.name; ui.tag = null; ui.selected = null; }
  }));
  state.tags.filter((t) => t.name.toLowerCase().includes(q)).slice(0, 4).forEach((t) => entries.push({
    icon: 'flag', title: t.name, meta: 'Tag', run: () => { ui.module = 'tasks'; ui.view = 'tag'; ui.tag = t.name; ui.list = null; ui.selected = null; }
  }));
  if (!entries.length) entries.push({ icon: 'plus', title: `New task “${ui.query.trim()}”`, meta: 'Create', run: () => taskDialog(null, { title: ui.query.trim() }) });
  return entries;
}

function searchResultsHTML() {
  searchIndex = searchEntries();
  if (!searchIndex.length) return '<div class="search-empty">No matches</div>';
  ui.searchSel = clamp(ui.searchSel, 0, searchIndex.length - 1);
  return searchIndex.map((en, i) => `<button class="search-item ${i === ui.searchSel ? 'active' : ''}" data-action="search-pick" data-i="${i}">
    <span class="search-item-icon">${ic(en.icon, 16)}</span>
    <span class="search-item-copy"><strong>${esc(en.title)}</strong>${en.meta ? `<small>${esc(en.meta)}</small>` : ''}</span></button>`).join('');
}

function paintSearch() {
  const box = $('#search-results');
  if (!box) return;
  box.innerHTML = searchResultsHTML();
  $('.search-item.active', box)?.scrollIntoView({ block: 'nearest' });
}

function searchPalette() {
  if (!ui.searchOpen) return '';
  return `<div class="search-overlay" data-action="search-close">
    <div class="search-palette" role="dialog" aria-modal="true" aria-label="Search">
      <div class="search-field">${ic('search', 18)}<input id="search-input" autocomplete="off" spellcheck="false" placeholder="Search tasks, lists, and tags…" value="${esc(ui.query)}" aria-label="Search"><span class="keycap">esc</span></div>
      <div class="search-results" id="search-results">${searchResultsHTML()}</div>
    </div>
  </div>`;
}

function openSearch() { ui.searchOpen = true; ui.searchSel = 0; render(); }
function closeSearch() { if (!ui.searchOpen) return; ui.searchOpen = false; ui.query = ''; ui.searchSel = 0; render(); }
function runSearchSelection() {
  const entry = searchIndex[ui.searchSel];
  if (!entry) return;
  ui.searchOpen = false; ui.query = ''; ui.searchSel = 0;
  entry.run();
  render();
}

function mobileNav() {
  const primary = [['tasks', 'checkbox', 'Tasks'], ['calendar', 'calendar', 'Calendar'], ['focus', 'focus', 'Focus'], ['matrix', 'matrix', 'Matrix']];
  const overflow = [['habits', 'habit', 'Habits'], ['countdowns', 'clock', 'Countdowns'], ['notes', 'note', 'Notes'], ['statistics', 'chart', 'Statistics'], ['widgets', 'widgets', 'Widget studio'], ['settings', 'settings', 'Settings']];
  return `<nav class="mobile-nav" aria-label="Main navigation">
    ${primary.map(([m, i, l]) => `<button aria-label="${l}" class="${ui.module === m ? 'active' : ''}" data-module="${m}">${ic(i, 22)}<span>${l}</span></button>`).join('')}
    <button class="mobile-more ${ui.mobileMore ? 'active' : ''}" data-action="mobile-more" aria-label="More pages">${ic('more', 22)}</button></nav>
    <div class="mobile-overflow ${ui.mobileMore ? 'open' : ''}">${overflow.map(([m, i, l]) => `<button class="${ui.module === m ? 'active' : ''}" data-module="${m}">${ic(i, 18)}<span>${l}</span></button>`).join('')}</div>
    <button class="mobile-fab" data-action="new-task" aria-label="Add a new task">${ic('plus', 22)}<span>New task</span></button>`;
}
/* ------------------------------------------------------------------ 13. dialogs */
function taskDialog(task = null, preset = {}) {
  const d = $('#task-dialog');
  const x = task || { title: preset.title || '', type: preset.type || 'task', list: preset.list || ui.list || state.lists[0]?.name || 'Personal', sectionId: preset.sectionId || null, tags: [], due: preset.due || '', time: preset.time || '', duration: 25, priority: '', description: '', notes: '', recurrence: '', reminder: '', image: '' };
  const tagChips = state.tags.map((t) => `<button type="button" class="tag-chip ${x.tags?.includes(t.name) ? 'on' : ''}" style="--tag:${esc(t.color)}" data-action="form-tag" data-name="${esc(t.name)}">${esc(t.name)}</button>`).join('');
  d.innerHTML = `<form id="task-form" data-id="${esc(task?.id || '')}">
    <div class="dialog-head"><h2>${task ? (x.type === 'note' ? 'Edit note' : 'Edit task') : (x.type === 'note' ? 'A new note' : 'A new task')}</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
    <div class="dialog-body">
      <div class="field"><label>${x.type === 'note' ? 'Note title' : 'What would you like to do?'}</label><input name="title" required placeholder="e.g. Take a walk after lunch" value="${esc(x.title)}" autofocus></div>
      <div class="priority-picker" role="group" aria-label="Task priority">${[['high', 'High'], ['medium', 'Medium'], ['low', 'Low'], ['', 'None']].map(([v, l]) => `<button type="button" class="priority-chip ${x.priority === v ? 'selected' : ''} ${v}" data-action="priority-select" data-value="${v}">${l}</button>`).join('')}</div>
      <input type="hidden" name="priority" value="${esc(x.priority || '')}"><input type="hidden" name="type" value="${esc(x.type || 'task')}"><input type="hidden" name="tags" value="${esc((x.tags || []).join(','))}"><input type="hidden" name="sectionId" value="${esc(x.sectionId || '')}">
      <div class="field-grid">
        <div class="field"><label>List</label><select name="list">${state.lists.map((l) => `<option value="${esc(l.name)}" ${l.name === x.list ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></div>
        <div class="field"><label>Section</label><select name="sectionSel" data-action="form-section">${(() => { const secs = getList(x.list)?.sections || []; return `<option value="">None</option>${secs.map((s) => `<option value="${esc(s.id)}" ${x.sectionId === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}`; })()}</select></div>
      </div>
      <div class="field-grid">
        <div class="field"><label>Date</label><input type="date" name="due" value="${esc(x.due || '')}"></div>
        <div class="field"><label>Time</label><input type="time" name="time" value="${esc(x.time || '')}"></div>
      </div>
      <div class="field-grid">
        <div class="field"><label>Estimate (minutes)</label><input type="number" min="0" step="5" name="duration" value="${Number(x.duration) || 25}"></div>
        <div class="field"><label>Repeat</label><select name="recurrence"><option value="">Does not repeat</option>${['Daily', 'Weekdays', 'Weekly', 'Monthly', 'Yearly'].map((r) => `<option ${x.recurrence === r ? 'selected' : ''}>${r}</option>`).join('')}</select></div>
      </div>
      <div class="field"><label>Tags</label><div class="tag-picker">${tagChips}<input class="tag-input" data-action="form-tag-input" placeholder="Add tag" aria-label="Add a tag"></div></div>
      <div class="field"><label>Description</label><textarea name="description" placeholder="Add a description…">${esc(x.description)}</textarea></div>
      <div class="field"><label>Notes</label><textarea name="notes" placeholder="Add a note, link, or context…">${esc(x.notes)}</textarea></div>
      <div class="field"><label>Reminder</label><select name="reminder"><option value="">No reminder</option>${['At time', '5 minutes before', '30 minutes before'].map((r) => `<option ${x.reminder === r ? 'selected' : ''}>${r}</option>`).join('')}</select></div>
      <div class="field"><label>Image (up to 1 MB)</label><input type="file" name="imageFile" accept="image/*"><input type="hidden" name="imageData" value="${esc(x.image)}">${x.image ? `<img class="task-attachment-preview" src="${esc(x.image)}" alt="Task attachment">` : ''}</div>
    </div>
    <div class="dialog-foot">${task ? `<button type="button" class="soft-button danger-text" data-action="delete" data-id="${esc(task.id)}">Delete</button>` : ''}<button type="button" class="soft-button" data-close="task-dialog">Cancel</button><button class="primary-button">${task ? 'Save changes' : 'Add task'}</button></div>
  </form>`;
  d.showModal();
  $('input[name=title]', d)?.focus();
}

function customDialog(kind, item = null) {
  const d = $('#task-dialog');
  const habit = kind === 'habit';
  d.innerHTML = `<form id="custom-form" data-kind="${kind}" data-id="${esc(item?.id || '')}">
    <div class="dialog-head"><h2>${habit ? (item ? 'Edit habit' : 'New habit') : (item ? 'Edit countdown' : 'New countdown')}</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
    <div class="dialog-body">
      <div class="field"><label>${habit ? 'Habit name' : 'Event name'}</label><input name="name" required maxlength="90" value="${esc(item?.name || '')}" placeholder="${habit ? 'e.g. Read every day' : 'e.g. Summer trip'}" autofocus></div>
      ${habit ? `<div class="field"><label>Short description</label><input name="desc" value="${esc(item?.desc || '')}"></div><div class="field"><label>Group</label><input name="group" value="${esc(item?.group || 'Every day')}" placeholder="e.g. Night"></div>`
      : `<div class="field"><label>Date</label><input type="date" name="date" required value="${esc(item?.date || '')}"></div>
         <div class="field"><label>Default format</label><select name="display">${['days', 'weeks', 'months'].map((x) => `<option ${(item?.display || 'days') === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
         <div class="field"><label>Photo background (optional)</label><input type="file" name="imageFile" accept="image/*"><input type="hidden" name="imageData" value="${esc(item?.image || '')}"></div>`}
    </div>
    <div class="dialog-foot">${item && habit ? `<button type="button" class="soft-button danger-text" data-action="delete-habit" data-id="${esc(item.id)}">Delete habit</button>` : ''}<button type="button" class="soft-button" data-close="task-dialog">Cancel</button><button class="primary-button">Save</button></div>
  </form>`;
  d.showModal();
}

function newListDialog() {
  const d = $('#task-dialog');
  d.innerHTML = `<form id="space-form"><div class="dialog-head"><h2>New list</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
    <div class="dialog-body"><div class="field"><label>List name</label><input name="name" required maxlength="40" placeholder="e.g. Study for chemistry" autofocus></div>
      <div class="field"><label>Color</label><div class="theme-row">${LIST_COLORS.map((c, i) => `<label class="color-pick"><input type="radio" name="color" value="${c}" ${i === 0 ? 'checked' : ''}><span style="background:${c}"></span></label>`).join('')}</div></div></div>
    <div class="dialog-foot"><button type="button" class="soft-button" data-close="task-dialog">Cancel</button><button class="primary-button">Create list</button></div></form>`;
  d.showModal();
  $('input[name=name]', d)?.focus();
}

function filterDialog() {
  const d = $('#task-dialog');
  const f = ui.filter || {};
  d.innerHTML = `<form id="filter-form"><div class="dialog-head"><h2>Filter</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
    <div class="dialog-body">
      <div class="field"><label>Priority</label><select name="priority"><option value="">Any</option>${['high', 'medium', 'low'].map((p) => `<option ${f.priority === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
      <div class="field"><label>Due</label><select name="due"><option value="">Any</option>${[['overdue', 'Overdue'], ['today', 'Today'], ['week', 'This week']].map(([v, l]) => `<option value="${v}" ${f.due === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label>List</label><select name="list"><option value="">Any</option>${state.lists.map((l) => `<option ${f.list === l.name ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></div>
      <div class="field"><label>Tag</label><select name="tag"><option value="">Any</option>${state.tags.map((t) => `<option ${f.tag === t.name ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></div>
    </div>
    <div class="dialog-foot"><button type="button" class="soft-button" data-action="filter-clear">Clear</button><button class="primary-button">Apply</button></div></form>`;
  d.showModal();
}

function taskActions(id) {
  const t = getTask(id); if (!t) return;
  const d = $('#task-dialog');
  const row = (action, value, label, icon, cls = '') => `<button class="action-row ${cls}" data-action="${action}" data-id="${esc(id)}" ${value ? `data-value="${value}"` : ''}>${ic(icon, 18)}<span>${label}</span></button>`;
  d.innerHTML = `<div class="dialog-head"><h2>${esc(t.title)}</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
    <div class="dialog-body action-list">
      ${row('a-toggle', '', t.done ? 'Mark as not done' : 'Mark as done', 'check')}
      ${row('a-pin', '', t.pinned ? 'Unpin task' : 'Pin task', 'pin')}
      ${row('a-detail', '', 'Open details', 'edit')}
      ${row('a-date', 'today', 'Move to Today', 'calendar')}
      ${row('a-date', 'tomorrow', 'Move to Tomorrow', 'calendar')}
      ${row('a-date', 'week', 'Move to Next week', 'calendar')}
      ${row('a-date', 'clear', 'Clear due date', 'calendar')}
      <div class="action-separator"></div>
      ${row('a-delete', '', 'Delete task', 'trash', 'danger')}
    </div>`;
  if (!d.open) d.showModal();
}

function planDialog() {
  const d = $('#task-dialog');
  const items = openTasks().filter((t) => t.due && t.due <= today()).sort((a, b) => (a.due || '').localeCompare(b.due || '') || (a.time || '99').localeCompare(b.time || '99'));
  d.innerHTML = `<div class="dialog-head"><h2>Plan your day</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
    <div class="dialog-body"><p class="settings-copy">Move what's left so today feels doable.</p>
    ${items.length ? items.map((t) => `<div class="plan-row"><button class="task-check" data-action="plan-toggle" data-id="${esc(t.id)}"></button>
      <div class="plan-main"><div class="task-title">${esc(t.title)}</div><div class="task-meta">${t.due < today() ? 'Overdue' : 'Due today'}${t.time ? ` · ${esc(t.time)}` : ''}</div>
      <div class="plan-moves"><button class="chip-btn" data-action="plan-move" data-id="${esc(t.id)}" data-value="today">Today</button><button class="chip-btn" data-action="plan-move" data-id="${esc(t.id)}" data-value="tomorrow">Tmrw</button><button class="chip-btn" data-action="plan-move" data-id="${esc(t.id)}" data-value="week">Next week</button><button class="chip-btn" data-action="plan-move" data-id="${esc(t.id)}" data-value="clear">No date</button></div></div></div>`).join('') : '<div class="empty-state"><strong>Nothing to plan</strong>Everything due is already done.</div>'}</div>`;
  if (!d.open) d.showModal();
}

function subscribeDialog() {
  const d = $('#task-dialog');
  d.innerHTML = `<form id="subscribe-form"><div class="dialog-head"><h2>External calendar</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
    <div class="dialog-body"><div class="field"><label>Name</label><input name="name" required placeholder="e.g. Team calendar" autofocus></div>
      <div class="field"><label>.ics URL</label><input name="url" required placeholder="https://…/calendar.ics"></div>
      <p class="settings-copy">The feed is fetched in your browser. If the host blocks cross-origin requests, the events may not load.</p></div>
    <div class="dialog-foot"><button type="button" class="soft-button" data-close="task-dialog">Cancel</button><button class="primary-button">Add calendar</button></div></form>`;
  d.showModal();
}

/* ------------------------------------------------------------------ 14. actions + gestures */
function tasksMovedTo(date) { return date === 'today' ? today() : date === 'tomorrow' ? plus(1) : date === 'week' ? plus(7) : ''; }
function newTask(preset = {}) {
  state.tasks.push({ id: uid(), title: preset.title || '', type: 'task', list: preset.list || ui.list || state.lists[0]?.name || 'Personal', sectionId: preset.sectionId || null, tags: preset.tags || [], due: preset.due || '', time: preset.time || '', duration: preset.duration || 25, priority: '', description: '', notes: '', image: '', checks: [], recurrence: '', reminder: '', remindedAt: null, pinned: false, done: false, completedAt: null, deletedAt: null, order: Date.now(), createdAt: new Date().toISOString() });
  save();
  const t = state.tasks[state.tasks.length - 1];
  ui.selected = t.id;
  if (preset.silent) return t;
  render();
  toast('Task added.');
  return t;
}
function deleteTask(id) {
  const t = getTask(id); if (!t) return;
  t.deletedAt = new Date().toISOString();
  if (ui.selected === id) ui.selected = null;
  save(); render(); toast('Moved to Trash.', () => { t.deletedAt = null; save(); render(); });
}
function purgeTask(id) { state.tasks = state.tasks.filter((t) => t.id !== id); save(); render(); toast('Deleted permanently.'); }
function toggleDone(id) {
  const t = getTask(id); if (!t) return;
  t.done = !t.done;
  t.completedAt = t.done ? new Date().toISOString() : null;
  if (t.done && t.recurrence) state.tasks.push({ ...t, id: uid(), done: false, completedAt: null, deletedAt: null, due: nextRecurringDate(t), remindedAt: null, order: Date.now() });
  save();
  render();
  toast(t.done ? 'Nice work. Task completed.' : 'Task moved back to your list.');
}
function nextRecurringDate(task) {
  const date = new Date(`${task.due || today()}T12:00:00`);
  const kind = task.recurrence;
  if (kind === 'Daily') date.setDate(date.getDate() + 1);
  else if (kind === 'Weekdays') { date.setDate(date.getDate() + 1); while (date.getDay() === 0 || date.getDay() === 6) date.setDate(date.getDate() + 1); }
  else if (kind === 'Weekly') date.setDate(date.getDate() + 7);
  else if (kind === 'Monthly') date.setMonth(date.getMonth() + 1);
  else if (kind === 'Yearly') date.setFullYear(date.getFullYear() + 1);
  return isoDate(date);
}
function updateField(id, field, value) {
  const t = getTask(id); if (!t) return;
  if (field === 'duration') value = Number(value) || 25;
  if (field === 'sectionId') value = value || null;
  if (field === 'due' || field === 'time') t.remindedAt = null;
  t[field] = value;
  save();
}

/* Central click handler for every [data-action], [data-module], [data-view], [data-page], [data-close]. */
document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-action],[data-module],[data-view],[data-page],[data-close]');
  if (document.body.classList.contains('nav-open') && !e.target.closest('.organizer,.mobile-menu')) document.body.classList.remove('nav-open');
  if (e.target.closest('input, select, textarea, [contenteditable="true"]')) return;
  if (!target) return;
  if (target.dataset.module) { ui.module = target.dataset.module; ui.selected = ui.selected && ui.module === 'tasks' ? ui.selected : ui.selected; ui.mobileMore = false; ui.query = ''; document.body.classList.remove('nav-open'); render(); return; }
  if (target.dataset.view) {
    ui.module = 'tasks'; ui.view = target.dataset.view; ui.list = null; ui.tag = null;
    if (ui.view === 'list') ui.list = target.dataset.name;
    if (ui.view === 'tag') ui.tag = target.dataset.name;
    ui.selected = null; ui.selecting = false; ui.sel.clear();
    document.body.classList.remove('nav-open'); render(); return;
  }
  if (target.dataset.page) { ui.module = target.dataset.page; document.body.classList.remove('nav-open'); render(); return; }
  if (target.dataset.close) { $('#' + target.dataset.close).close(); return; }

  const a = target.dataset.action, id = target.dataset.id;
  switch (a) {
    case 'menu': document.body.classList.toggle('nav-open'); return;
    case 'mobile-more': ui.mobileMore = !ui.mobileMore; render(); return;
    case 'search': openSearch(); return;
    case 'search-close': if (e.target.closest('.search-palette')) return; closeSearch(); return;
    case 'search-pick': ui.searchSel = Number(target.dataset.i) || 0; runSearchSelection(); return;
    case 'new-task': e.preventDefault(); taskDialog(null, { due: target.dataset.date || '', sectionId: target.dataset.section || null, list: ui.list || undefined }); return;
    case 'new-note': taskDialog({ title: '', type: 'note', list: ui.list || state.lists[0]?.name, tags: [], due: '', time: '', duration: 0, priority: '', description: '', notes: '', image: '' }); return;
    case 'new-list': newListDialog(); return;
    case 'new-habit': customDialog('habit'); return;
    case 'new-countdown': customDialog('countdown'); return;
    case 'new-section': {
      const list = getList(target.dataset.name); if (!list) return;
      list.sections = list.sections || [];
      list.sections.push({ id: uid(), name: 'New section' });
      save(); render(); return;
    }
    case 'delete-section': {
      const list = getList(target.dataset.name); if (!list) return;
      list.sections = (list.sections || []).filter((s) => s.id !== target.dataset.id);
      state.tasks.forEach((t) => { if (t.sectionId === target.dataset.id) t.sectionId = null; });
      save(); render(); return;
    }
    case 'select': ui.selected = id; if (ui.module !== 'tasks' && ui.module !== 'habits') ui.module = 'tasks'; render(); return;
    case 'close-detail': ui.selected = null; ui.habitSelected = null; render(); return;
    case 'toggle': toggleDone(id); return;
    case 'detail-more': case 'a-detail': taskActions(id); return;
    case 'detail-tag': {
      const t = getTask(ui.selected); if (!t) return;
      const name = target.dataset.name;
      t.tags = t.tags.includes(name) ? t.tags.filter((x) => x !== name) : [...t.tags, name];
      save(); render(); return;
    }
    case 'rich': document.execCommand(target.dataset.cmd, false, null); return;
    case 'rich-link': { const url = prompt('Link URL'); if (url) document.execCommand('createLink', false, url); return; }
    case 'convert-note': {
      const t = getTask(id); if (!t) return;
      t.type = t.type === 'note' ? 'task' : 'note';
      if (t.type === 'note') { t.due = ''; t.time = ''; }
      save(); render(); toast(t.type === 'note' ? 'Saved as a note.' : 'Converted to a task.'); return;
    }
    case 'delete': deleteTask(id); const td = $('#task-dialog'); if (td?.open) td.close(); return;
    case 'restore': { const t = getTask(id); if (t) { t.deletedAt = null; save(); render(); toast('Task restored.'); } return; }
    case 'purge': purgeTask(id); return;
    case 'a-toggle': $('#task-dialog').close(); toggleDone(id); return;
    case 'a-pin': { const t = getTask(id); if (t) { t.pinned = !t.pinned; save(); $('#task-dialog').close(); render(); toast(t.pinned ? 'Pinned to the top.' : 'Unpinned.'); } return; }
    case 'a-date': { const t = getTask(id); if (t) { t.due = tasksMovedTo(target.dataset.value); t.remindedAt = null; save(); $('#task-dialog').close(); render(); toast(t.due ? `Moved to ${label(t.due)}.` : 'Due date cleared.'); } return; }
    case 'a-delete': deleteTask(id); $('#task-dialog').close(); return;
    case 'select-mode': ui.selecting = true; ui.sel.clear(); render(); return;
    case 'select-toggle': {
      const rowEl = target.closest('.task-row'); if (!id || !rowEl) return;
      ui.sel.has(id) ? ui.sel.delete(id) : ui.sel.add(id);
      rowEl.classList.toggle('selected', ui.sel.has(id));
      const c = $('.select-count'); if (c) c.textContent = `${ui.sel.size} selected`;
      return;
    }
    case 'sel-clear': ui.selecting = false; ui.sel.clear(); render(); return;
    case 'sel-done': { const ids = [...ui.sel].filter((x) => !getTask(x)?.done); ui.selecting = false; ui.sel.clear(); ids.forEach(toggleDone); toast(`${ids.length} completed.`); return; }
    case 'sel-delete': { const ids = [...ui.sel]; ui.selecting = false; ui.sel.clear(); ids.forEach((x) => { const t = getTask(x); if (t) t.deletedAt = new Date().toISOString(); }); save(); render(); toast(`${ids.length} moved to Trash.`); return; }
    case 'plan-day': planDialog(); return;
    case 'plan-toggle': toggleDone(id); planDialog(); return;
    case 'plan-move': { const t = getTask(id); if (t) { t.due = tasksMovedTo(target.dataset.value); t.remindedAt = null; save(); planDialog(); } return; }
    case 'list-mode': ui.listMode = target.dataset.value; render(); return;
    case 'sort': ui.sort = ui.sort === 'time' ? 'priority' : ui.sort === 'priority' ? 'due' : ui.sort === 'due' ? 'manual' : 'time'; render(); toast(`Sorted by ${ui.sort}.`); return;
    case 'filter-menu': filterDialog(); return;
    case 'filter-clear': ui.filter = null; $('#task-dialog').open && $('#task-dialog').close(); render(); return;
    case 'countdown-cycle': { const c = state.countdowns.find((x) => x.id === id); if (c) { ui.countdownFormat[id] = nextCountdownMode(c); save(false, false); render(); } return; }
    case 'delete-countdown': state.countdowns = state.countdowns.filter((c) => c.id !== id); save(); render(); toast('Countdown removed.'); return;
    case 'habit': { const h = state.habits.find((x) => x.id === id); if (h) { h.log = h.log || {}; h.log[target.dataset.date] = !h.log[target.dataset.date]; save(); render(); } return; }
    case 'habit-select': ui.habitSelected = ui.habitSelected === id ? null : id; render(); return;
    case 'habit-open-day': ui.calendarDate = target.dataset.date; ui.calendarView = 'day'; ui.module = 'calendar'; render(); return;
    case 'habit-week': { const v = target.dataset.value; ui.habitWeek = v === '0' ? 0 : ui.habitWeek + Number(v); render(); return; }
    case 'habit-month': { const v = Number(target.dataset.value); let m = ui.habitMonth + v, y = ui.habitYear; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } ui.habitMonth = m; ui.habitYear = y; render(); return; }
    case 'edit-habit': { const h = state.habits.find((x) => x.id === id); if (h) customDialog('habit', h); return; }
    case 'delete-habit': { state.habits = state.habits.filter((x) => x.id !== id); ui.habitSelected = null; save(); const dlg = $('#task-dialog'); if (dlg?.open) dlg.close(); render(); toast('Habit deleted.'); return; }
    case 'cal-view': ui.calendarView = target.dataset.value; ui.calMenu = false; render(); return;
    case 'cal-menu': ui.calMenu = !ui.calMenu; ui.moreMenu = false; render(); return;
    case 'cal-more': ui.moreMenu = !ui.moreMenu; ui.calMenu = false; render(); return;
    case 'cal-prev': shiftCalendar(-1); return;
    case 'cal-next': shiftCalendar(1); return;
    case 'cal-today': ui.calendarDate = today(); ui.calendarMonth = new Date().getMonth(); ui.calendarYear = new Date().getFullYear(); render(); return;
    case 'cal-open-day': ui.calendarDate = target.dataset.date; ui.calendarView = 'day'; render(); return;
    case 'cal-open-month': ui.calendarMonth = Number(target.dataset.value); ui.calendarView = 'month'; render(); return;
    case 'cal-band': ui.bandExpanded = !ui.bandExpanded; render(); return;
    case 'cal-subscribe': subscription(); return;
    case 'cal-remove': state.externalCalendars = state.externalCalendars.filter((c) => c.id !== id); save(); render(); return;
    case 'arrange': ui.arrangeOpen = !ui.arrangeOpen; ui.moreMenu = false; render(); return;
    case 'timer-toggle': toggleTimer(); return;
    case 'timer-reset': stopAmbient(); state.focus.running = false; delete state.focus.endsAt; if (ui.timer) clearInterval(ui.timer); ui.timer = null; state.focus.seconds = state.focus.minutes * 60; state.focus.stopwatchSeconds = 0; save(); render(); return;
    case 'timer-mode': stopAmbient(); state.focus.mode = target.dataset.mode; state.focus.running = false; delete state.focus.endsAt; if (ui.timer) clearInterval(ui.timer); ui.timer = null; state.focus.seconds = state.focus.minutes * 60; state.focus.stopwatchSeconds = 0; save(); render(); return;
    case 'save-focus-duration': { stopAmbient(); const minutes = clamp(Number($('#focus-duration')?.value) || 25, 5, 180); state.focus.minutes = minutes; state.focus.seconds = minutes * 60; state.focus.running = false; delete state.focus.endsAt; if (ui.timer) clearInterval(ui.timer); ui.timer = null; save(); render(); return; }
    case 'save-timer-settings': state.focus.minutes = clamp(Number($('#focus-min')?.value) || 25, 5, 180); state.focus.shortBreak = clamp(Number($('#break-min')?.value) || 5, 1, 60); if (state.focus.mode !== 'Stopwatch') state.focus.seconds = state.focus.minutes * 60; save(); render(); toast('Focus timer settings saved.'); return;
    case 'appearance': state.appearance = target.dataset.value; save(); render(); return;
    case 'accent': state.accent = target.dataset.value; save(); render(); return;
    case 'sync-disconnect': window.DaymarkCloud.clearPassword(); render(); toast('Private sync disconnected on this device.'); return;
    case 'export': download(JSON.stringify(state, null, 2), 'daymark-backup.json', 'application/json'); toast('Backup downloaded.'); return;
    case 'import': $('#import-file').click(); return;
    case 'ics': exportICS(); toast('Calendar export downloaded.'); return;
    case 'open-widgets': ui.module = 'widgets'; render(); return;
    case 'notifications': {
      if (!('Notification' in window)) { toast('Notifications are not available here.'); return; }
      if (Notification.permission === 'granted' && remindersEnabled()) { localStorage.setItem('daymark-reminders', '0'); render(); toast('Reminders disabled.'); return; }
      if (Notification.permission === 'granted') { localStorage.setItem('daymark-reminders', '1'); render(); toast('Reminders enabled.'); return; }
      Notification.requestPermission().then((p) => { if (p === 'granted') localStorage.setItem('daymark-reminders', '1'); render(); toast(p === 'granted' ? 'Reminders enabled.' : 'Notifications are off. Allow them in browser or system settings, then try again.'); });
      return;
    }
    case 'widget-preset': ui.widgetPreset = target.dataset.value; render(); return;
    case 'priority-select': { const form = target.closest('form'); form.querySelector('[name="priority"]').value = target.dataset.value; form.querySelectorAll('.priority-chip').forEach((x) => x.classList.toggle('selected', x === target)); return; }
    case 'form-tag': {
      const form = target.closest('form'); const input = form.querySelector('[name="tags"]'); const name = target.dataset.name;
      const list = new Set(input.value.split(',').filter(Boolean));
      list.has(name) ? list.delete(name) : list.add(name);
      input.value = [...list].join(',');
      target.classList.toggle('on');
      return;
    }
    default: return;
  }
});

function shiftCalendar(dir) {
  const step = ui.calendarView === 'year' ? 'year' : ['week', 'multiday', 'multiweek'].includes(ui.calendarView) ? 'week' : 'day';
  const d = parseDay(ui.calendarDate);
  const amount = ui.calendarView === 'multiday' ? 3 : ui.calendarView === 'multiweek' ? 14 : 1;
  if (step === 'year') { ui.calendarYear += dir; }
  else if (step === 'week') d.setDate(d.getDate() + dir * 7 * (ui.calendarView === 'multiweek' ? 2 : 1));
  else d.setDate(d.getDate() + dir * amount);
  if (step !== 'year') ui.calendarDate = isoDate(d);
  if (ui.calendarView === 'month') { ui.calendarMonth += dir; if (ui.calendarMonth < 0) { ui.calendarMonth = 11; ui.calendarYear--; } if (ui.calendarMonth > 11) { ui.calendarMonth = 0; ui.calendarYear++; } }
  render();
}

/* Inline / dialog form submissions. */
document.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (e.target.id === 'inline-add') {
    const title = new FormData(e.target).get('title');
    if (String(title).trim()) { newTask({ title: String(title).trim(), list: e.target.dataset.list || ui.list || undefined }); $('#inline-add input[name="title"]')?.focus(); }
    return;
  }
  if (e.target.id === 'space-form') {
    const fd = new FormData(e.target); const name = String(fd.get('name') || '').trim();
    if (state.lists.some((l) => l.name.toLowerCase() === name.toLowerCase())) { toast('That list already exists.'); return; }
    state.lists.push({ id: uid(), name, color: fd.get('color') || LIST_COLORS[state.lists.length % LIST_COLORS.length], sections: [] });
    save(); $('#task-dialog').close(); ui.module = 'tasks'; ui.view = 'list'; ui.list = name; render(); toast('List created.'); return;
  }
  if (e.target.id === 'filter-form') {
    const fd = new FormData(e.target); const f = {};
    ['priority', 'due', 'list', 'tag'].forEach((k) => { const v = fd.get(k); if (v) f[k] = v; });
    ui.filter = Object.keys(f).length ? f : null; $('#task-dialog').close(); render(); return;
  }
  if (e.target.id === 'sync-form') { await cloudConnect(); return; }
  if (e.target.id === 'subscribe-form') {
    const fd = new FormData(e.target);
    await addExternalCalendar(String(fd.get('name')), String(fd.get('url')));
    return;
  }
  if (e.target.id === 'custom-form') {
    const form = e.target, fd = new FormData(form), kind = form.dataset.kind, id = form.dataset.id;
    const name = String(fd.get('name') || '').trim(); if (!name) return;
    if (kind === 'habit') {
      const h = id ? state.habits.find((x) => x.id === id) : null;
      if (h) { h.name = name; h.desc = String(fd.get('desc') || ''); h.group = String(fd.get('group') || 'Every day'); }
      else state.habits.push({ id: uid(), name, desc: String(fd.get('desc') || ''), group: String(fd.get('group') || 'Every day'), icon: 'habit', log: {} });
    } else {
      const item = id ? state.countdowns.find((x) => x.id === id) : null;
      let image = String(fd.get('imageData') || item?.image || '');
      const file = fd.get('imageFile');
      if (!image && file?.size) image = await readImage(file, 1200);
      const values = { name, date: String(fd.get('date') || ''), display: String(fd.get('display') || 'days'), image };
      if (item) Object.assign(item, values); else state.countdowns.push({ id: uid(), ...values });
    }
    save(); $('#task-dialog').close(); render(); toast(kind === 'habit' ? 'Habit saved.' : 'Countdown saved.'); return;
  }
  if (e.target.id === 'task-form') {
    const form = e.target, fd = new FormData(form), id = form.dataset.id, existing = id ? getTask(id) : null;
    let title = String(fd.get('title') || '').trim();
    let due = String(fd.get('due') || '');
    for (const [re, d] of [[/\btoday\b/i, today()], [/\btomorrow\b/i, plus(1)], [/\bnext week\b/i, plus(7)]]) if (re.test(title)) { due = due || d; title = title.replace(re, '').trim(); break; }
    const parsedTag = title.match(/#([\w-]+)/);
    if (parsedTag) title = title.replace(parsedTag[0], '').trim();
    const tags = new Set(String(fd.get('tags') || '').split(',').filter(Boolean));
    if (parsedTag) tags.add(parsedTag[1]);
    tags.forEach((name) => { if (!state.tags.some((t) => t.name === name)) state.tags.push({ name, color: TAG_COLORS[state.tags.length % TAG_COLORS.length] }); });
    let image = String(fd.get('imageData') || existing?.image || '');
    const file = fd.get('imageFile');
    if (!image && file?.size) image = await readImage(file, 1600);
    const values = { title, list: String(fd.get('list')), sectionId: String(fd.get('sectionSel') || '') || null, due, time: String(fd.get('time') || ''), priority: String(fd.get('priority') || ''), type: String(fd.get('type') || 'task'), description: String(fd.get('description') || ''), notes: String(fd.get('notes') || ''), image, tags: [...tags], duration: Number(fd.get('duration')) || 25, recurrence: String(fd.get('recurrence') || ''), reminder: String(fd.get('reminder') || '') };
    values.remindedAt = existing && existing.due === values.due && existing.time === values.time && existing.reminder === values.reminder ? (existing.remindedAt || null) : null;
    if (existing) Object.assign(existing, values);
    else { const t = newTask({ ...values, silent: true }); Object.assign(t, values); }
    save(); $('#task-dialog').close(); render(); toast(existing ? 'Changes saved.' : 'Task added.'); return;
  }
  if (e.target.id === 'check-form') {
    const id = e.target.dataset.id, t = getTask(id), value = new FormData(e.target).get('check');
    if (t && value) { t.checks = t.checks || []; t.checks.push({ title: String(value), done: false }); save(); render(); }
    return;
  }
});

document.addEventListener('change', async (e) => {
  const el = e.target;
  if (el.dataset.field) { updateField(el.dataset.id, el.dataset.field, el.value); if (el.dataset.field === 'list' || el.dataset.field === 'priority' || el.dataset.field === 'sectionId') render(); return; }
  if (el.dataset.action === 'edit-check') { const t = getTask(el.dataset.id), i = Number(el.dataset.index); if (t?.checks?.[i]) { if (typeof t.checks[i] === 'string') t.checks[i] = { title: t.checks[i], done: false }; t.checks[i].title = el.value.trim(); save(); } return; }
  if (el.dataset.action === 'check-item') { const t = getTask(el.dataset.id), i = Number(el.dataset.index); if (t?.checks?.[i]) { if (typeof t.checks[i] === 'string') t.checks[i] = { title: t.checks[i], done: false }; t.checks[i].done = el.checked; save(); if (ui.selected === t.id) render(); } return; }
  if (el.dataset.action === 'cal-visibility') { el.checked ? ui.calendarHidden.delete(el.dataset.name) : ui.calendarHidden.add(el.dataset.name); render(); return; }
  if (el.id === 'focus-task') { state.focus.taskId = el.value || null; save(); return; }
  if (el.id === 'focus-sound') { state.focus.sound = el.value; save(); if (state.focus.running) startAmbient(); return; }
  if (el.id === 'import-file' && el.files[0]) {
    const reader = new FileReader();
    reader.onload = () => { try { const data = JSON.parse(reader.result); if (!data.tasks || !data.lists) throw Error(); state = migrate(data); save(); render(); toast('Backup restored.'); } catch { toast('That backup file could not be read.'); } };
    reader.readAsText(el.files[0]); return;
  }
  if (el.name === 'imageFile' && el.files[0]) {
    const file = el.files[0];
    if (file.size > 1048576) { el.value = ''; toast('Please choose an image under 1 MB.'); return; }
    const data = await readImage(file, 1600);
    const hidden = el.form.querySelector('[name="imageData"]'); if (hidden) hidden.value = data;
    if (el.form.id === 'custom-form') { el.form.querySelector('.countdown-photo-preview')?.remove(); const img = document.createElement('img'); img.className = 'task-attachment-preview countdown-photo-preview'; img.src = data; el.form.querySelector('.dialog-body').append(img); }
  }
});

/* Live edits inside the persistent detail editor (no re-render, so typing is preserved). */
let richSaveTimer;
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.rich) {
    const t = getTask(el.dataset.id); if (!t) return;
    t[el.dataset.rich === 'title' ? 'title' : 'description'] = el.dataset.rich === 'title' ? el.innerText.trim() : el.innerHTML;
    clearTimeout(richSaveTimer); richSaveTimer = setTimeout(() => save(), 700);
    return;
  }
  if (el.classList?.contains('detail-notes')) { const t = getTask(el.dataset.id); if (t) { t.notes = el.value; clearTimeout(richSaveTimer); richSaveTimer = setTimeout(() => save(), 700); } return; }
  if (el.classList?.contains('tag-input')) {
    if (e.inputType === 'insertText' && el.value.includes(',')) {
      addTagToTask(el.dataset.id, el.value.replace(/,/g, '').trim()); el.value = '';
    }
    return;
  }
  if (el.classList?.contains('check-title')) { const t = getTask(el.dataset.id), i = Number(el.dataset.index); if (t?.checks?.[i]) { if (typeof t.checks[i] === 'string') t.checks[i] = { title: t.checks[i], done: false }; t.checks[i].title = el.value; clearTimeout(richSaveTimer); richSaveTimer = setTimeout(() => save(), 700); } return; }
});
document.addEventListener('keydown', (e) => {
  if (e.target.classList?.contains('tag-input') && e.key === 'Enter') { e.preventDefault(); addTagToTask(e.target.dataset.id, e.target.value.trim()); e.target.value = ''; }
  if (e.target.dataset?.rich === 'title' && e.key === 'Enter') { e.preventDefault(); e.target.blur(); }
});
document.addEventListener('blur', (e) => { if (e.target.dataset?.rich) save(); }, true);

function addTagToTask(id, name) {
  if (!name) return;
  const t = getTask(id); if (!t) return;
  if (!state.tags.some((x) => x.name === name)) state.tags.push({ name, color: TAG_COLORS[state.tags.length % TAG_COLORS.length] });
  if (!t.tags.includes(name)) t.tags.push(name);
  save(); render();
}
function readImage(file, max) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => { const img = new Image(); img.onload = () => { let w = img.naturalWidth, h = img.naturalHeight; const scale = Math.min(1, max / Math.max(w, h)); w = Math.round(w * scale); h = Math.round(h * scale); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); resolve(c.toDataURL('image/jpeg', 0.82)); }; img.src = reader.result; };
    reader.readAsDataURL(file);
  });
}

/* Swipe + long-press gestures on touch devices. */
let suppressClickUntil = 0, swipe = null, pressTimer = null;
document.addEventListener('pointerdown', (e) => {
  const rowEl = e.target.closest('.task-row'); if (!rowEl || ui.selecting || e.pointerType === 'mouse' || e.target.closest('button,input,select,textarea,a')) return;
  const id = rowEl.dataset.id; if (!id) return;
  swipe = { id, row: rowEl, x: e.clientX, y: e.clientY, axis: null, moved: false, dx: 0 };
  pressTimer = setTimeout(() => { if (swipe && !swipe.moved) { suppressClickUntil = Date.now() + 600; taskActions(id); } }, 480);
});
document.addEventListener('pointermove', (e) => {
  if (!swipe) return;
  const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
  if (!swipe.axis) { if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; swipe.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; if (swipe.axis !== 'x') { swipe = null; clearTimeout(pressTimer); return; } }
  swipe.moved = true; clearTimeout(pressTimer);
  swipe.dx = clamp(dx, -120, 120);
  swipe.row.style.transform = `translateX(${swipe.dx}px)`;
  swipe.row.classList.add('swiping');
}, { passive: true });
document.addEventListener('pointerup', () => {
  if (!swipe) return; clearTimeout(pressTimer);
  const s = swipe; swipe = null; if (!s.row) return;
  s.row.style.transform = ''; s.row.classList.remove('swiping');
  if (s.axis !== 'x' || !s.moved) return;
  suppressClickUntil = Date.now() + 500;
  if (s.dx > 60) toggleDone(s.id); else if (s.dx < -60) taskActions(s.id);
});
document.addEventListener('pointercancel', () => { if (!swipe) return; if (swipe.row) { swipe.row.style.transform = ''; swipe.row.classList.remove('swiping'); } swipe = null; clearTimeout(pressTimer); });

/* Drag to reorder tasks inside the current list. */
let dragId = null, dragKind = null;
document.addEventListener('dragstart', (e) => {
  const el = e.target.closest('.task-main[draggable="true"], .board-card[draggable="true"]'); if (!el) return;
  const tid = el.dataset.drag || el.closest('.task-row,.board-card')?.dataset.id; if (!tid) return;
  dragId = tid; dragKind = 'task';
  try { e.dataTransfer.setData('text/plain', tid); e.dataTransfer.effectAllowed = 'move'; } catch {}
  el.closest('.task-row,.board-card')?.classList.add('dragging');
});
document.addEventListener('dragover', (e) => {
  const rowEl = e.target.closest('.task-row, .board-card'); if (!rowEl || !dragId || dragKind !== 'task') return;
  e.preventDefault();
  $$('.task-row.drag-over,.board-card.drag-over').forEach((x) => x.classList.remove('drag-over', 'over-top', 'over-bottom'));
  const r = rowEl.getBoundingClientRect();
  rowEl.classList.add('drag-over', e.clientY < r.top + r.height / 2 ? 'over-top' : 'over-bottom');
});
document.addEventListener('drop', (e) => {
  if (dragKind !== 'task') return;
  const rowEl = e.target.closest('.task-row, .board-card');
  e.preventDefault();
  $$('.task-row.drag-over,.board-card.drag-over').forEach((x) => x.classList.remove('drag-over', 'over-top', 'over-bottom'));
  if (!dragId || !rowEl) { dragId = null; return; }
  const targetId = rowEl.dataset.id; if (!targetId || targetId === dragId) { dragId = null; return; }
  const r = rowEl.getBoundingClientRect(), before = e.clientY < r.top + r.height / 2;
  const ids = $$('.content-wrap .task-row, .content-wrap .board-card').map((x) => x.dataset.id).filter((x) => x && x !== dragId);
  let idx = ids.indexOf(targetId); if (idx < 0) idx = ids.length;
  ids.splice(before ? idx : idx + 1, 0, dragId);
  ids.forEach((id, i) => { const t = getTask(id); if (t) t.order = (i + 1) * 1000; });
  ui.sort = 'manual'; save(); render(); toast('Order saved.');
  dragId = null;
});
document.addEventListener('dragend', () => { dragId = null; dragKind = null; $$('.task-row.dragging,.task-row.drag-over,.board-card.dragging,.board-card.drag-over').forEach((x) => x.classList.remove('dragging', 'drag-over', 'over-top', 'over-bottom')); });

/* Calendar drag (move blocks and arrange undated), resize, and drag-to-create. */
let dragTaskId = null, dragBlockEl = null, resizeState = null, createState = null;
document.addEventListener('dragstart', (e) => {
  const block = e.target.closest('.cal-block[draggable="true"]');
  if (block) { dragKind = 'cal-move'; dragTaskId = block.dataset.id; dragBlockEl = block; block.classList.add('dragging'); return; }
  const arrange = e.target.closest('.arrange-item[draggable="true"]');
  if (arrange) { dragKind = 'arrange'; dragTaskId = arrange.dataset.id; return; }
  const chip = e.target.closest('.cal-chip[draggable="true"]');
  if (chip) { dragKind = 'cal-move'; dragTaskId = chip.dataset.id; chip.classList.add('dragging'); return; }
});
document.addEventListener('dragover', (e) => {
  if (dragKind !== 'cal-move' && dragKind !== 'arrange') return;
  const cell = e.target.closest('[data-date]'); if (!cell) return;
  e.preventDefault();
  $$('.drop-target').forEach((x) => x.classList.remove('drop-target'));
  cell.classList.add('drop-target');
});
document.addEventListener('drop', (e) => {
  if (dragKind !== 'cal-move' && dragKind !== 'arrange') return;
  const cell = e.target.closest('[data-date]'); e.preventDefault();
  $$('.drop-target').forEach((x) => x.classList.remove('drop-target'));
  if (!cell || !dragTaskId) { dragKind = null; return; }
  const t = getTask(dragTaskId); const date = cell.dataset.date;
  if (t && date) {
    t.due = date; t.remindedAt = null;
    if (cell.dataset.hour !== undefined) t.time = `${String(cell.dataset.hour).padStart(2, '0')}:00`;
    save(); render(); toast('Rescheduled.');
  }
  dragKind = null; dragTaskId = null; dragBlockEl = null;
});
document.addEventListener('dragend', () => { $$('.cal-block.dragging,.cal-chip.dragging').forEach((x) => x.classList.remove('dragging')); $$('.drop-target').forEach((x) => x.classList.remove('drop-target')); dragKind = null; dragTaskId = null; dragBlockEl = null; });

document.addEventListener('pointerdown', (e) => {
  const handle = e.target.closest('.block-resize');
  if (handle) {
    const block = handle.closest('.cal-block'); const t = getTask(handle.dataset.id); if (!t) return;
    resizeState = { id: t.id, startY: e.clientY, startDuration: Number(t.duration) || 25, block };
    e.preventDefault(); return;
  }
  const cell = e.target.closest('.timegrid-cell');
  if (cell && !e.target.closest('.cal-block')) {
    createState = { date: cell.dataset.date, startHour: Number(cell.dataset.hour), lastHour: Number(cell.dataset.hour), cell };
    e.preventDefault();
  }
});
document.addEventListener('pointermove', (e) => {
  if (resizeState) {
    const delta = Math.round((e.clientY - resizeState.startY) / HOUR_H * 60 / 15) * 15;
    const duration = clamp(resizeState.startDuration + delta, 15, 720);
    resizeState.block.style.height = `${clamp(duration / 60 * HOUR_H, 20, 720)}px`;
    resizeState.duration = duration; return;
  }
  if (createState) {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('.timegrid-cell');
    if (el && el.dataset.date === createState.date) createState.lastHour = Number(el.dataset.hour);
    $$('.create-select').forEach((x) => x.classList.remove('create-select'));
    const lo = Math.min(createState.startHour, createState.lastHour), hi = Math.max(createState.startHour, createState.lastHour);
    $$('.timegrid-cell').forEach((c) => { if (c.dataset.date === createState.date && Number(c.dataset.hour) >= lo && Number(c.dataset.hour) <= hi) c.classList.add('create-select'); });
  }
});
document.addEventListener('pointerup', () => {
  if (resizeState) { const t = getTask(resizeState.id); if (t && resizeState.duration) { t.duration = resizeState.duration; save(); render(); } resizeState = null; return; }
  if (createState) {
    const lo = Math.min(createState.startHour, createState.lastHour), hi = Math.max(createState.startHour, createState.lastHour);
    const duration = Math.max(30, (hi - lo + 1) * 60);
    $$('.create-select').forEach((x) => x.classList.remove('create-select'));
    const preset = { due: createState.date, time: `${String(lo).padStart(2, '0')}:00`, duration, list: ui.list || undefined };
    createState = null;
    taskDialog(null, preset); return;
  }
});

/* Keyboard shortcuts. */
document.addEventListener('keydown', (e) => {
  const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) || document.activeElement.isContentEditable;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); ui.searchOpen ? closeSearch() : openSearch(); return; }
  if (e.key === 'Escape' && ui.searchOpen) { closeSearch(); return; }
  if (e.key.toLowerCase() === 'n' && !typing && !ui.searchOpen && !$('dialog[open]')) { e.preventDefault(); taskDialog(); return; }
  if (e.key === 'Escape') { document.body.classList.remove('nav-open'); if (ui.selecting) { ui.selecting = false; ui.sel.clear(); render(); } if (ui.calMenu || ui.moreMenu) { ui.calMenu = false; ui.moreMenu = false; render(); } }
});

/* ------------------------------------------------------------------ 15. integrations */
function download(content, name, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
function exportICS() {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Daymark//Tasks//EN'];
  liveTasks().filter((t) => t.due).forEach((t) => lines.push('BEGIN:VEVENT', `UID:${t.id}@daymark`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`, `DTSTART;VALUE=DATE:${t.due.replaceAll('-', '')}`, `SUMMARY:${t.title.replaceAll(',', '\\,')}`, `DESCRIPTION:${(t.notes || '').replaceAll(',', '\\,')}`, 'END:VEVENT'));
  lines.push('END:VCALENDAR');
  download(lines.join('\r\n'), 'daymark-tasks.ics', 'text/calendar');
}
function parseICS(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const unfolded = [];
  lines.forEach((line) => { if (/^[ \t]/.test(line) && unfolded.length) unfolded[unfolded.length - 1] += line.slice(1); else unfolded.push(line); });
  const events = []; let cur = null;
  unfolded.forEach((line) => {
    if (line === 'BEGIN:VEVENT') cur = {};
    else if (line === 'END:VEVENT') { if (cur && cur.start) events.push(cur); cur = null; }
    else if (cur) {
      const [key, ...rest] = line.split(':'); const value = rest.join(':');
      const name = key.split(';')[0];
      if (name === 'SUMMARY') cur.title = value.replace(/\\,/g, ',');
      if (name === 'DTSTART') cur.start = value.length === 8 ? `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}` : `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)} ${value.slice(9, 11)}:${value.slice(11, 13)}`;
      if (name === 'DTEND') cur.end = value;
    }
  });
  return events;
}
async function addExternalCalendar(name, url) {
  try {
    const response = await fetch(url);
    const text = await response.text();
    const events = parseICS(text);
    state.externalCalendars.push({ id: uid(), name, url, color: LIST_COLORS[state.externalCalendars.length % LIST_COLORS.length], events });
    save(); $('#task-dialog').close(); ui.module = 'calendar'; render(); toast(`Added ${name} (${events.length} events).`);
  } catch (error) {
    toast('Could not load that calendar. The host may block cross-origin requests.');
  }
}
function subscription() { subscribeDialog(); }

async function cloudConnect() {
  const input = $('#sync-password');
  const password = input?.value || localStorage.getItem('daymark-sync-password') || '';
  if (password.length < 16) { toast('Use the private password you set in Supabase SQL.'); input?.focus(); return; }
  window.DaymarkCloud.savePassword(password);
  try {
    const dirty = localStorage.getItem('daymark-cloud-dirty') === '1';
    const remote = dirty ? null : await window.DaymarkCloud.read();
    if (dirty) await window.DaymarkCloud.write(state);
    else if (remote && Array.isArray(remote.tasks)) state = migrate(remote);
    else await window.DaymarkCloud.write(state);
    localStorage.removeItem('daymark-cloud-dirty');
    localStorage.setItem('daymark-data', JSON.stringify(state));
    localStorage.setItem('daymark-last-sync', new Date().toISOString());
    try { window.DaymarkBridge?.saveWorkspace(JSON.stringify(state)); } catch {}
    render(); toast('Daymark synced.');
  } catch (error) { toast('Sync could not connect: ' + error.message); }
}
async function cloudStartup() {
  if (!window.DaymarkCloud?.hasPassword()) return;
  try {
    if (localStorage.getItem('daymark-cloud-dirty') === '1') await window.DaymarkCloud.write(state);
    else {
      const remote = await window.DaymarkCloud.read();
      if (remote && Array.isArray(remote.tasks)) { state = migrate(remote); localStorage.setItem('daymark-data', JSON.stringify(state)); try { window.DaymarkBridge?.saveWorkspace(JSON.stringify(state)); } catch {} render(); }
      else await window.DaymarkCloud.write(state);
    }
    localStorage.removeItem('daymark-cloud-dirty');
    localStorage.setItem('daymark-last-sync', new Date().toISOString());
  } catch (error) { console.warn('Cloud sync unavailable; using local data.', error); }
}

/* Reminders, focus ticking, and ambient sound. */
const remindersEnabled = () => localStorage.getItem('daymark-reminders') !== '0';
const remindedAtTime = (t) => {
  if (!t.due || !t.reminder || t.done) return null;
  const [y, m, d] = t.due.split('-').map(Number); const [h, mi] = String(t.time || '09:00').split(':').map(Number);
  const off = t.reminder === '5 minutes before' ? 5 : t.reminder === '30 minutes before' ? 30 : 0;
  const dt = new Date(y, m - 1, d, h, mi); dt.setMinutes(dt.getMinutes() - off); return dt.getTime();
};
function checkReminders() {
  if (!remindersEnabled() || !('Notification' in window) || Notification.permission !== 'granted') return;
  const now = Date.now(); let changed = false;
  state.tasks.forEach((t) => { const at = remindedAtTime(t); if (at && at <= now && !t.remindedAt) { t.remindedAt = new Date().toISOString(); changed = true; try { new Notification('Daymark reminder', { body: t.title }); } catch {} } });
  if (changed) save();
}
function tick() {
  const f = state.focus;
  if (!f.running) return;
  if (f.mode === 'Stopwatch') {
    f.stopwatchSeconds = (f.stopwatchSeconds || 0) + 1;
    const el = $('#timer'); if (el) el.textContent = `${String(Math.floor(f.stopwatchSeconds / 60)).padStart(2, '0')}:${String(f.stopwatchSeconds % 60).padStart(2, '0')}`;
    save(false, false); return;
  }
  f.seconds = f.endsAt ? Math.max(0, Math.ceil((f.endsAt - Date.now()) / 1000)) : Math.max(0, f.seconds - 1);
  if (!f.seconds) {
    f.running = false; delete f.endsAt; stopAmbient();
    f.sessions++; f.minutesToday += f.minutes;
    f.records = f.records || [];
    f.records.push({ id: uid(), mode: 'Focus', minutes: f.minutes, at: new Date().toISOString(), taskTitle: getTask(f.taskId)?.title || '' });
    if (ui.timer) clearInterval(ui.timer); ui.timer = null;
    toast('Focus session complete. Take a short break.');
    if (remindersEnabled() && 'Notification' in window && Notification.permission === 'granted') new Notification('Daymark focus', { body: 'Your focus session is complete.' });
    save(); render(); return;
  }
  save(false, false);
  const el = $('#timer'); if (el) el.textContent = `${String(Math.floor(f.seconds / 60)).padStart(2, '0')}:${String(f.seconds % 60).padStart(2, '0')}`;
  const ring = $('.ring-fill');
  if (ring) { const total = f.minutes * 60; const pct = clamp(1 - f.seconds / total, 0, 1); const circ = 2 * Math.PI * 130; ring.setAttribute('stroke-dashoffset', String(circ * (1 - pct))); }
}
function toggleTimer() {
  state.focus.running = !state.focus.running;
  if (state.focus.running && state.focus.mode !== 'Stopwatch') {
    if (!state.focus.seconds) state.focus.seconds = state.focus.minutes * 60;
    state.focus.endsAt = Date.now() + state.focus.seconds * 1000;
  } else { state.focus.seconds = Math.max(0, Math.ceil(((state.focus.endsAt || Date.now()) - Date.now()) / 1000)); delete state.focus.endsAt; }
  if (state.focus.running && !ui.timer) ui.timer = setInterval(tick, 1000);
  if (!state.focus.running && ui.timer) { clearInterval(ui.timer); ui.timer = null; }
  state.focus.running ? startAmbient() : stopAmbient();
  save(); render();
}
let ambient = null;
function startAmbient() {
  stopAmbient();
  const kind = state.focus.sound || 'off'; if (kind === 'off') return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ctx = new AC(), len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; if (kind === 'rain') data[i] = w * (0.35 + Math.random() * 0.3); else { last = (last + 0.02 * w) / 1.02; data[i] = last * 3.2; } }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = kind === 'rain' ? 'bandpass' : 'lowpass'; filter.frequency.value = kind === 'rain' ? 1500 : 300; filter.Q.value = kind === 'rain' ? 0.4 : 0.7;
    const gain = ctx.createGain(); gain.gain.value = kind === 'rain' ? 0.14 : 0.16;
    if (kind === 'rain') { const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 0.05; lfo.connect(lg).connect(gain.gain); lfo.start(); }
    src.connect(filter).connect(gain).connect(ctx.destination); src.start();
    if (ctx.state === 'suspended') ctx.resume();
    ambient = { ctx, src };
  } catch (e) { console.warn('Ambient sound unavailable', e); }
}
function stopAmbient() { if (!ambient) return; try { ambient.src.stop(); ambient.ctx.close(); } catch {} ambient = null; }

/* Boot. */
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  const banner = document.createElement('div');
  banner.className = 'install-banner show';
  banner.innerHTML = '<span>Install Daymark for a calmer home screen.</span><button id="install-app">Install app</button>';
  document.body.append(banner);
  $('#install-app').onclick = async () => { e.prompt(); await e.userChoice; banner.remove(); };
});
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register(new URL('./sw.js', location.href)).catch(() => {}));

if (window.DaymarkBridge) {
  window.applyNativeState = (serialized) => {
    try {
      if (!serialized || serialized === 'null') return;
      const incoming = JSON.parse(serialized); if (!incoming) return;
      state = migrate(incoming);
      if (state.focus.running && state.focus.endsAt) { state.focus.seconds = Math.max(0, Math.ceil((state.focus.endsAt - Date.now()) / 1000)); if (!ui.timer) ui.timer = setInterval(tick, 1000); }
      else if (ui.timer) { clearInterval(ui.timer); ui.timer = null; }
      save(); render();
    } catch (e) { console.warn('Android workspace sync failed', e); }
  };
  const nativeState = window.DaymarkBridge.loadWorkspace();
  if (nativeState) window.applyNativeState(nativeState); else save();
  window.openDaymarkNewTask = () => taskDialog();
  window.openDaymarkPage = (page) => { const map = { today: 'tasks', calendar: 'calendar', habits: 'habits', matrix: 'matrix', inbox: 'tasks', focus: 'focus' }; ui.module = map[page] || 'tasks'; if (page === 'today') ui.view = 'today'; if (page === 'inbox') ui.view = 'inbox'; render(); };
  window.openDaymarkTask = (id) => { const task = getTask(id); if (task) { ui.module = 'tasks'; ui.selected = id; render(); } else { ui.module = 'tasks'; render(); toast('This task is no longer available.'); } };
  window.toggleDaymarkTask = (id) => { const task = getTask(id); if (task) toggleDone(id); };
  const q = new URLSearchParams(location.search);
  const sharedText = [q.get('title'), q.get('text'), q.get('url')].filter(Boolean).join(' — ');
  if (sharedText) setTimeout(() => { taskDialog(); const input = $('#task-dialog [name=title]'); if (input) { input.value = sharedText; input.focus(); } }, 250);
  else if (q.get('newTask') === '1') setTimeout(() => taskDialog(), 250);
  else if (q.has('toggleTask')) setTimeout(() => window.toggleDaymarkTask(q.get('toggleTask')), 250);
}

/* Start. */
render();
setInterval(checkReminders, 60000);
checkReminders();
if (state.focus.running) {
  if (state.focus.mode !== 'Stopwatch' && state.focus.endsAt) state.focus.seconds = Math.max(0, Math.ceil((state.focus.endsAt - Date.now()) / 1000));
  if (!ui.timer) ui.timer = setInterval(tick, 1000);
}
cloudStartup();
