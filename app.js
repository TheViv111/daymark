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
  moreV: '<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>',
  bulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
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
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.8-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.4l6.1-.8Z"/>',
  heart: '<path d="M12 20.7C6.4 16.9 3 13.6 3 9.9 3 7.2 5 5 7.7 5c1.7 0 3.3.9 4.3 2.3C13 5.9 14.6 5 16.3 5 19 5 21 7.2 21 9.9c0 3.7-3.4 7-9 10.8Z"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4m4-6 5-5 5 5m-5-5v14"/>'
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
  focus: { minutes: 25, shortBreak: 5, longBreak: 15, seconds: 1500, running: false, mode: 'Focus', sessions: 0, minutesToday: 0, records: [], sound: 'off', taskId: null, presetId: null, stopwatchSeconds: 0 },
  focusPresets: [],
  appearance: 'light',
  accent: 'blue',
  settings: { mobileBottomTabs: ['tasks', 'matrix', 'habits', 'focus'], calendarMobileListMode: 'grouped', habitSettings: { ringtone: 'default', sortByCheckinStatus: false, showInToday: true, sections: [] }, countdownShowGroup: false, matrixShowCompleted: false, matrixCompact: false, matrixLabels: ['Urgent & Important', 'Not Urgent & Important', 'Urgent & Unimportant', 'Not Urgent & Unimportant'], timeFormat: '12h', defaultList: null, focusOrb: 'lens', brandLogo: 'filled', bgStyle: 'adaptive', bgColor1: '#465bb8', bgColor2: '#33b394', bgIntensity: 55 }
};

const DEMO_TASKS = new Set(['t1|Review the Q3 product roadmap', 't2|Reply to Maya about the launch plan', 't3|Pick up groceries for dinner', 't4|Read 20 pages', 't5|Send the revised project brief', 't6|Book a dentist appointment', 't7|Plan next week', 't8|Draft onboarding email']);

/* Move a task's legacy `tag` string into the `tags` array and register tag colors. */
function migrate(data) {
  const next = { ...DEFAULT_STATE, ...(data || {}), focus: { ...DEFAULT_STATE.focus, ...(data?.focus || {}) } };
  next.settings = { ...DEFAULT_STATE.settings, ...(data?.settings || {}) };
  if (!Array.isArray(next.settings.mobileBottomTabs) || !next.settings.mobileBottomTabs.length) next.settings.mobileBottomTabs = [...DEFAULT_STATE.settings.mobileBottomTabs];
  next.settings.habitSettings = { ...DEFAULT_STATE.settings.habitSettings, ...(data?.settings?.habitSettings || {}) };
  next.tasks = (next.tasks || []).filter((t) => !DEMO_TASKS.has(`${t.id}|${t.title}`));
  next.habits = (next.habits || []).filter((h) => !(/^h[1-4]$/.test(h.id) && ['Morning walk', 'Read for 20 minutes', 'Drink enough water', 'Stretch and reset'].includes(h.name)));
  next.lists = (next.lists || DEFAULT_STATE.lists).map((l, i) => ({ id: l.id || uid(), name: l.name, color: l.color || LIST_COLORS[i % LIST_COLORS.length], sections: l.sections || [] }));
  next.tags = next.tags || [];
  next.countdowns = next.countdowns || [];
  next.externalCalendars = next.externalCalendars || [];
  next.focus.records = next.focus.records || [];
  next.focus.presetId = data?.focus?.presetId || null;
  next.focusPresets = (data?.focusPresets || []).map((p) => ({ id: p.id || uid(), name: p.name || 'Focus timer', icon: p.icon || 'focus', mode: p.mode === 'stopwatch' ? 'stopwatch' : 'pomo', durationMinutes: clamp(Number(p.durationMinutes) || 25, 1, 480), linkedTaskId: p.linkedTaskId || null, archivedAt: p.archivedAt || null }));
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
  next.countdowns = next.countdowns.map((c) => ({ id: c.id || uid(), name: c.name || '', date: c.date || '', display: c.display || c.unit || 'days', image: c.image || '', archivedAt: c.archivedAt || null }));
  next.habits = next.habits.map((h) => ({ id: h.id || uid(), name: h.name || '', desc: h.desc || '', icon: h.icon || 'habit', group: h.group || 'Every day', color: h.color || '', log: h.log || {}, archivedAt: h.archivedAt || null }));
  // Drop list entries that only existed to hold demo tasks.
  next.lists = next.lists.filter((l) => !((l.name === 'Work' || l.name === 'Learning') && !next.tasks.some((t) => t.list === l.name) && l.sections.length === 0));
  next.schemaVersion = 2;
  next.updatedAt = data?.updatedAt || new Date().toISOString();
  return next;
}

/* ------------------------------------------------------------------ 4. persistence */
let state;
try { state = migrate(JSON.parse(localStorage.getItem('daymark-data') || '{}')); } catch { state = structuredClone(DEFAULT_STATE); }
state.appearance = state.appearance || 'light';
state.accent = state.accent || 'blue';

const syncMeta = () => ({
  status: localStorage.getItem('daymark-sync-status') || (window.DaymarkCloud?.hasPassword() ? 'idle' : 'local'),
  dirty: localStorage.getItem('daymark-cloud-dirty') === '1',
  revision: Number(localStorage.getItem('daymark-sync-revision')) || null,
  lastSync: localStorage.getItem('daymark-last-sync') || '',
  lastError: localStorage.getItem('daymark-last-sync-error') || ''
});
function setSyncState(status, error = '') {
  localStorage.setItem('daymark-sync-status', status);
  if (error) localStorage.setItem('daymark-last-sync-error', error);
  else localStorage.removeItem('daymark-last-sync-error');
}
function syncStatusLabel() {
  if (!window.DaymarkCloud?.hasPassword()) return 'Local only';
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'Offline';
  const m = syncMeta();
  if (m.status === 'syncing') return 'Syncing…';
  if (m.status === 'conflict') return 'Conflict';
  if (m.status === 'error') return 'Sync error';
  if (m.dirty) return 'Pending sync';
  return 'Synced';
}

let cloudSaveTimer;
function queueCloudSave() {
  if (!window.DaymarkCloud?.hasPassword()) return;
  clearTimeout(cloudSaveTimer);
  localStorage.setItem('daymark-cloud-dirty', '1');
  if (typeof navigator !== 'undefined' && navigator.onLine === false) { setSyncState('offline'); return; }
  cloudSaveTimer = setTimeout(async () => {
    setSyncState('syncing');
    try {
      const expected = Number(localStorage.getItem('daymark-sync-revision')) || null;
      const res = await window.DaymarkCloud.writeV2(state, expected);
      if (res?.revision != null) localStorage.setItem('daymark-sync-revision', String(res.revision));
      localStorage.setItem('daymark-last-sync', res?.updatedAt || new Date().toISOString());
      localStorage.removeItem('daymark-cloud-dirty');
      setSyncState('synced');
    } catch (e) {
      if (e?.isConflict) {
        setSyncState('conflict', 'Another device updated the cloud workspace.');
        toast('Sync conflict detected. Open Settings → Private sync to resolve.');
        try { const remote = await window.DaymarkCloud.readV2(); conflictDialog(remote); } catch {}
      } else {
        setSyncState('error', e?.message || 'Cloud sync failed.');
        console.warn('Daymark cloud sync failed', e);
        toast('Saved locally. Cloud sync failed; check Settings.');
      }
    }
  }, 900);
}
function save(syncNative = true, syncCloud = true) {
  state.schemaVersion = 2;
  if (syncCloud) state.updatedAt = new Date().toISOString();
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
const defaultListName = () => (state.settings?.defaultList && state.lists.some((l) => l.name === state.settings.defaultList) ? state.settings.defaultList : null);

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
  habitPage: 'main',
  habitDay: today(),
  habitStatsTab: 'week',
  habitManageTab: 'active',
  habitCollapsed: {},
  habitRecordAnchor: null,
  jumpY: null, jumpM: null, jumpSelected: null,
  countdownFormat: {},
  matrixFocus: false,
  selecting: false,
  sel: new Set(),
  navOpen: false,
  mobileMore: false,
  tasksMenu: false,
  tabEdit: false,
  quickAdd: null,
  qaMenu: null,
  bandExpanded: false,
  arrangeOpen: false,
  searchOpen: false,
  searchSel: 0,
  calViewMobile: 'list',
  calSwitcher: false,
  calOverflow: false,
  calFilterOpen: false,
  calSelect: false,
  weekLayout: 'blocks',
  focusPage: 'main',
  focusMenu: false,
  focusStatsRange: 'week',
  focusStatsOffset: 0,
  focusStatsAnchor: null,
  focusCustomFrom: null,
  focusCustomTo: null,
  focusTrendOffset: 0,
  focusRankSort: 'time',
  presetIcon: 'focus',
  presetMode: 'pomo',
  countdownMenu: false,
  matrixMenu: false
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

function daymarkLogoSVG(size = 24) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 192 192" fill="none" aria-hidden="true"><path d="M42 106 A54 54 0 0 1 134 68" stroke="currentColor" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 126 H64 L88 150 L164 62" stroke="currentColor" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
const haptic = (kind = 'tick') => { try { window.DaymarkBridge?.haptic?.(kind); } catch {} };

function rail() {
  const item = ([mod, icon, title]) => `<button class="rail-button ${ui.module === mod ? 'active' : ''}" data-module="${mod}" title="${title}" aria-label="${title}">${ic(icon, 20)}<span class="rail-tip">${title}</span></button>`;
  const bStyle = state.settings?.brandLogo || 'filled';
  return `<nav class="rail" aria-label="Main navigation">
    <button class="rail-brand style-${esc(bStyle)}" data-action="setting-appearance" title="Daymark — customize appearance" aria-label="Daymark appearance">${daymarkLogoSVG(23)}</button>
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
    <div class="org-mobile-head">
      <span class="org-avatar style-${esc(state.settings?.brandLogo || 'filled')}">${daymarkLogoSVG(20)}</span>
      <span class="org-id"><strong>Daymark</strong><small>Personal workspace</small></span>
      <button class="icon-button" data-action="search" aria-label="Search">${ic('search', 19)}</button>
      <button class="icon-button" data-module="settings" aria-label="Settings">${ic('settings', 19)}</button>
    </div>
    <div class="org-scroll">
    ${entry('today', 'sun', 'Today', counts.today)}
    ${entry('next7', 'calendar', 'Next 7 Days', counts.next7)}
    ${entry('inbox', 'inbox', 'Inbox', counts.inbox)}
    <div class="org-label">Lists</div>
    ${listRows}
    <button class="org-row org-add" data-action="new-list"><span class="org-icon">${ic('plus', 15)}</span><span class="org-name">New list</span></button>
    ${tagRows}
    <div class="org-label">More</div>
    <button class="org-row ${ui.filter ? 'active' : ''}" data-action="filter-menu"><span class="org-icon">${ic('filter', 16)}</span><span class="org-name">Filters</span>${ui.filter ? '<span class="count">On</span>' : ''}</button>
    ${entry('completed', 'check', 'Completed', 0)}
    ${entry('trash', 'trash', 'Trash', 0)}
    </div>
    <div class="org-mobile-foot">
      <button class="soft-button" data-action="new-list">${ic('plus', 15)} Add list</button>
      <button class="icon-button" data-action="manage-lists" aria-label="Manage lists">${ic('sliders', 19)}</button>
    </div>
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
  const dueCls = !t.done && t.due ? (t.due < today() ? ' overdue' : t.due === today() ? ' today' : '') : '';
  return `<div class="task-swipe"><div class="task-swipe-bg" aria-hidden="true"><span class="swipe-left">${ic('check', 14)} ${t.done ? 'Reopen' : 'Done'}</span><span class="swipe-right">${ic('more', 14)} Actions</span></div><div class="task-row ${t.done ? 'done' : ''} ${selectable ? 'selectable' : ''} ${selected ? 'selected' : ''} ${ui.selected === t.id ? 'focused' : ''}" data-id="${esc(t.id)}">
    <button class="task-check ${selectable ? 'select-check' : ''} priority-${esc(t.priority || 'none')}" data-action="${selectable ? 'select-toggle' : 'toggle'}" data-id="${esc(t.id)}" aria-label="${selectable ? 'Select task' : 'Complete task'}">
      <svg class="check-tick" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>
    </button>
    <div class="task-main" data-action="${selectable ? 'select-toggle' : 'select'}" data-id="${esc(t.id)}" ${selectable ? '' : 'draggable="true"'}>
      <div class="task-title">${esc(t.title)}</div>
      ${chips.length ? `<div class="task-meta">${chips.join(' · ')}</div>` : ''}
    </div>
    <div class="task-side">
      ${t.due ? `<span class="task-date${dueCls}">${esc(label(t.due))}</span>` : ''}
      ${t.pinned ? `<span class="pin-mark">${ic('pin', 12)}</span>` : ''}
      ${selectable ? '' : `<span class="priority-mark ${esc(t.priority || '')}" title="${esc(t.priority || 'No')} priority"></span><button class="subtle-icon" data-action="select" data-id="${esc(t.id)}">${ic('more', 15)}</button>`}
    </div>
  </div></div>`;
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
  if (window.innerWidth <= 820) return habitsPageMobile();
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

const activeHabits = () => state.habits.filter((h) => !h.archivedAt);
function habitRowMobile(h, { archived = false, manage = false } = {}) {
  const done = !!h.log?.[ui.habitDay];
  const stat = `<span class="habit-mstat"><b>${habitTotal(h)}</b><small>Total Days</small></span>`;
  const tail = manage
    ? `<button class="soft-button" data-action="${archived ? 'habit-restore' : 'habit-archive'}" data-id="${esc(h.id)}">${archived ? 'Restore' : 'Archive'}</button>`
    : stat;
  return `<div class="habit-mrow${done && !manage ? ' done' : ''}">
    ${manage ? '' : `<button class="cal-row-check ${done ? 'on' : ''}" data-action="habit" data-id="${esc(h.id)}" data-date="${esc(ui.habitDay)}" aria-label="Toggle check-in for ${esc(h.name)}">${done ? ic('check', 13) : ''}</button>`}
    <span class="habit-micon">${ic(h.icon || 'habit', 17)}</span>
    <button class="habit-mmain" data-action="${manage ? 'edit-habit' : 'habit-select'}" data-id="${esc(h.id)}"><span class="cal-row-title">${esc(h.name)}</span>${h.desc ? `<small>${esc(h.desc)}</small>` : ''}</button>
    ${tail}
  </div>`;
}
function habitSectionsMobile({ archived = false, manage = false } = {}) {
  const hs = state.habits.filter((h) => (archived ? !!h.archivedAt : !h.archivedAt));
  const groups = new Map();
  hs.forEach((h) => { const g = h.group || 'Every day'; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(h); });
  const sortOn = !archived && !manage && state.settings.habitSettings?.sortByCheckinStatus;
  return [...groups.entries()].map(([name, list]) => {
    const arr = [...list];
    if (sortOn) arr.sort((a, b) => (a.log?.[ui.habitDay] ? 1 : 0) - (b.log?.[ui.habitDay] ? 1 : 0));
    const collapsed = ui.habitCollapsed[name];
    return `<section class="habit-sec">
      <button class="habit-sec-head" data-action="habit-section" data-value="${esc(name)}" aria-expanded="${!collapsed}"><span>${esc(name)}</span><span class="habit-sec-count">${arr.length}</span><span class="habit-sec-chev ${collapsed ? 'rot' : ''}">${ic('chevron', 16)}</span></button>
      ${collapsed ? '' : `<div class="habit-sec-body">${arr.map((h) => habitRowMobile(h, { archived, manage })).join('')}</div>`}
    </section>`;
  }).join('');
}
function habitsPageMobile() {
  const page = ui.habitPage || 'main';
  if (page === 'stats') return habitStatsPage();
  if (page === 'manage') return habitManagePage();
  if (page === 'settings') return habitSettingsPage();
  const days = weekDaysFor(ui.habitWeek);
  const active = activeHabits();
  const full = (iso) => active.length > 0 && active.every((h) => h.log?.[iso]);
  const strip = `<div class="cal-strip">
    <button class="icon-button" data-action="habit-week" data-value="-1" aria-label="Previous week">${ic('left', 18)}</button>
    ${days.map((iso) => `<button class="cal-strip-day ${iso === ui.habitDay ? 'active' : ''} ${iso === today() ? 'today' : ''}" data-action="habit-day" data-date="${iso}"><span>${parseDay(iso).toLocaleDateString(undefined, { weekday: 'narrow' })}</span><b>${parseDay(iso).getDate()}</b>${full(iso) ? '<i class="strip-dot"></i>' : ''}</button>`).join('')}
    <button class="icon-button" data-action="habit-week" data-value="1" aria-label="Next week">${ic('right', 18)}</button>
  </div>`;
  return `<div class="mob-head"><span class="mob-head-title">Habit</span><span class="topbar-spacer"></span>
    <button class="icon-button" data-action="habit-page" data-value="stats" aria-label="Habit statistics">${ic('chart', 20)}</button>
    <button class="icon-button" data-action="habit-page" data-value="manage" aria-label="Manage habits">${ic('list', 20)}</button>
    <button class="icon-button" data-action="habit-page" data-value="settings" aria-label="Habit settings">${ic('sliders', 20)}</button></div>
    ${strip}
    ${active.length ? habitSectionsMobile() : `<div class="empty-state"><strong>No habits yet</strong>Add a small routine you want to keep.</div>`}`;
}
function habitStatsWeek() {
  const hs = activeHabits();
  if (!hs.length) return `<div class="empty-state"><strong>No habits yet</strong>Add a habit to see weekly check-ins.</div>`;
  const days = weekDaysFor(ui.habitWeek);
  return `<section class="cal-card">
    <div class="habit-stats-nav"><button class="subtle-icon" data-action="habit-week" data-value="-1" aria-label="Previous week">${ic('left', 15)}</button><strong>This Week</strong><button class="subtle-icon" data-action="habit-week" data-value="1" aria-label="Next week">${ic('right', 15)}</button></div>
    <div class="habit-stats-grid" style="grid-template-columns:minmax(0,1fr) repeat(7,30px)">
      <span></span>${days.map((iso) => `<span class="habit-stats-dow ${iso === today() ? 'today' : ''}">${parseDay(iso).toLocaleDateString(undefined, { weekday: 'narrow' })}</span>`).join('')}
      ${hs.map((h) => `<span class="habit-stats-name">${ic(h.icon || 'habit', 14)}<span>${esc(h.name)}</span></span>${days.map((iso) => `<button class="habit-cell ${h.log?.[iso] ? 'on' : ''}" data-action="habit" data-id="${esc(h.id)}" data-date="${iso}" aria-label="${esc(h.name)} on ${iso}">${h.log?.[iso] ? ic('check', 12) : ''}</button>`).join('')}`).join('')}
    </div></section>`;
}
function habitStatsMonth() {
  const hs = activeHabits();
  if (!hs.length) return `<div class="empty-state"><strong>No habits yet</strong>Add a habit to see monthly check-ins.</div>`;
  const y = ui.habitYear, m = ui.habitMonth;
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const pad = new Date(y, m, 1).getDay();
  const now = today();
  return `<div class="habit-stats-nav"><button class="subtle-icon" data-action="habit-month" data-value="-1" aria-label="Previous month">${ic('left', 15)}</button><strong>${monthName(y, m)} ${y}</strong><button class="subtle-icon" data-action="habit-month" data-value="1" aria-label="Next month">${ic('right', 15)}</button></div>
  <div class="habit-month-grid">${hs.map((h) => {
    let cells = '';
    for (let i = 0; i < pad; i++) cells += '<span class="habit-mini-cell"></span>';
    for (let d = 1; d <= daysInMonth; d++) { const iso = isoDate(new Date(y, m, d)); const cls = h.log?.[iso] ? 'done' : iso < now ? 'missed' : 'future'; cells += `<span class="habit-mini-cell ${cls}"></span>`; }
    return `<section class="cal-card habit-mini"><button class="habit-mini-head" data-action="habit-select" data-id="${esc(h.id)}">${ic(h.icon || 'habit', 15)}<span>${esc(h.name)}</span></button><div class="habit-mini-grid">${cells}</div></section>`;
  }).join('')}</div>`;
}
function habitStatsRecord() {
  const hs = activeHabits();
  if (!hs.length) return `<div class="empty-state"><strong>No habits yet</strong>Add a habit to see its record.</div>`;
  const anchor = parseDay(ui.habitRecordAnchor || today());
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(anchor); d.setDate(d.getDate() - i); return isoDate(d); });
  return days.map((iso) => `<section class="cal-card">
    <button class="habit-record-head" data-action="habit-record-day" data-date="${iso}"><span>${fmtDay(iso, { weekday: 'long', month: 'long', day: 'numeric' })}</span>${ic('right', 15)}</button>
    ${hs.map((h) => { const done = !!h.log?.[iso]; return `<div class="habit-record-row"><span class="habit-micon sm">${ic(h.icon || 'habit', 14)}</span><span class="cal-row-title">${esc(h.name)}</span><span class="habit-bar"><i style="width:${done ? 100 : 0}%"></i></span><span class="habit-record-status">${done ? 'Checked' : 'Due'}</span></div>`; }).join('')}
  </section>`).join('');
}
function habitStatsPage() {
  const tab = ui.habitStatsTab || 'week';
  const tabBtn = (v, l) => `<button class="${tab === v ? 'active' : ''}" data-action="habit-stats-tab" data-value="${v}">${l}</button>`;
  const body = tab === 'month' ? habitStatsMonth() : tab === 'record' ? habitStatsRecord() : habitStatsWeek();
  return `<div class="mob-head">
    <button class="icon-button" data-action="habit-sub-close" aria-label="Close statistics">${ic('close', 20)}</button>
    <div class="pill-tabs">${tabBtn('week', 'Week')}${tabBtn('month', 'Month')}${tabBtn('record', 'Record')}</div>
    <span class="topbar-spacer"></span>
    ${tab !== 'record' ? `<button class="icon-button" data-action="habit-share" aria-label="Download habit statistics">${ic('download', 19)}</button>` : '<span class="topbar-left-spacer"></span>'}
  </div>${body}`;
}
function habitManagePage() {
  const tab = ui.habitManageTab || 'active';
  const archived = tab === 'archived';
  const hs = state.habits.filter((h) => (archived ? !!h.archivedAt : !h.archivedAt));
  return `<div class="mob-head">
    <button class="icon-button" data-action="habit-sub-close" aria-label="Back">${ic('arrowLeft', 20)}</button>
    <div class="underline-tabs">
      <button class="${!archived ? 'active' : ''}" data-action="habit-manage-tab" data-value="active">Active</button>
      <button class="${archived ? 'active' : ''}" data-action="habit-manage-tab" data-value="archived">Archived</button>
    </div></div>
    ${hs.length ? habitSectionsMobile({ archived, manage: true }) : `<div class="empty-state"><strong>${archived ? 'Nothing archived' : 'No active habits'}</strong>${archived ? 'Archived habits rest here.' : 'Add a small routine you want to keep.'}</div>`}`;
}
function habitSettingsPage() {
  const hs = state.settings.habitSettings || {};
  const toggleRow = (key, label, help) => { const on = hs[key] !== false; return `<div class="manage-row habit-set-row"><span class="habit-set-main"><span class="manage-name">${label}</span>${help ? `<small>${help}</small>` : ''}</span><button type="button" class="soft-button ${on ? 'selected' : ''}" data-action="habit-setting-toggle" data-value="${key}" aria-pressed="${on}">${on ? 'On' : 'Off'}</button></div>`; };
  const ringLabel = hs.ringtone || 'Default';
  return `<div class="mob-head"><button class="icon-button" data-action="habit-sub-close" aria-label="Back">${ic('arrowLeft', 20)}</button><span class="mob-head-title">Habit Settings</span></div>
  <section class="cal-card habit-settings-card">
    <button class="habit-set-rowline" data-action="habit-ring"><span class="habit-set-main"><span class="manage-name">Habit Ringtone</span><small>${esc(ringLabel)}</small></span>${ic('right', 16)}</button>
    ${toggleRow('sortByCheckinStatus', 'Sort by Check-in Status', 'Unchecked habits appear at the top of the list')}
    <button class="habit-set-rowline" data-action="habit-manage-sections"><span class="habit-set-main"><span class="manage-name">Manage Section</span><small>Add, rename or remove sections</small></span>${ic('right', 16)}</button>
    ${toggleRow('showInToday', 'Show in “Today” &amp; “Next 7 days”', '')}
  </section>`;
}
function playHabitChime(name) {
  const mode = name || state.settings?.habitSettings?.ringtone || 'Default';
  if (mode === 'Silent') return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ctx = new AC(), osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = mode === 'Bell' ? 'triangle' : 'sine';
    const freqs = mode === 'Soft chime' ? [523.25, 659.25] : mode === 'Bell' ? [783.99, 1046.5] : [587.33, 880];
    osc.frequency.setValueAtTime(freqs[0], ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freqs[1], ctx.currentTime + 0.09);
    g.gain.setValueAtTime(0.08, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.28);
    osc.connect(g).connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + 0.3);
    setTimeout(() => ctx.close().catch(() => {}), 350);
  } catch {}
}
function habitRingDialog() {
  const d = $('#task-dialog');
  const current = state.settings?.habitSettings?.ringtone || 'Default';
  const opts = ['Default', 'Soft chime', 'Bell', 'Silent'];
  d.innerHTML = `<div class="dialog-head"><h2>Habit Ringtone</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
  <div class="dialog-body action-list">${opts.map((o) => `<button type="button" class="action-row ${current === o ? 'active' : ''}" data-action="habit-ring-pick" data-value="${o}"><span>${o}</span>${current === o ? `<span class="qa-check">${ic('check', 16)}</span>` : ''}</button>`).join('')}</div>
  <div class="dialog-foot"><button type="button" class="soft-button" data-close="task-dialog">Done</button></div>`;
  if (!d.open) d.showModal();
}
function habitJumpDialog() {
  const d = $('#task-dialog');
  if (ui.jumpY == null) { const base = parseDay(ui.habitDay || today()); ui.jumpY = base.getFullYear(); ui.jumpM = base.getMonth(); ui.jumpSelected = ui.habitDay || today(); }
  const y = ui.jumpY, m = ui.jumpM;
  const pad = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  let cells = '';
  for (let i = 0; i < pad; i++) cells += '<span></span>';
  for (let dd = 1; dd <= daysInMonth; dd++) {
    const iso = isoDate(new Date(y, m, dd));
    const has = state.habits.some((h) => h.log?.[iso]);
    cells += `<button type="button" class="jump-day ${iso === ui.jumpSelected ? 'sel' : ''} ${iso === today() ? 'today' : ''}" data-action="habit-jump-day" data-date="${iso}">${dd}${has ? '<i class="jump-dot"></i>' : ''}</button>`;
  }
  d.innerHTML = `<div class="dialog-head"><h2>Go to date</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
  <div class="dialog-body">
    <div class="habit-stats-nav"><button type="button" class="subtle-icon" data-action="habit-jump-month" data-value="-1" aria-label="Previous month">${ic('left', 15)}</button><strong>${monthName(y, m)} ${y}</strong><button type="button" class="subtle-icon" data-action="habit-jump-month" data-value="1" aria-label="Next month">${ic('right', 15)}</button></div>
    <div class="habit-cal-weekdays">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((x) => `<span>${x}</span>`).join('')}</div>
    <div class="jump-grid">${cells}</div>
  </div>
  <div class="dialog-foot"><button type="button" class="soft-button" data-action="habit-jump-cancel">Cancel</button><button type="button" class="primary-button" data-action="habit-jump-confirm">Confirm</button></div>`;
  if (!d.open) d.showModal();
}
function manageSectionsDialog() {
  const d = $('#task-dialog');
  const names = [...new Set(state.habits.map((h) => h.group || 'Every day'))];
  d.innerHTML = `<div class="dialog-head"><h2>Manage sections</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
  <div class="dialog-body">
    ${names.map((name) => `<div class="manage-row"><input class="section-rename-input" value="${esc(name)}" aria-label="Section name"><span class="count">${state.habits.filter((h) => (h.group || 'Every day') === name).length}</span><button type="button" class="soft-button" data-action="habit-section-rename" data-name="${esc(name)}">Save</button><button type="button" class="soft-button danger-text" data-action="habit-section-delete" data-name="${esc(name)}" ${names.length <= 1 ? 'disabled' : ''}>Delete</button></div>`).join('')}
    <p class="settings-copy">Renaming moves every habit in the section.</p>
  </div>
  <div class="dialog-foot"><button type="button" class="soft-button" data-close="task-dialog">Done</button></div>`;
  if (!d.open) d.showModal();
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
const effCalView = () => (window.innerWidth <= 820 ? (ui.calViewMobile || 'list') : ui.calendarView);
const CAL_MOBILE_VIEWS = [['list', 'List'], ['year', 'Year'], ['month', 'Month'], ['week', 'Week'], ['3day', '3 Day'], ['day', 'Day']];
function fmtTime12(t) { if (!t) return ''; const [h, m] = String(t).split(':').map(Number); if (state.settings?.timeFormat === '24h') return `${String(h || 0).padStart(2, '0')}:${String(m || 0).padStart(2, '0')}`; const suffix = h >= 12 ? 'PM' : 'AM'; return `${h % 12 || 12}:${String(m || 0).padStart(2, '0')} ${suffix}`; }
function calPeriodLabelFor(view) {
  const d = parseDay(ui.calendarDate);
  switch (view) {
    case 'year': return String(ui.calendarYear);
    case 'month': return `${monthName(ui.calendarYear, ui.calendarMonth)} ${ui.calendarYear}`;
    case 'day': return d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
    case '3day': return '3 days';
    case 'multiday': return '3 days';
    case 'multiweek': return '2 weeks';
    case 'list': return monthName(d.getFullYear(), d.getMonth());
    default: { const s = startOfWeek(ui.calendarDate); const e = new Date(s); e.setDate(e.getDate() + 6); return `${fmtDay(isoDate(s))} – ${fmtDay(isoDate(e))}`; }
  }
}
function calPeriodLabel() { return calPeriodLabelFor(ui.calendarView); }

function calendarPage() {
  const view = effCalView();
  const isMobile = window.innerWidth <= 820;
  const tgView = view === '3day' ? 'multiday' : view;
  const isTimeGrid = ['week', 'day', 'multiday'].includes(tgView);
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
    <div class="cal-more-menu ${ui.moreMenu || ui.calFilterOpen ? 'open' : ''}">
      <div class="cal-more-label">Lists</div>
      ${state.lists.map((l) => `<label class="cal-more-item"><input type="checkbox" data-action="cal-visibility" data-name="${esc(l.name)}" ${ui.calendarHidden.has(l.name) ? '' : 'checked'}><span class="project-dot" style="background:${esc(l.color)}"></span>${esc(l.name)}</label>`).join('')}
      <button class="cal-more-item" data-action="arrange">${ic('sliders', 15)} Arrange undated</button>
      <button class="cal-more-item" data-action="cal-subscribe">${ic('link', 15)} External calendars</button>
    </div>`;

  const mobileHead = isMobile ? `<div class="cal-mobile-head">
      <span class="cal-m-title">${esc(calPeriodLabelFor(view))}</span>
      <span class="topbar-spacer"></span>
      ${view === 'list' ? `<button class="icon-button" data-action="cal-list-mode" aria-label="Toggle grouped or timeline layout">${ic(state.settings.calendarMobileListMode === 'grouped' ? 'timeline' : 'list', 20)}</button>` : ''}
      ${view === 'week' ? `<button class="icon-button" data-action="cal-week-layout" aria-label="Toggle week layout">${ic(ui.weekLayout === 'blocks' ? 'grid' : 'timeline', 20)}</button>` : ''}
      ${['list', 'day', 'month'].includes(view) ? `<button class="icon-button" data-action="cal-today" aria-label="Go to today">${ic('sun', 20)}</button>` : ''}
      <button class="icon-button ${ui.calSwitcher ? 'active' : ''}" data-action="cal-switcher" aria-label="Calendar view">${ic('grid', 20)}</button>
      <button class="icon-button ${ui.calOverflow ? 'active' : ''}" data-action="cal-overflow" aria-label="More options">${ic('moreV', 20)}</button>
      ${ui.calSwitcher ? calSwitcherPop(view) : ''}
      ${ui.calOverflow ? calOverflowPop() : ''}
    </div>` : '';

  let body;
  if (view === 'year') body = yearView();
  else if (view === 'month') body = monthView();
  else if (view === 'list') body = calListView();
  else if (view === 'week' && ui.weekLayout === 'grid') body = weekGridView();
  else if (view === 'agenda') body = agendaView();
  else if (view === 'multiweek') body = multiWeekView();
  else if (isTimeGrid) body = timeGridView(tgView);
  else body = monthView();

  const calSelectBar = ui.calSelect ? `<div class="select-bar cal-select-bar"><span class="select-count">${ui.sel.size} selected</span><button class="soft-button" data-action="sel-done">${ic('check', 14)} Done</button><button class="soft-button danger-text" data-action="sel-delete">${ic('trash', 14)} Delete</button><button class="soft-button" data-action="cal-select-toggle">Cancel</button></div>` : '';
  const pill = `<div class="cal-pill">${CAL_VIEWS.map(([v, l]) => `<button class="${ui.calendarView === v ? 'active' : ''}" data-action="cal-view" data-value="${v}">${l}</button>`).join('')}</div>`;
  return `${heading}${mobileHead}<div class="cal-body">${body}</div>${calSelectBar}${pill}${ui.arrangeOpen ? arrangeDrawer() : ''}`;
}

function calSwitcherPop(view) {
  const icons = { list: 'list', year: 'calendar', month: 'grid', week: 'timeline', '3day': 'calendar', day: 'clock' };
  return `<div class="sheet-backdrop clear" data-action="cal-switcher-close"></div>
  <div class="menu-pop" role="menu" aria-label="Calendar views">
    ${CAL_MOBILE_VIEWS.map(([v, l]) => `<button class="menu-pop-row ${view === v ? 'active' : ''}" data-action="cal-view-mobile" data-value="${v}">${ic(icons[v] || 'calendar', 18)}<span>${l}</span>${view === v ? `<span class="qa-check">${ic('check', 16)}</span>` : ''}</button>`).join('')}
  </div>`;
}
function calOverflowPop() {
  const row = (action, icon, label) => `<button class="menu-pop-row" data-action="${action}">${ic(icon, 18)}<span>${label}</span></button>`;
  return `<div class="sheet-backdrop clear" data-action="cal-overflow-close"></div>
  <div class="menu-pop" role="menu" aria-label="Calendar options">
    ${row('cal-filter-range', 'filter', 'Filter view range')}
    ${row('cal-options', 'sliders', 'View options')}
    ${row('arrange', 'sort', 'Arrange tasks')}
    ${row('cal-select-toggle', 'check', ui.calSelect ? 'Stop selecting' : 'Select')}
    <div class="menu-pop-sep"></div>
    ${row('ics', 'download', 'Share')}
  </div>`;
}
function calOptionsDialog() {
  const d = $('#task-dialog');
  const row = (key, label) => { const on = state.settings[key] !== false; return `<div class="manage-row"><span class="manage-name">${label}</span><button type="button" class="soft-button ${on ? 'selected' : ''}" data-action="cal-opt-toggle" data-value="${key}" aria-pressed="${on}">${on ? 'On' : 'Off'}</button></div>`; };
  d.innerHTML = `<div class="dialog-head"><h2>Calendar options</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
  <div class="dialog-body">${row('calendarShowCompleted', 'Show completed tasks')}${row('calendarShowHabits', 'Show habits in list view')}<p class="settings-copy">Weeks start on Sunday. List visibility lives under Filter view range.</p></div>
  <div class="dialog-foot"><button type="button" class="soft-button" data-close="task-dialog">Done</button></div>`;
  if (!d.open) d.showModal();
}
function calWeekStrip() {
  const s = startOfWeek(ui.calendarDate);
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(s); d.setDate(d.getDate() + i); return d; });
  return `<div class="cal-strip">
    <button class="icon-button" data-action="cal-strip-prev" aria-label="Previous week">${ic('left', 18)}</button>
    ${days.map((d) => { const iso = isoDate(d); return `<button class="cal-strip-day ${iso === ui.calendarDate ? 'active' : ''} ${iso === today() ? 'today' : ''}" data-action="cal-strip-day" data-date="${iso}"><span>${d.toLocaleDateString(undefined, { weekday: 'narrow' })}</span><b>${d.getDate()}</b></button>`; }).join('')}
    <button class="icon-button" data-action="cal-strip-next" aria-label="Next week">${ic('right', 18)}</button>
  </div>`;
}
function calListView() {
  const iso = ui.calendarDate;
  const mode = state.settings.calendarMobileListMode === 'timeline' ? 'timeline' : 'grouped';
  const showHabits = state.settings.calendarShowHabits !== false && state.settings.habitSettings?.showInToday !== false;
  let items = tasksOn(iso);
  if (state.settings.calendarShowCompleted === false) items = items.filter((t) => !t.done);
  const ext = externalOn(iso);
  const selAttr = (t) => (ui.calSelect ? `data-action="cal-sel-toggle" data-id="${esc(t.id)}"` : `data-action="select" data-id="${esc(t.id)}"`);
  const selCls = (t) => (ui.calSelect && ui.sel.has(t.id) ? ' selected' : '');
  const habitRow = (h) => `<div class="cal-row${h.log?.[iso] ? ' done' : ''}"><button class="cal-row-check ${h.log?.[iso] ? 'on' : ''}" data-action="habit" data-id="${esc(h.id)}" data-date="${iso}" aria-label="Toggle habit check-in">${h.log?.[iso] ? ic('check', 13) : ''}</button><span class="cal-row-title">${esc(h.name)}</span><span class="cal-row-meta">${h.log?.[iso] ? 'Done' : 'Due'}</span></div>`;
  const taskRowCal = (t) => `<div class="cal-row${t.done ? ' done' : ''}${selCls(t)}"><button class="cal-row-check ${t.done ? 'on' : ''}" data-action="toggle" data-id="${esc(t.id)}" aria-label="Toggle done">${t.done ? ic('check', 13) : ''}</button><button class="cal-row-main" ${selAttr(t)}><span class="cal-row-title">${esc(t.title)}</span>${t.time ? `<span class="cal-row-time">${esc(fmtTime12(t.time))}</span>` : ''}</button></div>`;
  let body;
  if (mode === 'grouped') {
    const groups = new Map();
    items.forEach((t) => { if (!groups.has(t.list)) groups.set(t.list, []); groups.get(t.list).push(t); });
    const habitCard = showHabits && state.habits.length ? `<section class="cal-card"><div class="cal-card-head"><span>Habits</span><span class="cal-card-badge">${esc(label(iso))}</span></div>${state.habits.map(habitRow).join('')}</section>` : '';
    const groupCards = [...groups.entries()].map(([name, list]) => `<section class="cal-card"><div class="cal-card-head"><span class="project-dot" style="background:${esc(listColor(name))}"></span><span>${esc(name)}</span></div>${list.map(taskRowCal).join('')}</section>`).join('');
    const extCard = ext.length ? `<section class="cal-card"><div class="cal-card-head"><span>External</span></div>${ext.map((e) => `<div class="cal-row"><span class="cal-row-title">${esc(e.title)}</span><span class="cal-row-meta">${esc(e.start || '')}</span></div>`).join('')}</section>` : '';
    body = (habitCard + groupCards + extCard) || `<div class="empty-state"><strong>Nothing scheduled</strong>Tap + to add something for this day.</div>`;
  } else {
    const timed = items.filter((t) => t.time).sort((a, b) => a.time.localeCompare(b.time));
    const allday = items.filter((t) => !t.time);
    const habitRows = showHabits ? state.habits : [];
    body = `<div class="cal-timeline">
      ${(allday.length || habitRows.length) ? `<div class="cal-tl-allday">${habitRows.map(habitRow).join('')}${allday.map(taskRowCal).join('')}</div>` : ''}
      ${timed.map((t) => `<div class="cal-tl-row${selCls(t)}"><span class="cal-tl-time">${esc(fmtTime12(t.time))}</span><span class="cal-tl-dot" style="background:${esc(listColor(t.list))}"></span><button class="cal-tl-card${t.done ? ' done' : ''}" style="--tint:${esc(listColor(t.list))}" ${selAttr(t)}><span class="cal-row-title">${esc(t.title)}</span>${t.duration ? `<span class="cal-row-meta">${esc(t.duration)}m</span>` : ''}</button></div>`).join('')}
      ${(!items.length && !habitRows.length) ? `<div class="empty-state"><strong>Nothing scheduled</strong>Tap + to add something for this day.</div>` : ''}
    </div>`;
  }
  return `${calWeekStrip()}<div class="cal-list-body">${body}</div>`;
}
function weekGridView() {
  const s = startOfWeek(ui.calendarDate);
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(s); d.setDate(d.getDate() + i); return d; });
  return `<div class="week-grid">${days.map((d) => { const iso = isoDate(d); const items = tasksOn(iso); return `<section class="week-col"><div class="week-col-head ${iso === today() ? 'today' : ''}"><span>${d.toLocaleDateString(undefined, { weekday: 'short' })}</span><b>${d.getDate()}</b></div>${items.map((t) => `<button class="cal-chip compact" style="--tint:${esc(listColor(t.list))}" data-action="select" data-id="${esc(t.id)}"><span class="chip-title">${esc(t.title)}</span>${t.time ? `<span class="chip-time">${esc(fmtTime12(t.time))}</span>` : ''}</button>`).join('')}<button class="month-cell-add" data-action="new-task" data-date="${iso}">${ic('plus', 13)}</button></section>`; }).join('')}</div>`;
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

function timeGridView(view = ui.calendarView) {
  const count = view === 'day' ? 1 : view === 'multiday' ? 3 : 7;
  const start = view === 'week' ? startOfWeek(ui.calendarDate) : parseDay(ui.calendarDate);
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

const COUNTDOWN_PRESETS = {
  celebration: { label: 'Celebration', grad: 'linear-gradient(135deg,#3555c7 0%,#7b5fd6 52%,#e47a9e 100%)', svg: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 260'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0%' stop-color='#3555c7'/><stop offset='55%' stop-color='#7b5fd6'/><stop offset='100%' stop-color='#e47a9e'/></linearGradient></defs><rect width='400' height='260' fill='url(#g)'/><circle cx='95' cy='90' r='44' fill='rgba(255,255,255,0.22)'/><circle cx='280' cy='72' r='54' fill='rgba(255,255,255,0.18)'/><circle cx='185' cy='115' r='36' fill='rgba(255,255,255,0.26)'/><circle cx='330' cy='150' r='26' fill='rgba(255,255,255,0.14)'/><path d='M95 134 C95 170 110 190 104 240 M185 151 C185 182 175 205 180 245 M280 126 C280 170 265 195 272 245' stroke='rgba(255,255,255,0.35)' stroke-width='2' fill='none'/></svg>` },
  horizon: { label: 'Ocean Horizon', grad: 'linear-gradient(160deg,#1d4e89 0%,#3c8dad 55%,#76c7c0 100%)', svg: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 260'><defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0%' stop-color='#1d4e89'/><stop offset='60%' stop-color='#3c8dad'/><stop offset='100%' stop-color='#76c7c0'/></linearGradient></defs><rect width='400' height='260' fill='url(#g)'/><circle cx='290' cy='78' r='34' fill='rgba(255,235,190,0.38)'/><path d='M0 165 Q100 140 210 165 T400 160 L400 260 L0 260 Z' fill='rgba(255,255,255,0.14)'/><path d='M0 195 Q130 172 260 195 T400 192 L400 260 L0 260 Z' fill='rgba(12,35,64,0.22)'/></svg>` },
  midnight: { label: 'Midnight Sky', grad: 'linear-gradient(150deg,#11162b 0%,#232d59 60%,#465bb8 100%)', svg: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 260'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0%' stop-color='#11162b'/><stop offset='60%' stop-color='#232d59'/><stop offset='100%' stop-color='#465bb8'/></linearGradient></defs><rect width='400' height='260' fill='url(#g)'/><circle cx='70' cy='58' r='2' fill='#fff' opacity='.7'/><circle cx='140' cy='40' r='1.5' fill='#fff' opacity='.5'/><circle cx='220' cy='72' r='2.2' fill='#fff' opacity='.8'/><circle cx='315' cy='46' r='2' fill='#fff' opacity='.6'/><circle cx='340' cy='110' r='1.5' fill='#fff' opacity='.5'/><circle cx='300' cy='82' r='28' fill='rgba(220,232,255,0.2)'/></svg>` },
  aurora: { label: 'Mountain Dawn', grad: 'linear-gradient(155deg,#1f4037 0%,#39745f 55%,#77bfa3 100%)', svg: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 260'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0%' stop-color='#1b3b34'/><stop offset='58%' stop-color='#39745f'/><stop offset='100%' stop-color='#77bfa3'/></linearGradient></defs><rect width='400' height='260' fill='url(#g)'/><path d='M0 205 L110 120 L215 190 L300 130 L400 198 L400 260 L0 260 Z' fill='rgba(10,25,22,0.28)'/><path d='M0 225 L145 155 L265 210 L355 165 L400 205 L400 260 L0 260 Z' fill='rgba(10,25,22,0.34)'/></svg>` },
  ember: { label: 'Warm Ember', grad: 'linear-gradient(145deg,#6b3328 0%,#b66b34 58%,#e0a422 100%)', svg: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 260'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0%' stop-color='#5d2a26'/><stop offset='58%' stop-color='#b66b34'/><stop offset='100%' stop-color='#e0a422'/></linearGradient></defs><rect width='400' height='260' fill='url(#g)'/><circle cx='305' cy='90' r='70' fill='rgba(255,220,160,0.2)'/><circle cx='120' cy='210' r='90' fill='rgba(255,190,120,0.14)'/></svg>` }
};
function autoCountdownPresetKey(name = '') {
  const n = String(name).toLowerCase();
  if (/birth|party|year|annivers|wedding|fest|celebrat|graduat/.test(n)) return 'celebration';
  if (/trip|flight|travel|beach|ocean|holiday|vacation|summer/.test(n)) return 'horizon';
  if (/exam|test|study|quiz|deadline|interview|launch/.test(n)) return 'midnight';
  if (/hike|camp|park|mountain|run|marathon|retreat/.test(n)) return 'aurora';
  return 'ember';
}
function countdownArtworkUrl(c) {
  if (c.image) return c.image;
  const key = c.bgPreset === 'none' ? '' : (c.bgPreset && c.bgPreset !== 'auto' ? c.bgPreset : autoCountdownPresetKey(c.name));
  if (!key || !COUNTDOWN_PRESETS[key]) return '';
  return `data:image/svg+xml;utf8,${encodeURIComponent(COUNTDOWN_PRESETS[key].svg).replace(/'/g, '%27')}`;
}

/* Mobile Countdown/Matrix/Settings (Phase 5). Desktop pages below stay untouched. */
function countdownCardMobile(c) {
  const t = countdownText(c);
  const mode = ui.countdownFormat[c.id] || c.display || 'days';
  const unitLabel = mode === 'days' && t.unit ? (t.unit === 'day' ? 'Day Left' : t.unit === 'days ago' ? 'Days Ago' : 'Days Left') : (t.unit || mode);
  const art = countdownArtworkUrl(c);
  return `<article class="countdown-mcard${art ? ' has-photo' : ''}" ${art ? `style="--photo:url('${esc(art)}')"` : ''} data-action="countdown-cycle" data-id="${esc(c.id)}" title="Tap to change the format">
    <span class="countdown-micon">${art ? `<img src="${esc(art)}" alt="">` : ic('clock', 19)}</span>
    <span class="countdown-mmain"><strong>${esc(c.name)}</strong><small>${fmtDay(c.date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</small></span>
    <span class="countdown-mval"><strong>${esc(t.value)}</strong><small>${esc(unitLabel)}</small></span>
    <button class="icon-button countdown-edit" data-action="edit-countdown" data-id="${esc(c.id)}" aria-label="Edit ${esc(c.name)}">${ic('edit', 17)}</button>
  </article>`;
}
function countdownMenuPop() {
  if (!ui.countdownMenu) return '';
  const grouped = !!state.settings.countdownShowGroup;
  return `<div class="menu-pop" role="menu" aria-label="Countdown options">
    <button class="menu-pop-row" data-action="countdown-group-toggle">${ic('grid', 18)}<span>Show Group</span>${grouped ? `<span class="qa-check">${ic('check', 16)}</span>` : ''}</button>
    <button class="menu-pop-row" data-action="countdown-archived-open">${ic('clock', 18)}<span>Archived</span></button>
  </div>`;
}
function countdownsPageMobile() {
  const active = state.countdowns.filter((c) => !c.archivedAt);
  const upcomingSorted = active.filter((c) => c.date >= today()).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const pastSorted = active.filter((c) => c.date < today()).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const sorted = [...upcomingSorted, ...pastSorted];
  let body = '';
  if (state.settings.countdownShowGroup) {
    body = (upcomingSorted.length ? `<div class="countdown-group-label">Upcoming</div>${upcomingSorted.map(countdownCardMobile).join('')}` : '')
      + (pastSorted.length ? `<div class="countdown-group-label">Past</div>${pastSorted.map(countdownCardMobile).join('')}` : '');
  } else {
    body = sorted.map(countdownCardMobile).join('');
  }
  return `<div class="mob-head">
      <span class="mob-head-title">Countdown</span>
      <span class="topbar-spacer"></span>
      <button class="icon-button ${ui.countdownMenu ? 'active' : ''}" data-action="countdown-menu" aria-label="More options">${ic('moreV', 20)}</button>
    </div>${countdownMenuPop()}
    ${body || '<div class="empty-state"><strong>No countdowns yet</strong>Add a date you want to keep in sight.</div>'}`;
}
function countdownArchivedDialog() {
  const d = $('#task-dialog');
  const list = state.countdowns.filter((c) => c.archivedAt).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  d.innerHTML = `<div id="countdown-archived-wrap"><div class="dialog-head"><h2>Archived countdowns</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
  <div class="dialog-body">
    ${list.length ? list.map((c) => `<div class="target-row"><span class="habit-micon">${ic('clock', 17)}</span><span class="habit-set-main"><span class="manage-name">${esc(c.name)}</span><small>${fmtDay(c.date, { month: 'short', day: 'numeric', year: 'numeric' })}</small></span><button type="button" class="soft-button" data-action="countdown-restore" data-id="${esc(c.id)}">Restore</button><button type="button" class="soft-button danger-text" data-action="delete-countdown" data-id="${esc(c.id)}">Delete</button></div>`).join('') : '<div class="empty-state"><strong>Nothing archived</strong>Archived countdowns rest here.</div>'}
  </div>
  <div class="dialog-foot"><button type="button" class="soft-button" data-close="task-dialog">Done</button></div></div>`;
  if (!d.open) d.showModal();
}
function countdownsPage() {
  if (window.innerWidth <= 820) return countdownsPageMobile();
  return `<header class="page-head"><div class="page-head-main"><h1 class="page-title">Countdowns</h1><div class="page-subtitle">Keep the important dates in view.</div></div>
    <div class="page-actions"><button class="primary-button" data-action="new-countdown">${ic('plus', 15)} Add countdown</button></div></header>
    <div class="countdown-grid">${state.countdowns.filter((c) => !c.archivedAt).map((c) => {
    const t = countdownText(c);
    const mode = ui.countdownFormat[c.id] || c.display || 'days';
    const art = countdownArtworkUrl(c);
    return `<article class="countdown-card ${art ? 'has-photo' : ''}" ${art ? `style="--photo:url('${esc(art)}')"` : ''} data-action="countdown-cycle" data-id="${esc(c.id)}" title="Click to change the format">
      ${art ? '<div class="countdown-photo"></div>' : ''}
      <div class="countdown-top"><span class="countdown-icon">${ic('clock', 20)}</span><div style="display:flex;gap:4px;"><button class="countdown-delete" data-action="edit-countdown" data-id="${esc(c.id)}" aria-label="Edit countdown">${ic('edit', 13)}</button><button class="countdown-delete" data-action="delete-countdown" data-id="${esc(c.id)}" aria-label="Delete countdown">${ic('close', 14)}</button></div></div>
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
function matrixMenuPop() {
  if (!ui.matrixMenu) return '';
  const showDone = !!state.settings.matrixShowCompleted;
  const row = (action, icon, labelTxt, checked = false) => `<button class="menu-pop-row" data-action="${action}">${ic(icon, 18)}<span>${labelTxt}</span>${checked ? `<span class="qa-check">${ic('check', 16)}</span>` : ''}</button>`;
  return `<div class="menu-pop" role="menu" aria-label="Matrix options">
    ${row('matrix-edit', 'edit', 'Edit')}
    ${row('matrix-manage', 'sliders', 'Manage View')}
    ${row('matrix-show-completed', 'check', 'Show Completed', showDone)}
  </div>`;
}
function matrixEditDialog() {
  const d = $('#task-dialog');
  const labels = state.settings.matrixLabels && state.settings.matrixLabels.length === 4 ? state.settings.matrixLabels : QUADRANTS.map((q) => q[0]);
  d.innerHTML = `<div class="dialog-head"><h2>Edit quadrants</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
  <div class="dialog-body">
    ${[0, 1, 2, 3].map((i) => `<div class="field"><label for="matrix-q${i}">Quadrant ${['I', 'II', 'III', 'IV'][i]}</label><input id="matrix-q${i}" maxlength="40" value="${esc(labels[i])}"></div>`).join('')}
  </div>
  <div class="dialog-foot"><button type="button" class="soft-button" data-close="task-dialog">Cancel</button><button type="button" class="primary-button" data-action="matrix-labels-save">Save labels</button></div>`;
  if (!d.open) d.showModal();
}
function matrixManageDialog() {
  const d = $('#task-dialog');
  const toggleRow = (key, labelTxt, help) => { const on = !!state.settings[key]; return `<div class="manage-row habit-set-row"><span class="habit-set-main"><span class="manage-name">${labelTxt}</span>${help ? `<small>${help}</small>` : ''}</span><button type="button" class="soft-button ${on ? 'selected' : ''}" data-action="matrix-setting-toggle" data-value="${key}" aria-pressed="${on}">${on ? 'On' : 'Off'}</button></div>`; };
  d.innerHTML = `<div id="matrix-manage-wrap"><div class="dialog-head"><h2>Manage View</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
  <div class="dialog-body">
    ${toggleRow('matrixShowCompleted', 'Show Completed', 'Include finished tasks in their quadrants')}
    ${toggleRow('matrixCompact', 'Compact quadrants', 'Smaller headers so more tasks fit')}
    <p class="settings-copy">Renaming quadrants lives under Edit in the matrix menu.</p>
  </div>
  <div class="dialog-foot"><button type="button" class="soft-button" data-close="task-dialog">Done</button></div></div>`;
  if (!d.open) d.showModal();
}
function matrixPageMobile() {
  const labels = state.settings.matrixLabels && state.settings.matrixLabels.length === 4 ? state.settings.matrixLabels : QUADRANTS.map((q) => q[0]);
  const groups = [[], [], [], []];
  const pool = state.settings.matrixShowCompleted ? liveTasks().filter((t) => t.type !== 'note') : openTasks();
  pool.forEach((t) => { const urgent = t.due && t.due <= today(); const important = t.priority === 'high' || t.priority === 'medium'; groups[important ? (urgent ? 0 : 1) : (urgent ? 2 : 3)].push(t); });
  const numerals = ['I', 'II', 'III', 'IV'];
  return `<div class="mob-head">
      <span class="mob-head-title">Eisenhower Matrix</span>
      <span class="topbar-spacer"></span>
      <button class="icon-button ${ui.matrixMenu ? 'active' : ''}" data-action="matrix-menu" aria-label="More options">${ic('moreV', 20)}</button>
    </div>${matrixMenuPop()}
    <div class="matrix-grid matrix-mobile-grid${state.settings.matrixCompact ? ' compact' : ''}">${groups.map((items, i) => `<section class="matrix-quadrant quadrant-${QUADRANTS[i][1]}">
      <div class="quadrant-head ${QUADRANTS[i][1]}"><span class="quadrant-index">${numerals[i]}</span><h2 class="quadrant-title">${esc(labels[i])}</h2><span class="count">${items.length}</span></div>
      <div class="quadrant-body">${items.length ? items.map((t) => `<div class="matrix-task${t.done ? ' done' : ''}" data-id="${esc(t.id)}">
        <button class="task-check priority-${esc(t.priority || 'none')}" data-action="toggle" data-id="${esc(t.id)}" aria-label="Complete task"><svg class="check-tick" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg></button>
        <button class="matrix-task-title" data-action="select" data-id="${esc(t.id)}">${esc(t.title)}</button>
        <span class="matrix-task-date">${t.due ? esc(label(t.due)) : ''}</span></div>`).join('') : '<div class="matrix-empty">No Tasks</div>'}</div></section>`).join('')}</div>`;
}
function matrixPage() {
  if (window.innerWidth <= 820) return matrixPageMobile();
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
const FOCUS_ORBS = [
  ['lens', 'Liquid Lens'],
  ['orb', 'Glass Orb'],
  ['dial', 'Precision Dial'],
  ['liquid', 'Liquid Fill']
];
function focusRing(seconds, total) {
  const style = state.settings?.focusOrb || 'lens';
  const pct = total ? clamp(1 - seconds / total, 0, 1) : 0;
  const remainPct = Math.round((1 - pct) * 100);
  const timeStr = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  const sub = state.focus.mode === 'Stopwatch' ? 'Elapsed' : 'Remaining';

  if (style === 'orb') {
    return `<div class="focus-orb-wrap orb-style-orb">
      <div class="orb-aura"></div>
      <div class="orb-sphere">
        <div class="timer hero-glass-text" id="timer">${timeStr}</div>
        <div class="timer-label" id="orb-sub">${remainPct}% · ${sub}</div>
      </div>
    </div>`;
  }

  if (style === 'dial') {
    const pt = (r, deg) => { const rad = (deg * Math.PI) / 180; return [150 + r * Math.sin(rad), 150 - r * Math.cos(rad)]; };
    const litCount = Math.round((1 - pct) * 60);
    let ticks = '';
    for (let i = 0; i < 60; i++) {
      const long = i % 5 === 0;
      const [x1, y1] = pt(long ? 122 : 129, i * 6);
      const [x2, y2] = pt(140, i * 6);
      ticks += `<line class="dial-tick${long ? ' long' : ''}${i < litCount ? ' lit' : ''}" data-tick="${i}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
    }
    return `<div class="focus-orb-wrap orb-style-dial">
      <div class="dial-well"></div>
      <svg viewBox="0 0 300 300" aria-hidden="true">${ticks}</svg>
      <div class="dial-core"><div class="timer hero-glass-text" id="timer">${timeStr}</div><div class="timer-label">${sub}</div></div>
    </div>`;
  }

  if (style === 'liquid') {
    const fillPct = state.focus.mode === 'Stopwatch' ? clamp((seconds % 60) / 60 * 100, 12, 92) : clamp((1 - pct) * 100, 4, 96);
    return `<div class="focus-orb-wrap orb-style-liquid">
      <div class="liquid-sphere">
        <div class="liquid-level" id="liquid-level" style="height:${fillPct}%"></div>
        <div class="liquid-gloss"></div>
      </div>
      <div class="focus-ring-inner"><div class="timer" id="timer">${timeStr}</div><div class="timer-label">${sub}</div></div>
    </div>`;
  }

  // Default: 'lens' (Liquid Glass Lens + comet hairline)
  const r = 136, circ = 2 * Math.PI * r;
  const angle = pct * 360 - 90;
  const cx = 150 + r * Math.cos((angle * Math.PI) / 180);
  const cy = 150 + r * Math.sin((angle * Math.PI) / 180);
  return `<div class="focus-ring orb-style-lens">
    <div class="lens-dome"></div>
    <svg viewBox="0 0 300 300" aria-hidden="true">
      <circle class="ring-track" cx="150" cy="150" r="${r}"/>
      <circle class="ring-fill" cx="150" cy="150" r="${r}" stroke-dasharray="${circ}" stroke-dashoffset="${circ * (1 - pct)}"/>
      <circle class="lens-comet" id="focus-comet" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5"/>
    </svg>
    <div class="focus-ring-inner"><div class="timer hero-glass-text" id="timer">${timeStr}</div>
      <div class="timer-label">${sub}</div></div></div>`;
}
function orbPickerHTML() {
  const cur = state.settings?.focusOrb || 'lens';
  return `<div class="orb-picker" role="group" aria-label="Timer style">${FOCUS_ORBS.map(([k, l]) => `<button type="button" class="orb-chip ${cur === k ? 'active' : ''}" data-action="focus-orb" data-value="${k}">${l}</button>`).join('')}</div>`;
}
/* Mobile Focus (Phase 4): tick dial for Stopwatch, timer presets, target dialog, stats. */
const PRESET_ICONS = ['focus', 'check', 'flame', 'sun', 'calendar', 'habit', 'clock', 'note', 'star', 'heart', 'bulb', 'matrix', 'letter'];
const DONUT_COLORS = ['var(--accent)', '#3f9d63', '#b66b34', '#8653a8', '#4f8fb5', '#bc5668', '#c9a24c'];
const activePresets = () => (state.focusPresets || []).filter((p) => !p.archivedAt);
const presetById = (id) => (state.focusPresets || []).find((p) => p.id === id) || null;
function presetIconHTML(p, size = 18) {
  if (!p) return ic('focus', size);
  if (p.icon === 'letter') return `<span class="preset-letter">${esc((p.name || 'F').trim().charAt(0).toUpperCase() || 'F')}</span>`;
  return ic(icons[p.icon] ? p.icon : 'focus', size);
}
function fmtDurMin(mins) {
  const m = Math.max(0, Math.round(Number(mins) || 0));
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
}
function fmtClock12(date) { return fmtTime12(`${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`); }
function haltTimer() {
  stopAmbient();
  state.focus.running = false;
  delete state.focus.endsAt;
  if (ui.timer) clearInterval(ui.timer);
  ui.timer = null;
}
function applyPreset(p) {
  if (!p) return;
  haltTimer();
  const f = state.focus;
  f.mode = p.mode === 'stopwatch' ? 'Stopwatch' : 'Focus';
  f.minutes = clamp(Number(p.durationMinutes) || 25, 1, 480);
  f.seconds = f.minutes * 60;
  f.stopwatchSeconds = 0;
  f.presetId = p.id;
  f.taskId = p.linkedTaskId || null;
  ui.focusMenu = false;
  save(); render();
}
function focusTickDial(seconds) {
  const pt = (r, deg) => { const rad = (deg * Math.PI) / 180; return [150 + r * Math.sin(rad), 150 - r * Math.cos(rad)]; };
  let ticks = '';
  for (let i = 0; i < 60; i++) {
    const long = i % 5 === 0;
    const [x1, y1] = pt(long ? 118 : 128, i * 6);
    const [x2, y2] = pt(140, i * 6);
    ticks += `<line class="tick${long ? ' long' : ''}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
  }
  const hand = (seconds % 60) * 6;
  return `<div class="focus-ring tick-ring"><svg viewBox="0 0 300 300" aria-hidden="true">${ticks}<line id="tick-hand" class="tick-hand" x1="150" y1="150" x2="150" y2="45" transform="rotate(${hand} 150 150)"/></svg>
    <div class="focus-ring-inner"><div class="timer" id="timer">${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}</div>
      <div class="timer-label">Elapsed</div></div></div>`;
}
function focusMenuPop() {
  if (!ui.focusMenu) return '';
  const row = (action, icon, labelTxt) => `<button class="menu-pop-row" data-action="${action}">${ic(icon, 18)}<span>${labelTxt}</span></button>`;
  return `<div class="menu-pop" role="menu" aria-label="Focus options">
    ${row('focus-settings', 'sliders', 'Focus Settings')}
    ${row('focus-add-record', 'plus', 'Add Record')}
    ${row('focus-archived', 'clock', 'Archived')}
  </div>`;
}
function focusPageMobile() {
  const f = state.focus;
  const sw = f.stopwatchSeconds || 0;
  const seconds = f.mode === 'Stopwatch' ? sw : f.seconds;
  const total = f.mode === 'Stopwatch' ? Math.max(sw, 1) : f.minutes * 60;
  const preset = presetById(f.presetId);
  const task = f.taskId ? getTask(f.taskId) : null;
  const targetLabel = task?.title || preset?.name || 'Focus';
  const chips = activePresets();
  return `<div class="mob-head">
      <div class="underline-tabs">
        <button class="${f.mode !== 'Stopwatch' ? 'active' : ''}" data-action="timer-mode" data-mode="Focus">Pomo</button>
        <button class="${f.mode === 'Stopwatch' ? 'active' : ''}" data-action="timer-mode" data-mode="Stopwatch">Stopwatch</button>
      </div>
      <span class="topbar-spacer"></span>
      <button class="icon-button" data-action="focus-page" data-value="stats" aria-label="Focus statistics">${ic('chart', 20)}</button>
      <button class="icon-button" data-action="preset-new" aria-label="Add timer">${ic('plus', 20)}</button>
      <button class="icon-button ${ui.focusMenu ? 'active' : ''}" data-action="focus-menu" aria-label="More options">${ic('moreV', 20)}</button>
    </div>${focusMenuPop()}
    <div class="focus-mobile-stage">
      <button class="focus-target-pill" data-action="focus-target"><span>${esc(targetLabel)}</span>${ic('right', 13)}</button>
      ${chips.length ? `<div class="focus-presets">${chips.map((p) => `<button class="focus-preset-chip ${f.presetId === p.id ? 'active' : ''}" data-action="preset-apply" data-id="${esc(p.id)}">${presetIconHTML(p, 15)}<span>${esc(p.name)}</span></button>`).join('')}</div>` : ''}
      ${f.mode === 'Stopwatch' ? focusTickDial(sw) : focusRing(seconds, total)}
      ${f.mode === 'Stopwatch' ? '' : orbPickerHTML()}
      <div class="timer-controls">
        <button class="primary-button timer-start" data-action="timer-toggle">${f.running ? 'Pause' : 'Start'}</button>
        <button class="soft-button" data-action="timer-reset">${f.running ? 'Stop' : 'Reset'}</button>
      </div>
      ${preset ? `<div class="focus-mobile-meta">${esc(preset.mode === 'stopwatch' ? 'Stopwatch timer' : `${preset.durationMinutes}m Pomo`)}</div>` : ''}
    </div>`;
}
function focusRecordsRange(range, offset) {
  const anchor = parseDay(ui.focusStatsAnchor || today());
  let startIso = today(), endIso = today();
  if (range === 'custom') {
    let from = ui.focusCustomFrom || today(), to = ui.focusCustomTo || today();
    if (from > to) [from, to] = [to, from];
    startIso = from; endIso = to;
  } else if (range === 'day') {
    const d = new Date(anchor); d.setDate(d.getDate() + (offset || 0)); startIso = endIso = isoDate(d);
  } else if (range === 'month') {
    const end = new Date(anchor); end.setDate(end.getDate() + (offset || 0) * 30);
    const st = new Date(end); st.setDate(st.getDate() - 29);
    startIso = isoDate(st); endIso = isoDate(end);
  } else {
    const end = new Date(anchor); end.setDate(end.getDate() + (offset || 0) * 7);
    const st = new Date(end); st.setDate(st.getDate() - 6);
    startIso = isoDate(st); endIso = isoDate(end);
  }
  return { startIso, endIso };
}
function focusStatsPage() {
  const f = state.focus;
  const records = f.records || [];
  const range = ui.focusStatsRange || 'week';
  const offset = ui.focusStatsOffset || 0;
  const { startIso, endIso } = focusRecordsRange(range, offset);
  const rangeLabel = range === 'custom' ? `${fmtDay(startIso)} – ${fmtDay(endIso)}`
    : offset === 0 ? (range === 'day' ? 'Today' : range === 'month' ? 'This Month' : 'This Week')
    : `${fmtDay(startIso)} – ${fmtDay(endIso)}`;
  const dayCount = (iso) => records.filter((r) => (r.at || '').slice(0, 10) === iso && r.mode !== 'Stopwatch').length;
  const dayMins = (iso) => records.filter((r) => (r.at || '').slice(0, 10) === iso).reduce((s, r) => s + (r.minutes || 0), 0);
  const tPomo = dayCount(today()), yPomo = dayCount(plus(-1));
  const tMins = dayMins(today()), yMins = dayMins(plus(-1));
  const deltaTxt = (cur, base, fmt) => { const diff = cur - base; return diff ? `${diff > 0 ? '+' : '-'}${fmt(Math.abs(diff))} vs yesterday` : 'No change vs yesterday'; };
  const totalMins = records.reduce((s, r) => s + (r.minutes || 0), 0);
  const recRows = [...records].sort((a, b) => String(b.at || '').localeCompare(String(a.at || ''))).slice(0, 20).map((r) => {
    const startD = new Date(r.at);
    const endD = new Date(startD.getTime() + (r.minutes || 0) * 60000);
    const preset = r.presetId ? presetById(r.presetId) : null;
    const dateStr = isNaN(startD) ? '' : startD.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    const rangeStr = isNaN(startD) ? '' : `${fmtClock12(startD)} - ${fmtClock12(endD)}`;
    return `<div class="focus-rec-row"><span class="focus-rec-icon">${preset ? presetIconHTML(preset, 17) : ic('focus', 17)}</span><span class="focus-rec-main"><span class="cal-row-title">${esc(r.taskTitle || r.presetName || r.mode || 'Focus')}</span><small>${esc(dateStr)} · ${esc(rangeStr)}</small></span><span class="focus-rec-dur">${fmtDurMin(r.minutes)}</span></div>`;
  }).join('');
  const inRange = records.filter((r) => { const d = (r.at || '').slice(0, 10); return d >= startIso && d <= endIso; });
  const groups = new Map();
  inRange.forEach((r) => {
    const key = r.taskTitle || r.presetName || (r.mode === 'Stopwatch' ? 'Stopwatch' : 'Focus');
    const g = groups.get(key) || { name: key, minutes: 0, count: 0 };
    g.minutes += r.minutes || 0; g.count++;
    groups.set(key, g);
  });
  const groupList = [...groups.values()];
  const ranked = [...groupList].sort((a, b) => (ui.focusRankSort === 'count' ? b.count - a.count || b.minutes - a.minutes : b.minutes - a.minutes || b.count - a.count));
  const rangeMins = groupList.reduce((s, g) => s + g.minutes, 0);
  const CIRC = 2 * Math.PI * 54;
  let acc = 0;
  const segs = groupList.map((g, i) => {
    const len = rangeMins ? (g.minutes / rangeMins) * CIRC : 0;
    const visible = Math.max(len - 1.5, 0);
    const el = `<circle cx="70" cy="70" r="54" fill="none" stroke="${DONUT_COLORS[i % DONUT_COLORS.length]}" stroke-width="16" stroke-dasharray="${visible.toFixed(1)} ${(CIRC - visible).toFixed(1)}" stroke-dashoffset="${(-acc).toFixed(1)}" transform="rotate(-90 70 70)"/>`;
    acc += len;
    return el;
  }).join('');
  const donut = `<div class="donut-wrap"><div class="donut-box"><svg viewBox="0 0 140 140" aria-hidden="true"><circle cx="70" cy="70" r="54" fill="none" stroke="var(--surface-2)" stroke-width="16"/>${segs}</svg><div class="donut-center">${rangeMins ? `${fmtDurMin(rangeMins)}<small>Focus</small>` : 'No Data'}</div></div></div>`;
  const trendOffset = ui.focusTrendOffset || 0;
  const trendEndD = new Date(); trendEndD.setDate(trendEndD.getDate() + trendOffset * 7);
  const trendDays = Array.from({ length: 7 }, (_, i) => { const d = new Date(trendEndD); d.setDate(d.getDate() - (6 - i)); const iso = isoDate(d); return { iso, day: d.toLocaleDateString(undefined, { weekday: 'short' }), mins: dayMins(iso) }; });
  const trendMax = Math.max(1, ...trendDays.map((x) => x.mins));
  const trendLabel = trendOffset === 0 ? 'This Week' : trendOffset === -1 ? 'Last Week' : `${fmtDay(trendDays[0].iso)} – ${fmtDay(trendDays[6].iso)}`;
  const rangeBtn = (v, l) => `<button class="${range === v ? 'active' : ''}" data-action="focus-stats-range" data-value="${v}">${l}</button>`;
  return `<div class="mob-head">
      <button class="icon-button" data-action="focus-sub-close" aria-label="Close focus statistics">${ic('close', 20)}</button>
      <span class="mob-head-title" style="flex:1;text-align:center">Focus Statistics</span>
      <button class="icon-button" data-action="focus-share" aria-label="Download focus statistics">${ic('download', 19)}</button>
    </div>
    <div class="kpi-grid">
      <div class="kpi-card"><div class="kpi-value">${tPomo}</div><div class="kpi-label">Today's Pomo</div><div class="kpi-delta">${deltaTxt(tPomo, yPomo, (n) => String(n))}</div></div>
      <div class="kpi-card"><div class="kpi-value">${fmtDurMin(tMins)}</div><div class="kpi-label">Today's Focus</div><div class="kpi-delta">${deltaTxt(tMins, yMins, fmtDurMin)}</div></div>
      <div class="kpi-card"><div class="kpi-value">${f.sessions || 0}</div><div class="kpi-label">Total Pomo</div><div class="kpi-delta">all time</div></div>
      <div class="kpi-card"><div class="kpi-value">${fmtDurMin(totalMins)}</div><div class="kpi-label">Total Focus Duration</div><div class="kpi-delta">${records.length} records</div></div>
    </div>
    <section class="cal-card">
      <div class="focus-card-head"><strong>Focus Record</strong><button class="icon-button" data-action="focus-add-record" aria-label="Add a focus record">${ic('plus', 19)}</button></div>
      ${recRows || '<div class="empty-state" style="padding:18px 0"><strong>No focus sessions yet</strong>Start a timer, or add a record by hand.</div>'}
    </section>
    <section class="cal-card">
      <div class="focus-card-head"><strong>Details</strong><span style="display:inline-flex;align-items:center;gap:4px"><button class="subtle-icon" data-action="focus-stats-shift" data-value="-1" aria-label="Previous period">${ic('left', 15)}</button><strong style="font-size:13px">${esc(rangeLabel)}</strong><button class="subtle-icon" data-action="focus-stats-shift" data-value="1" aria-label="Next period">${ic('right', 15)}</button></span></div>
      <div style="display:flex;justify-content:center;padding:4px 0 2px"><div class="pill-tabs">${rangeBtn('day', 'Day')}${rangeBtn('week', 'Week')}${rangeBtn('month', 'Month')}${rangeBtn('custom', 'Custom')}</div></div>
      ${range === 'custom' ? `<div class="focus-custom-row"><input type="date" id="fs-from" value="${esc(ui.focusCustomFrom || today())}" aria-label="From date"><input type="date" id="fs-to" value="${esc(ui.focusCustomTo || today())}" aria-label="To date"></div>` : ''}
      ${donut}
      <div class="focus-card-head"><strong>Focus Ranking</strong><button class="soft-button" data-action="focus-rank-sort">${ui.focusRankSort === 'count' ? 'By count' : 'By time'} ${ic('chevron', 13)}</button></div>
      ${ranked.length ? ranked.map((g, i) => `<div class="rank-row"><span class="rank-num">${i + 1}</span><span class="rank-name">${esc(g.name)}</span><span class="rank-meta">${fmtDurMin(g.minutes)} · ${g.count}×</span></div>`).join('') : '<div class="empty-state" style="padding:14px 0">None</div>'}
    </section>
    <section class="cal-card">
      <div class="focus-card-head"><strong>Trends</strong><span style="display:inline-flex;align-items:center;gap:4px"><button class="subtle-icon" data-action="focus-trend-shift" data-value="-1" aria-label="Previous week">${ic('left', 15)}</button><strong style="font-size:13px">${esc(trendLabel)}</strong><button class="subtle-icon" data-action="focus-trend-shift" data-value="1" aria-label="Next week">${ic('right', 15)}</button></span></div>
      <div class="chart-area">${trendDays.map((x, i) => `<div class="chart-col"><span class="chart-val">${x.mins ? fmtDurMin(x.mins) : ''}</span><div class="chart-bar ${i === 6 && trendOffset === 0 ? 'current' : ''}" style="height:${Math.max(x.mins ? 12 : 4, (x.mins / trendMax) * 100)}%"></div><span class="chart-day">${x.day}</span></div>`).join('')}</div>
    </section>`;
}
function presetDialog(item = null, draft = {}) {
  const d = $('#task-dialog');
  const icon = draft.icon || item?.icon || ui.presetIcon || 'focus';
  const mode = draft.mode || item?.mode || ui.presetMode || 'pomo';
  ui.presetIcon = icon; ui.presetMode = mode;
  const name = draft.name ?? item?.name ?? '';
  const linked = draft.linkedTaskId ?? item?.linkedTaskId ?? '';
  const mins = draft.durationMinutes ?? item?.durationMinutes ?? 25;
  const iconCells = PRESET_ICONS.map((icn) => `<button type="button" class="preset-icon-btn ${icon === icn ? 'selected' : ''}" data-action="preset-icon" data-value="${icn}" aria-label="${icn === 'letter' ? 'Letter monogram' : icn}">${icn === 'letter' ? '<span class="preset-letter">A</span>' : ic(icn, 19)}</button>`).join('');
  d.innerHTML = `<form id="preset-form" data-id="${esc(item?.id || '')}">
    <div class="dialog-head"><h2>${item ? 'Edit Timer' : 'Add Timer'}</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
    <div class="dialog-body">
      <div class="field"><label for="preset-name">Name</label><div class="preset-name-row"><input id="preset-name" name="name" maxlength="60" placeholder="Name" value="${esc(name)}"><button type="button" class="icon-button" data-action="preset-link-focus" aria-label="Link a task">${ic('link', 17)}</button></div></div>
      <div class="field"><label for="preset-task">Link to task (optional)</label><select id="preset-task" name="linkedTaskId"><option value="">No task</option>${openTasks().slice(0, 60).map((t) => `<option value="${esc(t.id)}" ${t.id === linked ? 'selected' : ''}>${esc(t.title)}</option>`).join('')}</select></div>
      <div class="field"><label>Icon</label>
        <div class="preset-icon-preview">${presetIconHTML({ icon, name: name || 'Focus' }, 22)}<span>${esc(name || 'Timer')}</span></div>
        <div class="preset-icon-grid">${iconCells}</div>
        <input type="hidden" name="icon" value="${esc(icon)}">
      </div>
      <div class="field"><label>Timer mode</label>
        <div class="preset-mode-row">
          <button type="button" class="preset-mode ${mode === 'pomo' ? 'selected' : ''}" data-action="preset-mode" data-value="pomo">${ic('focus', 16)}<span>Pomo</span></button>
          <button type="button" class="preset-mode ${mode === 'stopwatch' ? 'selected' : ''}" data-action="preset-mode" data-value="stopwatch">${ic('clock', 16)}<span>Stopwatch</span></button>
        </div>
        <input type="hidden" name="mode" value="${mode}">
      </div>
      <div class="field"><label for="preset-minutes">Duration</label><div class="preset-name-row"><input id="preset-minutes" type="number" name="durationMinutes" min="1" max="480" step="1" value="${Number(mins) || 25}" ${mode === 'stopwatch' ? 'disabled' : ''}><span class="preset-min-label">Minutes</span></div></div>
    </div>
    <div class="dialog-foot">${item ? `<button type="button" class="soft-button danger-text" data-action="preset-archive" data-id="${esc(item.id)}">Archive</button>` : ''}<button type="button" class="soft-button" data-close="task-dialog">Cancel</button><button class="primary-button">${item ? 'Save changes' : 'Save timer'}</button></div>
  </form>`;
  if (!d.open) d.showModal();
  $('#preset-name', d)?.focus();
}
function presetDraftFromForm() {
  const form = $('#preset-form');
  if (!form) return {};
  return {
    name: form.querySelector('[name="name"]')?.value || '',
    linkedTaskId: form.querySelector('[name="linkedTaskId"]')?.value || '',
    icon: form.querySelector('[name="icon"]')?.value || ui.presetIcon || 'focus',
    mode: form.querySelector('[name="mode"]')?.value || ui.presetMode || 'pomo',
    durationMinutes: form.querySelector('[name="durationMinutes"]')?.value || 25
  };
}
function focusTargetDialog() {
  const d = $('#task-dialog');
  const f = state.focus;
  const check = `<span class="qa-check">${ic('check', 16)}</span>`;
  const noneActive = !f.taskId && !f.presetId;
  const presetRow = (p) => `<div class="target-row${f.presetId === p.id ? ' active' : ''}"><button type="button" class="target-main" data-action="preset-apply" data-id="${esc(p.id)}"><span class="habit-micon">${presetIconHTML(p, 17)}</span><span class="habit-set-main"><span class="manage-name">${esc(p.name)}</span><small>${p.mode === 'stopwatch' ? 'Stopwatch' : `${p.durationMinutes}m Pomo`}</small></span>${f.presetId === p.id ? check : ''}</button><button type="button" class="soft-button" data-action="preset-edit" data-id="${esc(p.id)}">Edit</button></div>`;
  d.innerHTML = `<div class="dialog-head"><h2>Focus target</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
  <div class="dialog-body">
    <button type="button" class="target-row${noneActive ? ' active' : ''}" data-action="focus-target-none"><span class="habit-micon">${ic('focus', 17)}</span><span class="habit-set-main"><span class="manage-name">No specific task</span><small>Standard timer</small></span>${noneActive ? check : ''}</button>
    ${activePresets().length ? `<div class="settings-title" style="margin-top:14px">Timers</div>${activePresets().map(presetRow).join('')}` : ''}
    <div class="settings-title" style="margin-top:14px">Tasks</div>
    ${openTasks().slice(0, 60).map((t) => `<button type="button" class="target-row${f.taskId === t.id ? ' active' : ''}" data-action="focus-target-task" data-id="${esc(t.id)}"><span class="habit-micon">${ic('check', 17)}</span><span class="habit-set-main"><span class="manage-name">${esc(t.title)}</span><small>${esc(t.list || '')}</small></span>${f.taskId === t.id ? check : ''}</button>`).join('') || '<p class="settings-copy">No open tasks.</p>'}
  </div>
  <div class="dialog-foot"><button type="button" class="soft-button" data-close="task-dialog">Done</button></div>`;
  if (!d.open) d.showModal();
}
function focusSettingsDialog() {
  const d = $('#task-dialog');
  const f = state.focus;
  d.innerHTML = `<div class="dialog-head"><h2>Focus Settings</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
  <div class="dialog-body">
    <div class="field-grid">
      <div class="field"><label for="focus-min">Focus minutes</label><input id="focus-min" type="number" min="5" max="180" value="${f.minutes}"></div>
      <div class="field"><label for="break-min">Short break</label><input id="break-min" type="number" min="1" max="60" value="${f.shortBreak}"></div>
    </div>
    <div class="field"><label for="focus-sound">Ambient sound</label><select id="focus-sound">${[['off', 'Off'], ['rain', 'Rain'], ['noise', 'Brown noise']].map(([v, l]) => `<option value="${v}" ${(f.sound || 'off') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="field"><label>Timer orb style</label>${orbPickerHTML()}</div>
  </div>
  <div class="dialog-foot"><button type="button" class="soft-button" data-close="task-dialog">Cancel</button><button type="button" class="primary-button" data-action="save-timer-settings">Save</button></div>`;
  if (!d.open) d.showModal();
}
function focusAddRecordDialog() {
  const d = $('#task-dialog');
  const now = new Date();
  const timeVal = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  d.innerHTML = `<div class="dialog-head"><h2>Add Record</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
  <div class="dialog-body">
    <div class="field-grid">
      <div class="field"><label for="manual-min">Minutes</label><input id="manual-min" type="number" min="1" max="1440" value="25"></div>
      <div class="field"><label for="manual-date">Date</label><input id="manual-date" type="date" value="${today()}"></div>
    </div>
    <div class="field-grid">
      <div class="field"><label for="manual-time">Start time</label><input id="manual-time" type="time" value="${timeVal}"></div>
      <div class="field"><label for="manual-task">Task (optional)</label><select id="manual-task"><option value="">No specific task</option>${openTasks().slice(0, 60).map((t) => `<option value="${esc(t.id)}">${esc(t.title)}</option>`).join('')}</select></div>
    </div>
  </div>
  <div class="dialog-foot"><button type="button" class="soft-button" data-close="task-dialog">Cancel</button><button type="button" class="primary-button" data-action="focus-add-record-save">Save record</button></div>`;
  if (!d.open) d.showModal();
}
function focusArchivedDialog() {
  const d = $('#task-dialog');
  const list = (state.focusPresets || []).filter((p) => p.archivedAt);
  d.innerHTML = `<div class="dialog-head"><h2>Archived timers</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
  <div class="dialog-body">
    ${list.length ? list.map((p) => `<div class="target-row"><span class="habit-micon">${presetIconHTML(p, 17)}</span><span class="habit-set-main"><span class="manage-name">${esc(p.name)}</span><small>${p.mode === 'stopwatch' ? 'Stopwatch' : `${p.durationMinutes}m Pomo`}</small></span><button type="button" class="soft-button" data-action="preset-edit" data-id="${esc(p.id)}">Edit</button><button type="button" class="soft-button" data-action="preset-restore" data-id="${esc(p.id)}">Restore</button></div>`).join('') : '<div class="empty-state"><strong>Nothing archived</strong>Archived timers rest here.</div>'}
  </div>
  <div class="dialog-foot"><button type="button" class="soft-button" data-close="task-dialog">Done</button></div>`;
  if (!d.open) d.showModal();
}
function focusPage() {
  if (window.innerWidth <= 820) return ui.focusPage === 'stats' ? focusStatsPage() : focusPageMobile();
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
        ${f.mode === 'Stopwatch' ? '' : orbPickerHTML()}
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

/* Mobile Settings (Phase 5): grouped cards wiring into the desktop settings actions/dialogs. */
function setRowMobile(action, icon, labelTxt, sub, attrs = '') {
  return `<button class="habit-set-rowline" data-action="${action}" ${attrs}><span class="habit-micon">${ic(icons[icon] ? icon : 'settings', 18)}</span><span class="habit-set-main"><span class="manage-name">${labelTxt}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${ic('right', 16)}</button>`;
}
function settingsPageMobile() {
  const s = state.settings;
  const tfLabel = s.timeFormat === '24h' ? '24-hour' : '12-hour';
  const defaultListLabel = defaultListName() || 'First list';
  return `<section class="cal-card set-account-card">
      <button class="habit-set-rowline" data-action="open-widgets"><span class="org-avatar style-${esc(state.settings?.brandLogo || 'filled')}">${daymarkLogoSVG(20)}</span><span class="habit-set-main"><span class="manage-name">Daymark</span><small>${liveTasks().length} tasks · ${state.lists.length} lists · ${state.habits.length} habits</small></span>${ic('right', 16)}</button>
    </section>
    <section class="cal-card set-card">
      ${setRowMobile('tab-edit-open', 'grid', 'Tab Bar', 'Choose pinned modules in the bottom bar')}
    </section>
    <section class="cal-card set-card">
      ${setRowMobile('setting-appearance', 'sun', 'Appearance', `${state.appearance === 'dark' ? 'Dark' : 'Light'} · ${state.accent} accent`)}
      ${setRowMobile('setting-datetime', 'calendar', 'Date &amp; Time', `${tfLabel} times`)}
      ${setRowMobile('setting-sounds', 'bell', 'Sounds &amp; Notifications', `${state.focus.sound && state.focus.sound !== 'off' ? state.focus.sound : 'Ambient off'} · ${remindersEnabled() ? 'reminders on' : 'reminders off'}`)}
      ${setRowMobile('open-widgets', 'widgets', 'Widgets', 'Android home-screen widgets')}
      ${setRowMobile('setting-general', 'sliders', 'General', `Default list: ${defaultListLabel}`)}
    </section>
    <section class="cal-card set-card">
      ${setRowMobile('setting-sync', 'link', 'Private Sync', window.DaymarkCloud?.hasPassword() ? 'Connected' : 'Local only')}
      ${setRowMobile('setting-calendars', 'calendar', 'External Calendars', `${state.externalCalendars.length} subscribed`)}
      ${setRowMobile('export', 'download', 'Export Backup', 'Download a JSON backup')}
      ${setRowMobile('import', 'upload', 'Import Backup', 'Restore from a backup file')}
      ${setRowMobile('ics', 'note', 'Export Calendar (.ics)', 'Tasks as a calendar file')}
    </section>
    <section class="cal-card set-card">
      ${setRowMobile('setting-about', 'star', 'About Daymark', 'A calm local-first workspace')}
    </section>
    <input type="file" id="import-file" accept="application/json" hidden>`;
}
const BG_PRESETS = [
  ['adaptive', 'Adaptive'],
  ['mesh', 'Aura Mesh'],
  ['dawn', 'Dawn Warmth'],
  ['nebula', 'Midnight Nebula'],
  ['sage', 'Aurora Sage'],
  ['flat', 'Minimal Flat'],
  ['custom', 'Custom']
];
const BRAND_STYLES = [
  ['filled', 'Filled'],
  ['midnight', 'Midnight'],
  ['light', 'Soft'],
  ['outline', 'Outline']
];
function ambientVars() {
  const s = state.settings || {};
  const style = s.bgStyle || 'adaptive';
  const op = ((Number(s.bgIntensity) ?? 55) / 100);
  const accentMap = { blue: ['#5b74e8', '#33b394'], plum: ['#9c65c9', '#5a7ce8'], green: ['#398e6e', '#5a7ce8'], amber: ['#c97b36', '#e0a422'] };
  let [c1, c2] = accentMap[state.accent] || accentMap.blue;
  if (style === 'dawn') [c1, c2] = ['#e08955', '#e4687a'];
  else if (style === 'nebula') [c1, c2] = ['#4c62d6', '#8653a8'];
  else if (style === 'sage') [c1, c2] = ['#33b394', '#4f8fb5'];
  else if (style === 'custom') [c1, c2] = [s.bgColor1 || '#465bb8', s.bgColor2 || '#33b394'];
  else if (style === 'adaptive') {
    if (ui.module === 'focus' && state.focus.running) [c1, c2] = ['#465bb8', '#33b394'];
    else if (ui.module === 'tasks' && ui.view === 'list' && ui.list) { const lc = listColor(ui.list); [c1, c2] = [lc, c2]; }
  }
  return { c1, c2, op: style === 'flat' ? 0 : op };
}
function appearanceControlsHTML() {
  const s = state.settings || {};
  const bgStyle = s.bgStyle || 'adaptive';
  const brand = s.brandLogo || 'filled';
  const orb = s.focusOrb || 'lens';
  const intensity = Number(s.bgIntensity) ?? 55;
  return `<div class="settings-title">Theme</div>
    <div class="appearance-options" style="margin-bottom:14px"><button type="button" class="soft-button ${state.appearance === 'light' ? 'selected' : ''}" data-action="appearance" data-value="light">Light</button><button type="button" class="soft-button ${state.appearance === 'dark' ? 'selected' : ''}" data-action="appearance" data-value="dark">Dark</button></div>
    <div class="settings-title">Accent color</div>
    <div class="theme-row" style="margin-bottom:14px">${[['blue', '#465bb8'], ['plum', '#8653a8'], ['green', '#39745f'], ['amber', '#975923']].map(([n, c]) => `<button type="button" title="${n}" aria-label="${n} accent" class="theme-swatch ${state.accent === n ? 'selected' : ''}" style="background:${c}" data-action="accent" data-value="${n}"></button>`).join('')}</div>
    <div class="settings-title">Brand mark style</div>
    <div class="orb-picker" style="margin-bottom:14px">${BRAND_STYLES.map(([k, l]) => `<button type="button" class="orb-chip ${brand === k ? 'active' : ''}" data-action="brand-logo" data-value="${k}">${l}</button>`).join('')}</div>
    <div class="settings-title">Focus timer orb</div>
    <div class="orb-picker" style="margin-bottom:14px">${FOCUS_ORBS.map(([k, l]) => `<button type="button" class="orb-chip ${orb === k ? 'active' : ''}" data-action="focus-orb" data-value="${k}">${l}</button>`).join('')}</div>
    <div class="settings-title">Background gradient</div>
    <div class="orb-picker" style="margin-bottom:10px">${BG_PRESETS.map(([k, l]) => `<button type="button" class="orb-chip ${bgStyle === k ? 'active' : ''}" data-action="bg-style" data-value="${k}">${l}</button>`).join('')}</div>
    ${bgStyle === 'custom' ? `<div class="bg-custom-row"><label class="bg-color-pick"><span>Color 1</span><input type="color" id="bg-c1" value="${esc(s.bgColor1 || '#465bb8')}"></label><label class="bg-color-pick"><span>Color 2</span><input type="color" id="bg-c2" value="${esc(s.bgColor2 || '#33b394')}"></label></div>` : ''}
    ${bgStyle === 'flat' ? '' : `<label class="bg-intensity-row"><span>Glow intensity</span><input type="range" id="bg-intensity" min="0" max="100" value="${intensity}"><strong id="bg-int-val">${intensity}%</strong></label>`}`;
}
function appearanceDialog() {
  const d = $('#task-dialog');
  d.innerHTML = `<div id="appearance-dialog-wrap"><div class="dialog-head"><h2>Appearance</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
  <div class="dialog-body">${appearanceControlsHTML()}</div>
  <div class="dialog-foot"><button type="button" class="soft-button" data-close="task-dialog">Done</button></div></div>`;
  if (!d.open) d.showModal();
}
function dateTimeDialog() {
  const d = $('#task-dialog');
  const tf = state.settings.timeFormat || '12h';
  d.innerHTML = `<div id="datetime-dialog-wrap"><div class="dialog-head"><h2>Date &amp; Time</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
  <div class="dialog-body">
    <div class="settings-title">Time format</div>
    <div class="appearance-options"><button type="button" class="soft-button ${tf === '12h' ? 'selected' : ''}" data-action="time-format" data-value="12h">12-hour</button><button type="button" class="soft-button ${tf === '24h' ? 'selected' : ''}" data-action="time-format" data-value="24h">24-hour</button></div>
    <p class="settings-copy" style="margin-top:12px">Times in lists, calendar, and focus records follow this setting.</p>
  </div>
  <div class="dialog-foot"><button type="button" class="soft-button" data-close="task-dialog">Done</button></div></div>`;
  if (!d.open) d.showModal();
}
function soundsDialog() {
  const d = $('#task-dialog');
  const f = state.focus;
  const remindersOn = 'Notification' in window && Notification.permission === 'granted' && remindersEnabled();
  d.innerHTML = `<div class="dialog-head"><h2>Sounds &amp; Notifications</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
  <div class="dialog-body">
    <div class="settings-title">Reminders</div>
    <p class="settings-copy">Allow notifications for task and focus reminders.</p>
    <button type="button" class="soft-button" data-action="notifications">${remindersOn ? 'Disable reminders' : 'Enable reminders'}</button>
    <div class="settings-title" style="margin-top:16px">Focus timer</div>
    <div class="field-grid">
      <div class="field"><label for="focus-min">Focus minutes</label><input id="focus-min" type="number" min="5" max="180" value="${f.minutes}"></div>
      <div class="field"><label for="break-min">Short break</label><input id="break-min" type="number" min="1" max="60" value="${f.shortBreak}"></div>
    </div>
    <div class="field"><label for="focus-sound">Ambient sound</label><select id="focus-sound">${[['off', 'Off'], ['rain', 'Rain'], ['noise', 'Brown noise']].map(([v, l]) => `<option value="${v}" ${(f.sound || 'off') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="field"><label>Timer orb style</label>${orbPickerHTML()}</div>
  </div>
  <div class="dialog-foot"><button type="button" class="soft-button" data-close="task-dialog">Cancel</button><button type="button" class="primary-button" data-action="save-timer-settings">Save timer settings</button></div>`;
  if (!d.open) d.showModal();
}
function generalDialog() {
  const d = $('#task-dialog');
  const f = state.focus;
  d.innerHTML = `<div class="dialog-head"><h2>General</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
  <div class="dialog-body">
    <div class="field"><label for="general-default-list">Default list for new tasks</label><select id="general-default-list"><option value="">First list</option>${state.lists.map((l) => `<option value="${esc(l.name)}" ${state.settings.defaultList === l.name ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></div>
    <p class="settings-copy">Quick-add on phones starts in this list unless you pick another.</p>
    <div class="field-grid">
      <div class="field"><label for="focus-min">Focus minutes</label><input id="focus-min" type="number" min="5" max="180" value="${f.minutes}"></div>
      <div class="field"><label for="break-min">Short break</label><input id="break-min" type="number" min="1" max="60" value="${f.shortBreak}"></div>
    </div>
  </div>
  <div class="dialog-foot"><button type="button" class="soft-button" data-close="task-dialog">Cancel</button><button type="button" class="primary-button" data-action="save-timer-settings">Save timer settings</button></div>`;
  if (!d.open) d.showModal();
}
function syncDialog() {
  const d = $('#task-dialog');
  const m = syncMeta();
  const statusTxt = syncStatusLabel();
  d.innerHTML = `<div id="sync-dialog-wrap"><form id="sync-form"><div class="dialog-head"><h2>Private Sync</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
  <div class="dialog-body">
    <p class="settings-copy">No account or sign-in screen. Use the long private sync password configured once in Supabase SQL Editor.</p>
    <div class="field"><label for="sync-password">Sync password</label><input id="sync-password" type="password" autocapitalize="none" spellcheck="false" autocomplete="off" placeholder="Enter your private sync password"></div>
    <div class="settings-actions"><button class="primary-button">${window.DaymarkCloud?.hasPassword() ? 'Sync now' : 'Connect and sync'}</button><button class="soft-button" type="button" data-action="sync-retry">Retry</button><button class="soft-button" type="button" data-action="sync-disconnect">Disconnect</button><span class="greeting-chip">${esc(statusTxt)}</span></div>
    <p class="settings-copy">${esc(m.lastSync ? `Last synced ${new Date(m.lastSync).toLocaleString()}` : 'When offline, changes remain saved on this device.')}${m.revision ? ` · rev ${m.revision}` : ''}</p>
    ${m.lastError ? `<p class="settings-copy danger-text">${esc(m.lastError)}</p>` : ''}
  </div></form></div>`;
  if (!d.open) d.showModal();
}
function calendarsDialog() {
  const d = $('#task-dialog');
  d.innerHTML = `<div id="calendars-dialog-wrap"><div class="dialog-head"><h2>External Calendars</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
  <div class="dialog-body">
    <p class="settings-copy">Subscribe to an .ics feed to overlay its events on your calendar.</p>
    ${state.externalCalendars.map((c) => `<div class="external-row"><span>${esc(c.name)}</span><button type="button" class="soft-button danger-text" data-action="cal-remove" data-id="${esc(c.id)}">Remove</button></div>`).join('') || '<p class="settings-copy">No external calendars yet.</p>'}
    <button type="button" class="soft-button" data-action="cal-subscribe">${ic('link', 14)} Add calendar</button>
  </div>
  <div class="dialog-foot"><button type="button" class="soft-button" data-close="task-dialog">Done</button></div></div>`;
  if (!d.open) d.showModal();
}
function settingsPage() {
  if (window.innerWidth <= 820) return settingsPageMobile();
  const connected = window.DaymarkCloud?.hasPassword();
  const lastSync = localStorage.getItem('daymark-last-sync');
  const remindersOn = 'Notification' in window && Notification.permission === 'granted' && remindersEnabled();
  return `<header class="page-head"><div class="page-head-main"><h1 class="page-title">Settings</h1><div class="page-subtitle">Make Daymark feel like yours.</div></div></header>
    <div class="day-layout">
      <section class="content-panel">
        <div class="settings-group mobile-only-settings"><div class="settings-title">Tab Bar</div><p class="settings-copy">On phones, choose up to 4 modules to pin in the bottom bar. The rest sit under More.</p>
          <button class="soft-button" data-action="tab-edit-open">${ic('grid', 14)} Customize tab bar</button></div>
        <div class="settings-group"><div class="settings-title">Appearance &amp; Liquid Glass</div><p class="settings-copy">Customize theme, accent, brand mark, timer orb, and ambient background gradients.</p>
          ${appearanceControlsHTML()}</div>
        <div class="settings-group"><div class="settings-title">Focus timer</div><p class="settings-copy">Choose a gentle rhythm for your focus sessions.</p>
          <div class="field-grid"><div class="field"><label for="focus-min">Focus minutes</label><input id="focus-min" type="number" min="5" max="180" value="${state.focus.minutes}"></div><div class="field"><label for="break-min">Short break</label><input id="break-min" type="number" min="1" max="60" value="${state.focus.shortBreak}"></div></div>
          <button class="soft-button" data-action="save-timer-settings">Save timer settings</button></div>
        <div class="settings-group"><div class="settings-title">External calendars</div><p class="settings-copy">Subscribe to an .ics feed to overlay its events on your calendar.</p>
          ${state.externalCalendars.map((c) => `<div class="external-row"><span>${esc(c.name)}</span><button class="soft-button danger-text" data-action="cal-remove" data-id="${esc(c.id)}">Remove</button></div>`).join('')}
          <button class="soft-button" data-action="cal-subscribe">${ic('link', 14)} Add calendar</button></div>
        <div class="settings-group"><div class="settings-title">Private sync</div><p class="settings-copy">No account or sign-in screen. Use the long private sync password configured once in Supabase SQL Editor.</p>
          <form id="sync-form"><div class="field"><label for="sync-password">Sync password</label><input id="sync-password" type="password" autocapitalize="none" spellcheck="false" autocomplete="off" placeholder="Enter your private sync password"></div>
            <div class="settings-actions"><button class="primary-button">${connected ? 'Sync now' : 'Connect and sync'}</button><button class="soft-button" type="button" data-action="sync-retry">Retry</button><button class="soft-button" type="button" data-action="sync-disconnect">Disconnect</button><span class="greeting-chip">${esc(syncStatusLabel())}</span></div></form>
          <p class="settings-copy">${esc(lastSync ? `Last synced ${new Date(lastSync).toLocaleString()}` : 'When offline, changes remain saved on this device.')}${syncMeta().revision ? ` · rev ${syncMeta().revision}` : ''}</p>
          ${syncMeta().lastError ? `<p class="settings-copy danger-text">${esc(syncMeta().lastError)}</p>` : ''}</div>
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

let lastViewKey = '';
function focusCapsule() {
  const f = state.focus;
  if (ui.module === 'focus') return '';
  const activeMidSession = f.running || (f.mode === 'Stopwatch' ? (f.stopwatchSeconds || 0) > 0 : (f.seconds > 0 && f.seconds < f.minutes * 60));
  if (!activeMidSession) return '';
  const secs = f.mode === 'Stopwatch' ? (f.stopwatchSeconds || 0) : f.seconds;
  const timeStr = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
  const labelTxt = (f.taskId && getTask(f.taskId)?.title) || presetById(f.presetId)?.name || f.mode || 'Focus';
  return `<div class="focus-capsule ${f.running ? 'running' : ''}" role="region" aria-label="Active focus timer">
    <button type="button" class="capsule-main" data-action="capsule-open">
      <span class="capsule-dot"></span>
      <span class="capsule-title">${esc(labelTxt)}</span>
      <span class="capsule-time" id="capsule-time">${timeStr}</span>
    </button>
    <button type="button" class="capsule-btn" data-action="timer-toggle">${f.running ? 'Pause' : 'Resume'}</button>
  </div>`;
}

function render() {
  document.body.dataset.module = ui.module;
  document.body.dataset.appearance = state.appearance || 'light';
  document.body.dataset.accent = state.accent || 'blue';
  const amb = ambientVars();
  document.body.style?.setProperty('--ambient-1', amb.c1);
  document.body.style?.setProperty('--ambient-2', amb.c2);
  document.body.style?.setProperty('--ambient-op', String(amb.op));
  try { window.DaymarkBridge?.setAppearance(state.appearance || 'light'); } catch {}
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.content = state.appearance === 'dark' ? '#0d0f14' : '#f5f6fa';

  const viewKey = `${ui.module}:${ui.view}:${ui.list || ''}:${ui.tag || ''}`;
  const viewChanged = viewKey !== lastViewKey;
  lastViewKey = viewKey;

  const showOrganizer = ui.module === 'tasks';
  const showDetail = ui.module === 'tasks' || ui.module === 'habits';
  const detailOpen = ui.module === 'tasks' ? !!ui.selected : !!ui.habitSelected;
  const topLeft = ui.module === 'tasks'
    ? `<button class="icon-button mobile-menu" data-action="menu" aria-label="Open navigation">${ic('menu', 22)}</button>`
    : (ui.module === 'settings' || ui.module === 'widgets')
      ? `<button class="icon-button" data-module="${ui.module === 'widgets' ? 'settings' : 'tasks'}" aria-label="Back">${ic('arrowLeft', 21)}</button>`
      : '<span class="topbar-left-spacer"></span>';
  const topTitle = ui.module === 'tasks' ? esc(viewTitle()[0]) : '';
  const shell = `<div class="ambient-canvas" aria-hidden="true"></div><div class="app-shell ${showOrganizer ? 'with-organizer' : ''} ${showDetail ? 'with-detail' : ''} ${detailOpen ? 'detail-open' : ''}">
    ${rail()}
    ${organizer()}
    <main class="main-area">
      <header class="topbar">
        ${topLeft}
        <span class="topbar-title">${topTitle}</span>
        <span class="topbar-spacer"></span>
        <button class="icon-button" data-action="search" aria-label="Search">${ic('search', 20)}</button>
        ${ui.module === 'tasks' ? `<button class="icon-button" data-action="plan-day" aria-label="Plan your day">${ic('bulb', 20)}</button><button class="icon-button ${ui.tasksMenu ? 'active' : ''}" data-action="tasks-menu" aria-label="More options">${ic('moreV', 20)}</button>` : ''}
      </header>
      ${ui.module === 'tasks' ? tasksMenuPop() : ''}
      ${focusCapsule()}
      <div class="content-wrap ${viewChanged ? 'view-enter' : ''}">${(PAGE_MAP[ui.module] || tasksPage)()}</div>
    </main>
    ${showDetail ? `<aside class="detail-column" aria-label="Detail editor">${detailPanel()}</aside>` : ''}
  </div>${mobileNav()}${quickAddSheet()}${tabEditSheet()}${searchPalette()}`;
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

function tasksMenuPop() {
  if (!ui.tasksMenu) return '';
  const showMode = ui.view === 'list' && getList(ui.list);
  const row = (action, icon, label) => `<button class="menu-pop-row" data-action="${action}">${ic(icon, 18)}<span>${label}</span></button>`;
  return `<div class="sheet-backdrop clear" data-action="tasks-menu-close"></div>
  <div class="menu-pop tasks-menu-pop" role="menu" aria-label="Tasks options">
    ${row('plan-day', 'bulb', 'Plan your day')}
    ${row('sort', 'sort', `Sort by ${esc(ui.sort)}`)}
    ${row('filter-menu', 'filter', ui.filter ? 'Filter • active' : 'Filter')}
    ${ui.selecting ? row('sel-done', 'check', 'Done selecting') : row('select-mode', 'check', 'Select')}
    ${showMode ? `<div class="menu-pop-sep"></div><div class="menu-pop-label">View</div>
    ${[['list', 'list', 'List'], ['board', 'board', 'Board'], ['timeline', 'timeline', 'Timeline']].map(([m, i, l]) => `<button class="menu-pop-row ${ui.listMode === m ? 'active' : ''}" data-action="list-mode" data-value="${m}">${ic(i, 18)}<span>${l}</span>${ui.listMode === m ? `<span class="qa-check">${ic('check', 16)}</span>` : ''}</button>`).join('')}` : ''}
  </div>`;
}

const MOBILE_CANDIDATES = [
  ['tasks', 'checkbox', 'Tasks'], ['calendar', 'calendar', 'Calendar'], ['focus', 'focus', 'Focus'],
  ['habits', 'habit', 'Habits'], ['countdowns', 'clock', 'Countdowns'], ['matrix', 'matrix', 'Matrix'],
  ['notes', 'note', 'Notes'], ['statistics', 'chart', 'Statistics']
];
const mobilePinned = () => {
  const valid = (state.settings?.mobileBottomTabs || []).filter((m) => MOBILE_CANDIDATES.some((c) => c[0] === m));
  return (valid.length ? valid : ['tasks', 'matrix', 'habits', 'focus']).slice(0, 4);
};
function fabConfig() {
  switch (ui.module) {
    case 'tasks': return { action: 'quick-add', label: 'Add a new task' };
    case 'calendar': return { action: 'new-task', attrs: `data-date="${esc(ui.calendarDate)}"`, label: 'Add a new task' };
    case 'matrix': return { action: 'quick-add', label: 'Add a new task' };
    case 'countdowns': return { action: 'new-countdown', label: 'Add a countdown' };
    case 'habits':
      if (ui.habitPage === 'stats') return { action: 'habit-date-jump', icon: 'calendar', label: 'Jump to date' };
      if (ui.habitPage === 'settings') return null;
      return { action: 'new-habit', label: 'Add a habit' };
    case 'focus': return null;
    default: return null;
  }
}
function mobileNav() {
  if (ui.quickAdd || ui.module === 'settings' || ui.module === 'widgets') return '';
  if (ui.module === 'focus' && ui.focusPage === 'stats') return '';
  if (ui.module === 'habits' && ui.habitPage && ui.habitPage !== 'main') { const f = fabConfig(); return f ? `<button class="mobile-fab" data-action="${f.action}" ${f.attrs || ''} aria-label="${f.label}">${ic(f.icon || 'plus', 26)}</button>` : ''; }
  const pinned = mobilePinned();
  const byId = Object.fromEntries(MOBILE_CANDIDATES.map((c) => [c[0], c]));
  const inMore = !pinned.includes(ui.module);
  const fab = fabConfig();
  const overflowMods = MOBILE_CANDIDATES.filter((c) => !pinned.includes(c[0]));
  return `<nav class="mobile-nav" aria-label="Main navigation">
    ${pinned.map((m) => { const c = byId[m]; return c ? `<button aria-label="${c[2]}" title="${c[2]}" class="${ui.module === m ? 'active' : ''}" data-module="${m}">${ic(c[1], 24)}</button>` : ''; }).join('')}
    <button class="mobile-more ${ui.mobileMore || inMore ? 'active' : ''}" data-action="mobile-more" aria-label="More">${ic('more', 24)}</button></nav>
    ${ui.mobileMore ? `<div class="sheet-backdrop" data-action="mobile-more"></div>
    <div class="more-sheet" role="dialog" aria-label="More">
      <div class="more-sheet-head"><span>More</span><button class="text-button" data-action="tab-edit-open">Edit</button></div>
      <div class="more-sheet-grid">
        ${overflowMods.map((c) => `<button class="${ui.module === c[0] ? 'active' : ''}" data-module="${c[0]}">${ic(c[1], 24)}<span>${c[2]}</span></button>`).join('')}
        <button class="${ui.module === 'settings' ? 'active' : ''}" data-module="settings">${ic('settings', 24)}<span>Settings</span></button>
      </div></div>` : ''}
    ${fab ? `<button class="mobile-fab" data-action="${fab.action}" ${fab.attrs || ''} aria-label="${fab.label}">${ic(fab.icon || 'plus', 26)}</button>` : ''}`;
}

function tabEditSheet() {
  if (!ui.tabEdit) return '';
  const pinned = mobilePinned();
  return `<div class="sheet-backdrop" data-action="tab-edit-close"></div>
  <section class="tab-edit" role="dialog" aria-label="Tab bar">
    <div class="more-sheet-head"><span>Tab Bar</span><button class="text-button" data-action="tab-edit-close">Done</button></div>
    <p class="tab-edit-copy">Choose up to 4 modules to pin. Everything else lives under More.</p>
    ${MOBILE_CANDIDATES.map((c) => {
      const i = pinned.indexOf(c[0]);
      return `<div class="tab-edit-row">
        <span class="tab-edit-icon">${ic(c[1], 20)}</span><span class="tab-edit-name">${c[2]}</span>
        ${i >= 0 ? `<span class="tab-edit-badge">Slot ${i + 1}</span><button class="soft-button" data-action="tab-unpin" data-value="${c[0]}">Remove</button>` : `<button class="soft-button" data-action="tab-pin" data-value="${c[0]}" ${pinned.length >= 4 ? 'disabled' : ''}>Pin</button>`}
      </div>`;
    }).join('')}
  </section>`;
}

/* Keyboard-docked quick-add sheet (mobile Tasks FAB). State lives in ui.quickAdd so
   popovers can re-render without losing typed text. */
const QA_PRIORITY = [['high', 'High', '#e4687a'], ['medium', 'Medium', '#e0a422'], ['low', 'Low', '#5a7ce8'], ['', 'None', '#33b394']];
const QA_TEMPLATES = [
  ['Meeting', 'medium', 30, 'Meeting'],
  ['Study session', 'medium', 50, 'Study'],
  ['Errand', 'low', 20, 'Errand'],
  ['Deep work', 'high', 45, 'Focus']
];
function syncKeyboardOffset() {
  const vv = window.visualViewport;
  if (!vv) return;
  const offset = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
  document.documentElement.style.setProperty('--kb-offset', `${offset}px`);
}
if (typeof window !== 'undefined' && window.visualViewport) {
  window.visualViewport.addEventListener('resize', syncKeyboardOffset);
  window.visualViewport.addEventListener('scroll', syncKeyboardOffset);
}

function openQuickAdd(preset = {}) {
  ui.quickAdd = { title: '', description: '', due: preset.due || '', time: preset.time || '', priority: '', tags: [], list: preset.list || defaultListName() || ui.list || state.lists[0]?.name || 'Personal', sectionId: preset.sectionId || null, type: 'task', image: '' };
  ui.qaMenu = null; ui.mobileMore = false; ui.tasksMenu = false;
  render();
  syncKeyboardOffset();
  const el = $('#qa-form [name="title"]');
  if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(el.value.length, el.value.length); } catch {} }
}
function closeQuickAdd() { ui.quickAdd = null; ui.qaMenu = null; render(); }
function renderQa(focusName = 'title') {
  render();
  const el = document.querySelector(`#qa-form [name="${focusName}"]`);
  if (el) { el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch {} }
}
function submitQuickAdd() {
  const qa = ui.quickAdd;
  if (!qa || !qa.title.trim()) return;
  const tags = [...new Set(qa.tags || [])];
  tags.forEach((name) => { if (!state.tags.some((t) => t.name === name)) state.tags.push({ name, color: TAG_COLORS[state.tags.length % TAG_COLORS.length] }); });
  const isNote = qa.type === 'note';
  state.tasks.push({ id: uid(), title: qa.title.trim(), type: qa.type || 'task', list: qa.list || state.lists[0]?.name || 'Personal', sectionId: qa.sectionId || null, tags, due: isNote ? '' : (qa.due || ''), time: isNote ? '' : (qa.time || ''), duration: qa.duration || 25, template: qa.template || '', priority: qa.priority || '', description: qa.description || '', notes: '', image: qa.image || '', checks: [], recurrence: '', reminder: '', remindedAt: null, pinned: false, done: false, completedAt: null, deletedAt: null, order: Date.now(), createdAt: new Date().toISOString() });
  save();
  ui.quickAdd = null; ui.qaMenu = null;
  render();
  toast(isNote ? 'Note saved.' : 'Task added.');
}
function qaPop() {
  const qa = ui.quickAdd, menu = ui.qaMenu;
  if (!qa || !menu) return '';
  if (menu === 'date') return `<div class="qa-pop">
    <div class="qa-date-row">
      ${[['Today', today()], ['Tomorrow', plus(1)], ['Next week', plus(7)], ['No date', '']].map(([l, v]) => `<button type="button" class="soft-button ${qa.due === v ? 'selected' : ''}" data-action="qa-date" data-value="${v}">${l}</button>`).join('')}
    </div>
    <div class="qa-date-row">
      <input type="date" id="qa-due" value="${esc(qa.due)}" aria-label="Due date">
      <input type="time" id="qa-time" value="${esc(qa.time)}" aria-label="Due time">
    </div></div>`;
  if (menu === 'priority') return `<div class="qa-pop">
    ${QA_PRIORITY.map(([v, l, c]) => `<button type="button" class="qa-pop-row ${qa.priority === v ? 'active' : ''}" data-action="qa-priority" data-value="${v}"><span style="color:${c}">${ic('flag', 18)}</span><span>${l}</span>${qa.priority === v ? `<span class="qa-check">${ic('check', 16)}</span>` : ''}</button>`).join('')}
  </div>`;
  if (menu === 'tags') return `<div class="qa-pop">
    <div class="qa-date-row">${state.tags.map((t) => `<button type="button" class="tag-chip ${qa.tags.includes(t.name) ? 'on' : ''}" style="--tag:${esc(t.color)}" data-action="qa-tag" data-name="${esc(t.name)}">${esc(t.name)}</button>`).join('') || '<span class="tab-edit-copy">No tags yet.</span>'}</div>
    <input class="qa-tag-input" placeholder="New tag, then Enter" aria-label="New tag">
  </div>`;
  if (menu === 'list') return `<div class="qa-pop">
    ${state.lists.map((l) => `<button type="button" class="qa-pop-row ${qa.list === l.name ? 'active' : ''}" data-action="qa-list" data-value="${esc(l.name)}"><span class="project-dot" style="background:${esc(l.color)}"></span><span>${esc(l.name)}</span>${qa.list === l.name ? `<span class="qa-check">${ic('check', 16)}</span>` : ''}</button>`).join('')}
  </div>`;
  if (menu === 'more') return `<div class="qa-pop">
    <label class="qa-pop-row" for="qa-image-file">${ic('image', 18)}<span>Image</span></label>
    <button type="button" class="qa-pop-row" data-action="qa-menu" data-value="template">${ic('note', 18)}<span>Template</span></button>
    <button type="button" class="qa-pop-row" data-action="qa-convert">${ic('note', 18)}<span>${qa.type === 'note' ? 'Convert to Task' : 'Convert to Note'}</span></button>
    <button type="button" class="qa-pop-row" data-action="qa-fullscreen">${ic('edit', 18)}<span>Full-Screen</span></button>
    <button type="button" class="qa-pop-row" data-action="qa-settings">${ic('settings', 18)}<span>Settings</span></button>
  </div>`;
  if (menu === 'template') return `<div class="qa-pop">
    ${QA_TEMPLATES.map(([name, prio, dur, tag]) => `<button type="button" class="qa-pop-row ${qa.template === name ? 'active' : ''}" data-action="qa-template" data-value="${name}"><span>${name}</span><small style="margin-left:auto;color:var(--muted)">${dur}m · #${tag}</small></button>`).join('')}
  </div>`;
  return '';
}
function quickAddSheet() {
  const qa = ui.quickAdd;
  if (!qa) return '';
  const prioColor = (QA_PRIORITY.find((p) => p[0] === qa.priority) || [])[2] || '';
  const chips = [];
  if (qa.due) chips.push(`<span class="qa-chip">${ic('calendar', 12)} ${esc(label(qa.due))}${qa.time ? ` · ${esc(qa.time)}` : ''}</span>`);
  if (qa.priority) chips.push(`<span class="qa-chip" style="color:${prioColor}">${ic('flag', 12)} ${esc((QA_PRIORITY.find((p) => p[0] === qa.priority) || [])[1] || '')}</span>`);
  qa.tags.forEach((t) => chips.push(`<span class="qa-chip"><span class="tag-dot" style="background:${esc(tagColor(t))}"></span>${esc(t)}</span>`));
  if (qa.list) chips.push(`<span class="qa-chip"><span class="project-dot" style="background:${esc(listColor(qa.list))}"></span>${esc(qa.list)}</span>`);
  if (qa.image) chips.push(`<span class="qa-chip"><img src="${esc(qa.image)}" alt=""><button type="button" class="qa-chip-x" data-action="qa-clear-image" aria-label="Remove image">${ic('close', 11)}</button></span>`);
  if (qa.type === 'note') chips.push(`<span class="qa-chip">${ic('note', 12)} Note</span>`);
  const tool = (value, icon, inner, on, cls = '') => `<button type="button" class="qa-tool ${on ? 'on' : ''} ${cls}" data-action="qa-menu" data-value="${value}" aria-label="${value}">${ic(icon, 20)}${inner || ''}</button>`;
  return `<div class="qa-backdrop" data-action="qa-close"></div>
  <form class="qa-sheet" id="qa-form" novalidate>
    <input name="title" value="${esc(qa.title)}" placeholder="${qa.type === 'note' ? 'Note title' : 'What would you like to do?'}" autocomplete="off" aria-label="Title">
    <textarea name="description" rows="2" placeholder="Description" aria-label="Description">${esc(qa.description)}</textarea>
    ${chips.length ? `<div class="qa-chips">${chips.join('')}</div>` : ''}
    <div class="qa-toolbar">
      ${tool('date', 'calendar', qa.due ? `<span>${esc(label(qa.due))}</span>` : '', !!qa.due)}
      <button type="button" class="qa-tool ${qa.priority ? 'on' : ''}" style="${qa.priority ? `color:${prioColor}` : ''}" data-action="qa-menu" data-value="priority" aria-label="Priority">${ic('flag', 20)}</button>
      ${tool('tags', 'tag', qa.tags.length ? `<span>${qa.tags.length}</span>` : '', qa.tags.length > 0)}
      ${tool('list', 'inbox', '', true)}
      ${tool('more', 'more', '', !!ui.qaMenu)}
      <button type="submit" class="qa-submit" ${qa.title.trim() ? '' : 'disabled'} aria-label="Add task">${ic('check', 22)}</button>
      ${qaPop()}
    </div>
    <input type="file" id="qa-image-file" name="imageFile" accept="image/*" hidden>
    <input type="hidden" name="imageData" value="${esc(qa.image)}">
  </form>`;
}

function manageListsDialog() {
  const d = $('#task-dialog');
  d.innerHTML = `<div class="dialog-head"><h2>Manage lists</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
    <div class="dialog-body">
      ${state.lists.map((l) => `<div class="manage-row"><span class="project-dot" style="background:${esc(l.color)}"></span><span class="manage-name">${esc(l.name)}</span><span class="count">${openTasks().filter((t) => t.list === l.name).length} open</span><button type="button" class="soft-button danger-text" data-action="manage-delete-list" data-name="${esc(l.name)}" ${state.lists.length <= 1 ? 'disabled' : ''}>Delete</button></div>`).join('')}
      <p class="settings-copy">Deleting a list moves its tasks to the first remaining list.</p>
    </div>
    <div class="dialog-foot"><button type="button" class="soft-button" data-close="task-dialog">Done</button></div>`;
  if (!d.open) d.showModal();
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
         <div class="field"><label>Background style</label><div class="cd-preset-row">
           ${[['auto', 'Auto', 'linear-gradient(135deg,#465bb8,#33b394)'], ...Object.entries(COUNTDOWN_PRESETS).map(([k, v]) => [k, v.label, v.grad]), ['none', 'Plain', 'var(--surface-2)']].map(([k, lbl, bg]) => `<label class="cd-preset-pick"><input type="radio" name="bgPreset" value="${k}" ${(item?.bgPreset || 'auto') === k ? 'checked' : ''}><span style="background:${bg}">${esc(lbl)}</span></label>`).join('')}
         </div></div>
         <div class="field"><label>Or upload custom photo</label><input type="file" name="imageFile" accept="image/*"><input type="hidden" name="imageData" value="${esc(item?.image || '')}">${item?.image ? `<button type="button" class="soft-button" style="margin-top:6px;width:max-content" data-action="cd-clear-photo">Remove custom photo</button>` : ''}</div>`}
    </div>
    <div class="dialog-foot">${item && habit ? `<button type="button" class="soft-button danger-text" data-action="delete-habit" data-id="${esc(item.id)}">Delete habit</button>` : ''}${item && !habit ? `<button type="button" class="soft-button" data-action="countdown-archive" data-id="${esc(item.id)}">Archive</button><button type="button" class="soft-button danger-text" data-action="delete-countdown" data-id="${esc(item.id)}">Delete</button>` : ''}<button type="button" class="soft-button" data-close="task-dialog">Cancel</button><button class="primary-button">Save</button></div>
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
  haptic(t.done ? 'confirm' : 'tick');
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
  if (ui.tasksMenu && !e.target.closest('.tasks-menu-pop') && target.dataset.action !== 'tasks-menu') { ui.tasksMenu = false; render(); }
  if ((ui.calSwitcher || ui.calOverflow) && !e.target.closest('.menu-pop') && target.dataset.action !== 'cal-switcher' && target.dataset.action !== 'cal-overflow') { ui.calSwitcher = false; ui.calOverflow = false; render(); }
  if (ui.focusMenu && !e.target.closest('.menu-pop') && target.dataset.action !== 'focus-menu') { ui.focusMenu = false; render(); }
  if (ui.countdownMenu && !e.target.closest('.menu-pop') && target.dataset.action !== 'countdown-menu') { ui.countdownMenu = false; render(); }
  if (ui.matrixMenu && !e.target.closest('.menu-pop') && target.dataset.action !== 'matrix-menu') { ui.matrixMenu = false; render(); }
  if (ui.qaMenu && ui.quickAdd && e.target.closest('#qa-form') && !e.target.closest('.qa-pop') && target.dataset.action !== 'qa-menu') { ui.qaMenu = null; renderQa(); return; }
  if (target.dataset.module) { ui.module = target.dataset.module; ui.countdownMenu = false; ui.matrixMenu = false;   if (ui.module === 'focus') { ui.focusPage = 'main'; ui.focusMenu = false; }
  if (ui.module === 'habits') ui.habitPage = 'main'; ui.selected = ui.selected && ui.module === 'tasks' ? ui.selected : ui.selected; ui.mobileMore = false; ui.tasksMenu = false; ui.query = ''; document.body.classList.remove('nav-open'); render(); return; }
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
    case 'menu': document.body.classList.toggle('nav-open'); ui.tasksMenu = false; return;
    case 'mobile-more': ui.mobileMore = !ui.mobileMore; render(); return;
    case 'search': openSearch(); return;
    case 'search-close': if (e.target.closest('.search-palette')) return; closeSearch(); return;
    case 'search-pick': ui.searchSel = Number(target.dataset.i) || 0; runSearchSelection(); return;
    case 'new-task': e.preventDefault(); if (window.innerWidth <= 820) openQuickAdd({ due: target.dataset.date || '', sectionId: target.dataset.section || null, list: ui.list || undefined }); else taskDialog(null, { due: target.dataset.date || '', sectionId: target.dataset.section || null, list: ui.list || undefined }); return;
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
    case 'delete-check': { const t = getTask(id), i = Number(target.dataset.index); if (t?.checks?.[i]) { t.checks.splice(i, 1); save(); render(); } return; }
    case 'restore': { const t = getTask(id); if (t) { t.deletedAt = null; save(); render(); toast('Task restored.'); } return; }
    case 'purge': purgeTask(id); return;
    case 'a-toggle': $('#task-dialog').close(); toggleDone(id); return;
    case 'a-pin': { const t = getTask(id); if (t) { t.pinned = !t.pinned; save(); $('#task-dialog').close(); render(); toast(t.pinned ? 'Pinned to the top.' : 'Unpinned.'); } return; }
    case 'a-date': { const t = getTask(id); if (t) { t.due = tasksMovedTo(target.dataset.value); t.remindedAt = null; save(); $('#task-dialog').close(); render(); toast(t.due ? `Moved to ${label(t.due)}.` : 'Due date cleared.'); } return; }
    case 'a-delete': deleteTask(id); $('#task-dialog').close(); return;
    case 'select-mode': ui.selecting = true; ui.sel.clear(); ui.tasksMenu = false; render(); return;
    case 'select-toggle': {
      const rowEl = target.closest('.task-row'); if (!id || !rowEl) return;
      ui.sel.has(id) ? ui.sel.delete(id) : ui.sel.add(id);
      rowEl.classList.toggle('selected', ui.sel.has(id));
      const c = $('.select-count'); if (c) c.textContent = `${ui.sel.size} selected`;
      return;
    }
    case 'sel-clear': ui.selecting = false; ui.calSelect = false; ui.sel.clear(); render(); return;
    case 'sel-done': { const ids = [...ui.sel].filter((x) => !getTask(x)?.done); ui.selecting = false; ui.calSelect = false; ui.sel.clear(); ids.forEach(toggleDone); toast(`${ids.length} completed.`); return; }
    case 'sel-delete': { const ids = [...ui.sel]; ui.selecting = false; ui.calSelect = false; ui.sel.clear(); ids.forEach((x) => { const t = getTask(x); if (t) t.deletedAt = new Date().toISOString(); }); save(); render(); toast(`${ids.length} moved to Trash.`); return; }
    case 'plan-day': ui.tasksMenu = false; planDialog(); return;
    case 'plan-toggle': toggleDone(id); planDialog(); return;
    case 'plan-move': { const t = getTask(id); if (t) { t.due = tasksMovedTo(target.dataset.value); t.remindedAt = null; save(); planDialog(); } return; }
    case 'list-mode': ui.listMode = target.dataset.value; render(); return;
    case 'sort': ui.sort = ui.sort === 'time' ? 'priority' : ui.sort === 'priority' ? 'due' : ui.sort === 'due' ? 'manual' : 'time'; ui.tasksMenu = false; render(); toast(`Sorted by ${ui.sort}.`); return;
    case 'filter-menu': ui.tasksMenu = false; filterDialog(); return;
    case 'filter-clear': ui.filter = null; $('#task-dialog').open && $('#task-dialog').close(); render(); return;
    case 'countdown-cycle': { const c = state.countdowns.find((x) => x.id === id); if (c) { ui.countdownFormat[id] = nextCountdownMode(c); save(false, false); render(); } return; }
    case 'delete-countdown': { const wasArchived = !!$('#countdown-archived-wrap'); state.countdowns = state.countdowns.filter((c) => c.id !== id); save(); const dlg = $('#task-dialog'); if (dlg?.open) dlg.close(); render(); if (wasArchived) countdownArchivedDialog(); toast('Countdown removed.'); return; }
    case 'habit': { const h = state.habits.find((x) => x.id === id); if (h) { h.log = h.log || {}; const on = !h.log[target.dataset.date]; h.log[target.dataset.date] = on; if (on) { playHabitChime(); haptic('confirm'); } else haptic('tick'); save(); render(); } return; }
    case 'habit-select': ui.habitSelected = ui.habitSelected === id ? null : id; render(); return;
    case 'habit-open-day': ui.calendarDate = target.dataset.date; ui.calendarView = 'day'; ui.module = 'calendar'; render(); return;
    case 'habit-week': { const v = target.dataset.value; ui.habitWeek = v === '0' ? 0 : ui.habitWeek + Number(v); render(); return; }
    case 'habit-month': { const v = Number(target.dataset.value); let m = ui.habitMonth + v, y = ui.habitYear; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } ui.habitMonth = m; ui.habitYear = y; render(); return; }
    case 'edit-habit': { const h = state.habits.find((x) => x.id === id); if (h) customDialog('habit', h); return; }
    case 'delete-habit': { state.habits = state.habits.filter((x) => x.id !== id); ui.habitSelected = null; save(); const dlg = $('#task-dialog'); if (dlg?.open) dlg.close(); render(); toast('Habit deleted.'); return; }
    case 'cal-view': if (window.innerWidth <= 820) ui.calViewMobile = target.dataset.value; else ui.calendarView = target.dataset.value; ui.calMenu = false; ui.calSwitcher = false; render(); return;
    case 'cal-menu': ui.calMenu = !ui.calMenu; ui.moreMenu = false; render(); return;
    case 'cal-more': ui.moreMenu = !ui.moreMenu; ui.calMenu = false; render(); return;
    case 'cal-prev': shiftCalendar(-1); return;
    case 'cal-next': shiftCalendar(1); return;
    case 'cal-today': ui.calendarDate = today(); ui.calendarMonth = new Date().getMonth(); ui.calendarYear = new Date().getFullYear(); render(); return;
    case 'cal-open-day': ui.calendarDate = target.dataset.date; ui.calendarView = 'day'; ui.calViewMobile = 'day'; render(); return;
    case 'cal-open-month': ui.calendarMonth = Number(target.dataset.value); ui.calendarView = 'month'; ui.calViewMobile = 'month'; render(); return;
    case 'cal-band': ui.bandExpanded = !ui.bandExpanded; render(); return;
    case 'cal-subscribe': subscription(); return;
    case 'cal-remove': { const wasCals = !!$('#calendars-dialog-wrap'); state.externalCalendars = state.externalCalendars.filter((c) => c.id !== id); save(); render(); if (wasCals) calendarsDialog(); return; }
    case 'arrange': ui.arrangeOpen = !ui.arrangeOpen; ui.moreMenu = false; ui.calOverflow = false; render(); return;
    case 'timer-toggle': toggleTimer(); return;
    case 'timer-reset': stopAmbient(); state.focus.running = false; delete state.focus.endsAt; if (ui.timer) clearInterval(ui.timer); ui.timer = null; state.focus.seconds = state.focus.minutes * 60; state.focus.stopwatchSeconds = 0; save(); render(); return;
    case 'timer-mode': stopAmbient(); state.focus.mode = target.dataset.mode; state.focus.presetId = null; state.focus.running = false; delete state.focus.endsAt; if (ui.timer) clearInterval(ui.timer); ui.timer = null; state.focus.seconds = state.focus.minutes * 60; state.focus.stopwatchSeconds = 0; ui.focusMenu = false; save(); render(); return;
    case 'save-focus-duration': { stopAmbient(); const minutes = clamp(Number($('#focus-duration')?.value) || 25, 5, 180); state.focus.minutes = minutes; state.focus.seconds = minutes * 60; state.focus.running = false; delete state.focus.endsAt; if (ui.timer) clearInterval(ui.timer); ui.timer = null; save(); render(); return; }
    case 'save-timer-settings': state.focus.minutes = clamp(Number($('#focus-min')?.value) || 25, 5, 180); state.focus.shortBreak = clamp(Number($('#break-min')?.value) || 5, 1, 60); if (state.focus.mode !== 'Stopwatch') state.focus.seconds = state.focus.minutes * 60; save(); { const dlg = $('#task-dialog'); if (dlg?.open) dlg.close(); } render(); toast('Focus timer settings saved.'); return;
    case 'focus-orb': state.settings.focusOrb = target.dataset.value; save(); render(); return;
    case 'brand-logo': state.settings.brandLogo = target.dataset.value; save(); render(); if ($('#appearance-dialog-wrap')) appearanceDialog(); return;
    case 'bg-style': state.settings.bgStyle = target.dataset.value; save(); render(); if ($('#appearance-dialog-wrap')) appearanceDialog(); return;
    case 'capsule-open': ui.module = 'focus'; render(); return;
    case 'cd-clear-photo': { const f = $('#custom-form'); if (f) { const hid = f.querySelector('[name="imageData"]'); if (hid) hid.value = ''; f.querySelector('.countdown-photo-preview')?.remove(); target.remove(); } return; }
    case 'appearance': state.appearance = target.dataset.value; save(); render(); if ($('#appearance-dialog-wrap')) appearanceDialog(); return;
    case 'accent': state.accent = target.dataset.value; save(); render(); if ($('#appearance-dialog-wrap')) appearanceDialog(); return;
    case 'sync-disconnect': window.DaymarkCloud.clearPassword(); localStorage.removeItem('daymark-sync-revision'); localStorage.removeItem('daymark-cloud-dirty'); setSyncState('local'); render(); if ($('#sync-dialog-wrap')) syncDialog(); toast('Private sync disconnected on this device.'); return;
    case 'sync-retry': cloudStartup(true); return;
    case 'conflict-keep-local': {
      const dlg = $('#task-dialog'); if (dlg?.open) dlg.close();
      (async () => {
        try {
          setSyncState('syncing');
          const res = await window.DaymarkCloud.writeV2(state, null);
          if (res?.revision != null) localStorage.setItem('daymark-sync-revision', String(res.revision));
          localStorage.removeItem('daymark-cloud-dirty');
          localStorage.setItem('daymark-last-sync', res?.updatedAt || new Date().toISOString());
          setSyncState('synced'); render(); toast('Kept this device and updated cloud.');
        } catch (err) { setSyncState('error', err.message); render(); toast('Cloud overwrite failed: ' + err.message); }
      })();
      return;
    }
    case 'conflict-use-cloud': {
      const dlg = $('#task-dialog'); if (dlg?.open) dlg.close();
      if (pendingRemoteConflict) {
        state = migrate(pendingRemoteConflict.workspace);
        if (pendingRemoteConflict.revision != null) localStorage.setItem('daymark-sync-revision', String(pendingRemoteConflict.revision));
        localStorage.removeItem('daymark-cloud-dirty');
        localStorage.setItem('daymark-last-sync', pendingRemoteConflict.updatedAt || new Date().toISOString());
        pendingRemoteConflict = null;
        setSyncState('synced');
        save(true, false);
        render();
        toast('Loaded cloud workspace.');
      }
      return;
    }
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
    case 'habit-page': ui.habitPage = target.dataset.value; render(); return;
    case 'habit-sub-close': ui.habitPage = 'main'; render(); return;
    case 'habit-day': ui.habitDay = target.dataset.date; render(); return;
    case 'habit-section': { const n = target.dataset.value; ui.habitCollapsed[n] = !ui.habitCollapsed[n]; render(); return; }
    case 'habit-stats-tab': ui.habitStatsTab = target.dataset.value; render(); return;
    case 'habit-manage-tab': ui.habitManageTab = target.dataset.value; render(); return;
    case 'habit-setting-toggle': { const k = target.dataset.value; state.settings.habitSettings[k] = !(state.settings.habitSettings[k] !== false); save(); render(); return; }
    case 'habit-archive': { const h = state.habits.find((x) => x.id === id); if (h) { h.archivedAt = new Date().toISOString(); save(); render(); toast('Habit archived.'); } return; }
    case 'habit-restore': { const h = state.habits.find((x) => x.id === id); if (h) { h.archivedAt = null; save(); render(); toast('Habit restored.'); } return; }
    case 'habit-share': download(JSON.stringify({ exportedAt: new Date().toISOString(), habits: state.habits.map((h) => ({ name: h.name, group: h.group, totalDays: habitTotal(h), streak: habitStreak(h), archived: !!h.archivedAt })) }, null, 2), 'daymark-habits.json', 'application/json'); toast('Habit statistics downloaded.'); return;
    case 'habit-ring': habitRingDialog(); return;
    case 'habit-ring-pick': {
      state.settings.habitSettings = state.settings.habitSettings || {};
      state.settings.habitSettings.ringtone = target.dataset.value;
      save(); playHabitChime(target.dataset.value); habitRingDialog(); render(); return;
    }
    case 'habit-manage-sections': manageSectionsDialog(); return;
    case 'habit-section-rename': { const old = target.dataset.name; const val = (target.closest('.manage-row')?.querySelector('input')?.value || '').trim(); if (val && val !== old) { state.habits.forEach((h) => { if ((h.group || 'Every day') === old) h.group = val; }); if (ui.habitCollapsed[old]) { ui.habitCollapsed[val] = true; delete ui.habitCollapsed[old]; } save(); } render(); manageSectionsDialog(); return; }
    case 'habit-section-delete': { const name = target.dataset.name; const names = [...new Set(state.habits.map((h) => h.group || 'Every day'))]; const fb = names.find((n) => n !== name) || 'Every day'; state.habits.forEach((h) => { if ((h.group || 'Every day') === name) h.group = fb; }); delete ui.habitCollapsed[name]; save(); render(); manageSectionsDialog(); return; }
    case 'habit-date-jump': ui.jumpY = null; habitJumpDialog(); return;
    case 'habit-jump-month': { let m = ui.jumpM + Number(target.dataset.value), y = ui.jumpY; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } ui.jumpM = m; ui.jumpY = y; habitJumpDialog(); return; }
    case 'habit-jump-day': ui.jumpSelected = target.dataset.date; habitJumpDialog(); return;
    case 'habit-jump-cancel': $('#task-dialog').close(); return;
    case 'habit-jump-confirm': { const sel = ui.jumpSelected || today(); ui.habitDay = sel; ui.habitRecordAnchor = sel; ui.habitWeek = Math.round((startOfWeek(sel) - startOfWeek(today())) / 604800000); $('#task-dialog').close(); render(); return; }
    case 'habit-record-day': ui.habitDay = target.dataset.date; ui.habitPage = 'main'; render(); return;
    case 'cal-view-mobile': ui.calViewMobile = target.dataset.value; ui.calSwitcher = false; render(); return;
    case 'cal-switcher': ui.calSwitcher = !ui.calSwitcher; ui.calOverflow = false; render(); return;
    case 'cal-switcher-close': ui.calSwitcher = false; render(); return;
    case 'cal-overflow': ui.calOverflow = !ui.calOverflow; ui.calSwitcher = false; render(); return;
    case 'cal-overflow-close': ui.calOverflow = false; render(); return;
    case 'cal-list-mode': state.settings.calendarMobileListMode = state.settings.calendarMobileListMode === 'grouped' ? 'timeline' : 'grouped'; save(); render(); return;
    case 'cal-week-layout': ui.weekLayout = ui.weekLayout === 'blocks' ? 'grid' : 'blocks'; render(); return;
    case 'cal-strip-day': ui.calendarDate = target.dataset.date; render(); return;
    case 'cal-strip-prev': { const d = parseDay(ui.calendarDate); d.setDate(d.getDate() - 7); ui.calendarDate = isoDate(d); render(); return; }
    case 'cal-strip-next': { const d = parseDay(ui.calendarDate); d.setDate(d.getDate() + 7); ui.calendarDate = isoDate(d); render(); return; }
    case 'cal-filter-range': ui.calOverflow = false; ui.calFilterOpen = !ui.calFilterOpen; render(); return;
    case 'cal-options': ui.calOverflow = false; calOptionsDialog(); return;
    case 'cal-opt-toggle': { const k = target.dataset.value; state.settings[k] = state.settings[k] === false; save(); calOptionsDialog(); return; }
    case 'cal-select-toggle': ui.calSelect = !ui.calSelect; ui.sel.clear(); ui.calOverflow = false; render(); return;
    case 'cal-sel-toggle': ui.sel.has(id) ? ui.sel.delete(id) : ui.sel.add(id); render(); return;
    case 'quick-add': openQuickAdd(); return;
    case 'qa-close': closeQuickAdd(); return;
    case 'qa-menu': ui.qaMenu = ui.qaMenu === target.dataset.value ? null : target.dataset.value; renderQa(); return;
    case 'qa-priority': ui.quickAdd.priority = target.dataset.value; ui.qaMenu = null; renderQa(); return;
    case 'qa-tag': { const name = target.dataset.name, tags = ui.quickAdd.tags; ui.quickAdd.tags = tags.includes(name) ? tags.filter((x) => x !== name) : [...tags, name]; renderQa(); return; }
    case 'qa-list': ui.quickAdd.list = target.dataset.value; ui.qaMenu = null; renderQa(); return;
    case 'qa-date': ui.quickAdd.due = target.dataset.value; if (!target.dataset.value) ui.quickAdd.time = ''; ui.qaMenu = null; renderQa(); return;
    case 'qa-convert': ui.quickAdd.type = ui.quickAdd.type === 'note' ? 'task' : 'note'; ui.qaMenu = null; renderQa(); return;
    case 'qa-template': {
      const tpl = QA_TEMPLATES.find((x) => x[0] === target.dataset.value);
      if (tpl && ui.quickAdd) {
        const [name, prio, dur, tag] = tpl;
        ui.quickAdd.template = name;
        ui.quickAdd.priority = prio;
        ui.quickAdd.duration = dur;
        if (!ui.quickAdd.tags.includes(tag)) ui.quickAdd.tags.push(tag);
        if (!state.tags.some((t) => t.name === tag)) state.tags.push({ name: tag, color: TAG_COLORS[state.tags.length % TAG_COLORS.length] });
        if (!ui.quickAdd.title.trim()) ui.quickAdd.title = name;
      }
      ui.qaMenu = null; renderQa(); return;
    }
    case 'qa-clear-image': ui.quickAdd.image = ''; renderQa(); return;
    case 'qa-fullscreen': { const qa = ui.quickAdd; ui.quickAdd = null; ui.qaMenu = null; render(); taskDialog(null, { title: qa.title, type: qa.type, list: qa.list, sectionId: qa.sectionId, tags: [...qa.tags], due: qa.due, time: qa.time, priority: qa.priority, duration: qa.duration || 25, template: qa.template || '', description: qa.description, image: qa.image }); return; }
    case 'qa-settings': ui.quickAdd = null; ui.qaMenu = null; render(); generalDialog(); return;
    case 'tasks-menu': ui.tasksMenu = !ui.tasksMenu; render(); return;
    case 'tasks-menu-close': ui.tasksMenu = false; render(); return;
    case 'tab-edit-open': ui.tabEdit = true; ui.mobileMore = false; render(); return;
    case 'tab-edit-close': ui.tabEdit = false; render(); return;
    case 'tab-pin': { const pinned = mobilePinned(); if (!pinned.includes(target.dataset.value) && pinned.length < 4) { state.settings.mobileBottomTabs = [...pinned, target.dataset.value]; save(); } render(); return; }
    case 'tab-unpin': { const pinned = mobilePinned().filter((m) => m !== target.dataset.value); if (pinned.length) { state.settings.mobileBottomTabs = pinned; save(); } render(); return; }
    case 'manage-lists': manageListsDialog(); return;
    case 'manage-delete-list': {
      const name = target.dataset.name;
      if (state.lists.length <= 1) return;
      const fallback = state.lists.find((l) => l.name !== name)?.name;
      state.lists = state.lists.filter((l) => l.name !== name);
      state.tasks.forEach((t) => { if (t.list === name) t.list = fallback; });
      if (ui.list === name) { ui.list = null; ui.view = 'today'; }
      save(); render(); manageListsDialog(); return;
    }
    case 'countdown-menu': ui.countdownMenu = !ui.countdownMenu; ui.matrixMenu = false; render(); return;
    case 'countdown-group-toggle': state.settings.countdownShowGroup = !state.settings.countdownShowGroup; ui.countdownMenu = false; save(); render(); return;
    case 'countdown-archived-open': ui.countdownMenu = false; countdownArchivedDialog(); return;
    case 'edit-countdown': { const c = state.countdowns.find((x) => x.id === id); if (c) customDialog('countdown', c); return; }
    case 'countdown-archive': { const c = state.countdowns.find((x) => x.id === id); if (c) { c.archivedAt = new Date().toISOString(); save(); const dlg = $('#task-dialog'); if (dlg?.open) dlg.close(); render(); toast('Countdown archived.'); } return; }
    case 'countdown-restore': { const c = state.countdowns.find((x) => x.id === id); if (c) { c.archivedAt = null; save(); render(); countdownArchivedDialog(); toast('Countdown restored.'); } return; }
    case 'matrix-menu': ui.matrixMenu = !ui.matrixMenu; ui.countdownMenu = false; render(); return;
    case 'matrix-edit': ui.matrixMenu = false; matrixEditDialog(); return;
    case 'matrix-manage': ui.matrixMenu = false; matrixManageDialog(); return;
    case 'matrix-show-completed': state.settings.matrixShowCompleted = !state.settings.matrixShowCompleted; ui.matrixMenu = false; save(); render(); return;
    case 'matrix-setting-toggle': { const k = target.dataset.value; state.settings[k] = !state.settings[k]; save(); render(); if ($('#matrix-manage-wrap')) matrixManageDialog(); return; }
    case 'matrix-labels-save': { const labels = [0, 1, 2, 3].map((i) => $(`#matrix-q${i}`)?.value.trim() || QUADRANTS[i][0]); state.settings.matrixLabels = labels; save(); const dlg = $('#task-dialog'); if (dlg?.open) dlg.close(); render(); toast('Quadrant labels saved.'); return; }
    case 'setting-appearance': appearanceDialog(); return;
    case 'setting-datetime': dateTimeDialog(); return;
    case 'setting-sounds': soundsDialog(); return;
    case 'setting-general': generalDialog(); return;
    case 'setting-sync': syncDialog(); return;
    case 'setting-calendars': calendarsDialog(); return;
    case 'setting-about': toast('Daymark — a calm local-first workspace.'); return;
    case 'time-format': state.settings.timeFormat = target.dataset.value; save(); render(); if ($('#datetime-dialog-wrap')) dateTimeDialog(); return;
    case 'focus-page': ui.focusPage = target.dataset.value || 'main'; ui.focusMenu = false; render(); return;
    case 'focus-sub-close': ui.focusPage = 'main'; render(); return;
    case 'focus-menu': ui.focusMenu = !ui.focusMenu; render(); return;
    case 'focus-settings': ui.focusMenu = false; focusSettingsDialog(); return;
    case 'focus-add-record': ui.focusMenu = false; focusAddRecordDialog(); return;
    case 'focus-add-record-save': {
      const mins = clamp(Math.round(Number($('#manual-min')?.value) || 0), 1, 1440);
      const dateVal = $('#manual-date')?.value || today();
      const timeVal = $('#manual-time')?.value || '12:00';
      const taskIdVal = $('#manual-task')?.value || '';
      const atDate = new Date(`${dateVal}T${timeVal}:00`);
      state.focus.records = state.focus.records || [];
      state.focus.records.push({ id: uid(), mode: 'Manual', minutes: mins, at: isNaN(atDate) ? new Date().toISOString() : atDate.toISOString(), taskTitle: taskIdVal ? (getTask(taskIdVal)?.title || '') : '', presetId: null, presetName: '' });
      if (dateVal === today()) state.focus.minutesToday = (state.focus.minutesToday || 0) + mins;
      save();
      const dlg = $('#task-dialog'); if (dlg?.open) dlg.close();
      render(); toast('Record added.'); return;
    }
    case 'focus-archived': ui.focusMenu = false; focusArchivedDialog(); return;
    case 'focus-target': focusTargetDialog(); return;
    case 'focus-target-none': state.focus.taskId = null; state.focus.presetId = null; save(); { const dlg = $('#task-dialog'); if (dlg?.open) dlg.close(); } render(); return;
    case 'focus-target-task': state.focus.taskId = id; state.focus.presetId = null; save(); { const dlg = $('#task-dialog'); if (dlg?.open) dlg.close(); } render(); return;
    case 'preset-new': ui.presetIcon = 'focus'; ui.presetMode = 'pomo'; presetDialog(); return;
    case 'preset-edit': { const p = presetById(id); if (p) presetDialog(p); return; }
    case 'preset-apply': { const p = presetById(id); const dlg = $('#task-dialog'); if (dlg?.open) dlg.close(); if (p) applyPreset(p); return; }
    case 'preset-archive': { const p = presetById(id); if (p) { p.archivedAt = new Date().toISOString(); if (state.focus.presetId === p.id) state.focus.presetId = null; save(); const dlg = $('#task-dialog'); if (dlg?.open) dlg.close(); render(); toast('Timer archived.'); } return; }
    case 'preset-restore': { const p = presetById(id); if (p) { p.archivedAt = null; save(); render(); focusArchivedDialog(); toast('Timer restored.'); } return; }
    case 'preset-icon': { const item = presetById($('#preset-form')?.dataset.id); const draft = presetDraftFromForm(); draft.icon = target.dataset.value; presetDialog(item, draft); return; }
    case 'preset-mode': { const item = presetById($('#preset-form')?.dataset.id); const draft = presetDraftFromForm(); draft.mode = target.dataset.value; presetDialog(item, draft); return; }
    case 'preset-link-focus': $('#preset-task')?.focus(); return;
    case 'focus-share': download(JSON.stringify({ exportedAt: new Date().toISOString(), records: state.focus.records || [], presets: state.focusPresets || [], sessions: state.focus.sessions || 0 }, null, 2), 'daymark-focus.json', 'application/json'); toast('Focus statistics downloaded.'); return;
    case 'focus-stats-range': ui.focusStatsRange = target.dataset.value; ui.focusStatsOffset = 0; if (ui.focusStatsRange === 'custom' && !ui.focusCustomFrom) { ui.focusCustomFrom = today(); ui.focusCustomTo = today(); } render(); return;
    case 'focus-stats-shift': ui.focusStatsOffset = (ui.focusStatsOffset || 0) + Number(target.dataset.value); render(); return;
    case 'focus-rank-sort': ui.focusRankSort = ui.focusRankSort === 'count' ? 'time' : 'count'; render(); return;
    case 'focus-trend-shift': ui.focusTrendOffset = (ui.focusTrendOffset || 0) + Number(target.dataset.value); render(); return;
    default: return;
  }
});

function shiftCalendar(dir) {
  const view = effCalView();
  const tg = view === '3day' ? 'multiday' : view;
  if (view === 'list' || view === 'day') { const d0 = parseDay(ui.calendarDate); d0.setDate(d0.getDate() + dir * (view === 'list' ? 7 : 1)); ui.calendarDate = isoDate(d0); render(); return; }
  const step = tg === 'year' ? 'year' : ['week', 'multiday', 'multiweek'].includes(tg) ? 'week' : 'day';
  const d = parseDay(ui.calendarDate);
  const amount = tg === 'multiday' ? 3 : tg === 'multiweek' ? 14 : 1;
  if (step === 'year') { ui.calendarYear += dir; }
  else if (step === 'week') d.setDate(d.getDate() + dir * 7 * (tg === 'multiweek' ? 2 : 1));
  else d.setDate(d.getDate() + dir * amount);
  if (step !== 'year') ui.calendarDate = isoDate(d);
  if (tg === 'month') { ui.calendarMonth += dir; if (ui.calendarMonth < 0) { ui.calendarMonth = 11; ui.calendarYear--; } if (ui.calendarMonth > 11) { ui.calendarMonth = 0; ui.calendarYear++; } }
  render();
}

/* Inline / dialog form submissions. */
document.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (e.target.id === 'qa-form') { submitQuickAdd(); return; }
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
      else state.habits.push({ id: uid(), name, desc: String(fd.get('desc') || ''), group: String(fd.get('group') || 'Every day'), icon: 'habit', log: {}, archivedAt: null });
    } else {
      const item = id ? state.countdowns.find((x) => x.id === id) : null;
      let image = String(fd.get('imageData') || item?.image || '');
      const file = fd.get('imageFile');
      if (!image && file?.size) image = await readImage(file, 1200);
      const values = { name, date: String(fd.get('date') || ''), display: String(fd.get('display') || 'days'), bgPreset: String(fd.get('bgPreset') || 'auto'), image };
      if (item) Object.assign(item, values); else state.countdowns.push({ id: uid(), ...values, archivedAt: null });
    }
    save(); $('#task-dialog').close(); render(); toast(kind === 'habit' ? 'Habit saved.' : 'Countdown saved.'); return;
  }
  if (e.target.id === 'preset-form') {
    const form = e.target, fd = new FormData(form), pid = form.dataset.id;
    const existingP = pid ? presetById(pid) : null;
    const pname = String(fd.get('name') || '').trim() || 'Focus timer';
    const pmode = String(fd.get('mode') || 'pomo') === 'stopwatch' ? 'stopwatch' : 'pomo';
    const pduration = clamp(Math.round(Number(fd.get('durationMinutes')) || existingP?.durationMinutes || 25), 1, 480);
    const plinked = String(fd.get('linkedTaskId') || '') || null;
    const picon = String(fd.get('icon') || 'focus');
    let preset = existingP;
    if (preset) Object.assign(preset, { name: pname, mode: pmode, durationMinutes: pduration, linkedTaskId: plinked, icon: picon });
    else { preset = { id: uid(), name: pname, mode: pmode, durationMinutes: pduration, linkedTaskId: plinked, icon: picon, archivedAt: null }; state.focusPresets = state.focusPresets || []; state.focusPresets.push(preset); }
    save(); $('#task-dialog').close(); applyPreset(preset); toast('Timer saved.'); return;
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
  if (el.id === 'qa-due') { if (ui.quickAdd) { ui.quickAdd.due = el.value; renderQa(); } return; }
  if (el.id === 'qa-time') { if (ui.quickAdd) { ui.quickAdd.time = el.value; renderQa(); } return; }
  if (el.dataset.field) { updateField(el.dataset.id, el.dataset.field, el.value); if (el.dataset.field === 'list' || el.dataset.field === 'priority' || el.dataset.field === 'sectionId') render(); return; }
  if (el.dataset.action === 'edit-check') { const t = getTask(el.dataset.id), i = Number(el.dataset.index); if (t?.checks?.[i]) { if (typeof t.checks[i] === 'string') t.checks[i] = { title: t.checks[i], done: false }; t.checks[i].title = el.value.trim(); save(); } return; }
  if (el.dataset.action === 'check-item') { const t = getTask(el.dataset.id), i = Number(el.dataset.index); if (t?.checks?.[i]) { if (typeof t.checks[i] === 'string') t.checks[i] = { title: t.checks[i], done: false }; t.checks[i].done = el.checked; save(); if (ui.selected === t.id) render(); } return; }
  if (el.dataset.action === 'cal-visibility') { el.checked ? ui.calendarHidden.delete(el.dataset.name) : ui.calendarHidden.add(el.dataset.name); render(); return; }
  if (el.id === 'general-default-list') { state.settings.defaultList = el.value || null; save(); toast('Default list saved.'); return; }
  if (el.id === 'fs-from') { ui.focusCustomFrom = el.value || today(); render(); return; }
  if (el.id === 'fs-to') { ui.focusCustomTo = el.value || today(); render(); return; }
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
    if (el.form.id === 'qa-form' && ui.quickAdd) { ui.quickAdd.image = data; ui.qaMenu = null; renderQa(); }
    if (el.form.id === 'custom-form') { el.form.querySelector('.countdown-photo-preview')?.remove(); const img = document.createElement('img'); img.className = 'task-attachment-preview countdown-photo-preview'; img.src = data; el.form.querySelector('.dialog-body').append(img); }
  }
});

/* Live edits inside the persistent detail editor (no re-render, so typing is preserved). */
let richSaveTimer;
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.id === 'bg-c1' || el.id === 'bg-c2' || el.id === 'bg-intensity') {
    state.settings = state.settings || {};
    if (el.id === 'bg-c1') state.settings.bgColor1 = el.value;
    if (el.id === 'bg-c2') state.settings.bgColor2 = el.value;
    if (el.id === 'bg-intensity') { state.settings.bgIntensity = Number(el.value); const v = $('#bg-int-val'); if (v) v.textContent = `${el.value}%`; }
    const amb = ambientVars();
    document.body.style.setProperty('--ambient-1', amb.c1);
    document.body.style.setProperty('--ambient-2', amb.c2);
    document.body.style.setProperty('--ambient-op', String(amb.op));
    clearTimeout(richSaveTimer); richSaveTimer = setTimeout(() => save(), 500);
    return;
  }
  if (ui.quickAdd && el.closest?.('#qa-form')) {
    if (el.name === 'title') ui.quickAdd.title = el.value;
    if (el.name === 'description') ui.quickAdd.description = el.value;
    const btn = el.closest('#qa-form').querySelector('.qa-submit');
    if (btn) btn.disabled = !ui.quickAdd.title.trim();
    return;
  }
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
  if (e.key === 'Escape' && (ui.quickAdd || ui.tasksMenu || ui.tabEdit || ui.mobileMore || ui.calSwitcher || ui.calOverflow || ui.focusMenu || ui.countdownMenu || ui.matrixMenu)) { ui.quickAdd = null; ui.qaMenu = null; ui.tasksMenu = false; ui.tabEdit = false; ui.mobileMore = false; ui.calSwitcher = false; ui.calOverflow = false; ui.focusMenu = false; ui.countdownMenu = false; ui.matrixMenu = false; render(); return; }
  if (e.target.classList?.contains('qa-tag-input') && e.key === 'Enter') {
    e.preventDefault();
    const name = e.target.value.trim();
    if (name && ui.quickAdd) {
      if (!state.tags.some((t) => t.name === name)) state.tags.push({ name, color: TAG_COLORS[state.tags.length % TAG_COLORS.length] });
      if (!ui.quickAdd.tags.includes(name)) ui.quickAdd.tags.push(name);
      save(); renderQa();
    }
    return;
  }
  if (e.target.classList?.contains('tag-input') && e.key === 'Enter') { e.preventDefault(); addTagToTask(e.target.dataset.id, e.target.value.trim()); e.target.value = ''; }
  if (e.target.dataset?.rich === 'title' && e.key === 'Enter') { e.preventDefault(); e.target.blur(); }
  if (e.target.dataset?.action === 'rename-section' && e.key === 'Enter') { e.preventDefault(); e.target.blur(); }
});
document.addEventListener('blur', (e) => {
  if (e.target.dataset?.rich) save();
  if (e.target.dataset?.action === 'rename-section') {
    const list = getList(e.target.dataset.name);
    const sec = list?.sections?.find((s) => s.id === e.target.dataset.id);
    if (!sec) return;
    const next = e.target.innerText.trim();
    if (next && next !== sec.name) { sec.name = next; save(); render(); }
    else if (!next) e.target.textContent = sec.name;
  }
}, true);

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
  const wrap = swipe.row.closest('.task-swipe');
  if (wrap) { wrap.classList.toggle('swipe-r', swipe.dx > 20); wrap.classList.toggle('swipe-l', swipe.dx < -20); }
}, { passive: true });
document.addEventListener('pointerup', () => {
  if (!swipe) return; clearTimeout(pressTimer);
  const s = swipe; swipe = null; if (!s.row) return;
  s.row.style.transform = ''; s.row.classList.remove('swiping');
  s.row.closest('.task-swipe')?.classList.remove('swipe-r', 'swipe-l');
  if (s.axis !== 'x' || !s.moved) return;
  suppressClickUntil = Date.now() + 500;
  if (s.dx > 60) toggleDone(s.id); else if (s.dx < -60) { haptic('tick'); taskActions(s.id); }
});
document.addEventListener('pointercancel', () => { if (!swipe) return; if (swipe.row) { swipe.row.style.transform = ''; swipe.row.classList.remove('swiping'); swipe.row.closest('.task-swipe')?.classList.remove('swipe-r', 'swipe-l'); } swipe = null; clearTimeout(pressTimer); });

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

let pendingRemoteConflict = null;
function conflictDialog(remote) {
  pendingRemoteConflict = remote;
  const d = $('#task-dialog');
  const remoteTasks = Array.isArray(remote?.workspace?.tasks) ? remote.workspace.tasks.length : 0;
  const remoteWhen = remote?.updatedAt ? new Date(remote.updatedAt).toLocaleString() : 'Unknown time';
  d.innerHTML = `<div class="dialog-head"><h2>Sync Conflict</h2><button type="button" class="icon-button" data-close="task-dialog">${ic('close', 17)}</button></div>
  <div class="dialog-body">
    <p class="settings-copy">Both this device and the cloud workspace changed since your last sync. Choose which version to keep.</p>
    <div class="focus-stat"><span>This device</span><strong>${state.tasks.length} tasks</strong></div>
    <div class="focus-stat"><span>Cloud (${esc(remoteWhen)})</span><strong>${remoteTasks} tasks</strong></div>
  </div>
  <div class="dialog-foot">
    <button type="button" class="soft-button" data-action="export">${ic('download', 14)} Backup first</button>
    <button type="button" class="soft-button" data-action="conflict-use-cloud">Use cloud</button>
    <button type="button" class="primary-button" data-action="conflict-keep-local">Keep this device</button>
  </div>`;
  if (!d.open) d.showModal();
}

async function applyCloudResult(remote, allowInteractive) {
  const dirty = localStorage.getItem('daymark-cloud-dirty') === '1';
  const localRev = Number(localStorage.getItem('daymark-sync-revision')) || null;
  const remoteHasData = remote?.workspace && Array.isArray(remote.workspace.tasks);
  const remoteChanged = remote?.revision != null && localRev != null && remote.revision !== localRev;

  if (dirty && remoteHasData && (remoteChanged || localRev == null)) {
    setSyncState('conflict', 'Both local and cloud have unsynced changes.');
    if (allowInteractive) conflictDialog(remote);
    else toast('Sync conflict detected. Open Settings → Private sync to resolve.');
    render();
    return;
  }

  if (dirty) {
    const res = await window.DaymarkCloud.writeV2(state, localRev);
    if (res?.revision != null) localStorage.setItem('daymark-sync-revision', String(res.revision));
    localStorage.setItem('daymark-last-sync', res?.updatedAt || new Date().toISOString());
  } else if (remoteHasData) {
    state = migrate(remote.workspace);
    if (remote.revision != null) localStorage.setItem('daymark-sync-revision', String(remote.revision));
    localStorage.setItem('daymark-last-sync', remote.updatedAt || new Date().toISOString());
    save(true, false);
  } else {
    const res = await window.DaymarkCloud.writeV2(state, remote?.revision ?? null);
    if (res?.revision != null) localStorage.setItem('daymark-sync-revision', String(res.revision));
    localStorage.setItem('daymark-last-sync', res?.updatedAt || new Date().toISOString());
  }
  localStorage.removeItem('daymark-cloud-dirty');
  setSyncState('synced');
  render();
}

async function cloudConnect() {
  const input = $('#sync-password');
  const password = input?.value || localStorage.getItem('daymark-sync-password') || '';
  if (password.length < 16) { toast('Use the private password you set in Supabase SQL.'); input?.focus(); return; }
  window.DaymarkCloud.savePassword(password);
  setSyncState('syncing');
  try {
    const remote = await window.DaymarkCloud.readV2();
    await applyCloudResult(remote, true);
    if (syncMeta().status === 'synced') toast('Daymark synced.');
  } catch (error) {
    setSyncState('error', error.message);
    render();
    toast('Sync could not connect: ' + error.message);
  }
}
async function cloudStartup(manual = false) {
  if (!window.DaymarkCloud?.hasPassword()) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) { setSyncState('offline'); if (manual) toast('You are offline.'); render(); return; }
  setSyncState('syncing');
  try {
    const remote = await window.DaymarkCloud.readV2();
    await applyCloudResult(remote, manual);
    if (manual && syncMeta().status === 'synced') toast('Daymark synced.');
  } catch (error) {
    setSyncState('error', error.message);
    console.warn('Cloud sync unavailable; using local data.', error);
    if (manual) toast('Sync failed: ' + error.message);
    render();
  }
}
window.addEventListener('online', () => { if (window.DaymarkCloud?.hasPassword() && localStorage.getItem('daymark-cloud-dirty') === '1') cloudStartup(false); else render(); });
window.addEventListener('offline', () => { if (window.DaymarkCloud?.hasPassword()) setSyncState('offline'); render(); });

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
    const tStr = `${String(Math.floor(f.stopwatchSeconds / 60)).padStart(2, '0')}:${String(f.stopwatchSeconds % 60).padStart(2, '0')}`;
    const el = $('#timer'); if (el) el.textContent = tStr;
    const cap = $('#capsule-time'); if (cap) cap.textContent = tStr;
    const hand = $('#tick-hand'); if (hand) hand.setAttribute('transform', `rotate(${(f.stopwatchSeconds % 60) * 6} 150 150)`);
    save(false, false); return;
  }
  f.seconds = f.endsAt ? Math.max(0, Math.ceil((f.endsAt - Date.now()) / 1000)) : Math.max(0, f.seconds - 1);
  if (!f.seconds) {
    f.running = false; delete f.endsAt; stopAmbient();
    f.sessions++; f.minutesToday += f.minutes;
    f.records = f.records || [];
    f.records.push({ id: uid(), mode: 'Focus', minutes: f.minutes, at: new Date().toISOString(), taskTitle: getTask(f.taskId)?.title || '', presetId: f.presetId || null, presetName: presetById(f.presetId)?.name || '' });
    if (ui.timer) clearInterval(ui.timer); ui.timer = null;
    haptic('confirm');
    toast('Focus session complete. Take a short break.');
    if (remindersEnabled() && 'Notification' in window && Notification.permission === 'granted') new Notification('Daymark focus', { body: 'Your focus session is complete.' });
    save(); render(); return;
  }
  save(false, false);
  const tStr = `${String(Math.floor(f.seconds / 60)).padStart(2, '0')}:${String(f.seconds % 60).padStart(2, '0')}`;
  const el = $('#timer'); if (el) el.textContent = tStr;
  const cap = $('#capsule-time'); if (cap) cap.textContent = tStr;
  const total = f.minutes * 60;
  const pct = clamp(1 - f.seconds / total, 0, 1);
  const ring = $('.ring-fill');
  if (ring) { const r = 136, circ = 2 * Math.PI * r; ring.setAttribute('stroke-dashoffset', String(circ * (1 - pct))); }
  const comet = $('#focus-comet');
  if (comet) { const r = 136, a = (pct * 360 - 90) * Math.PI / 180; comet.setAttribute('cx', (150 + r * Math.cos(a)).toFixed(1)); comet.setAttribute('cy', (150 + r * Math.sin(a)).toFixed(1)); }
  const orbSub = $('#orb-sub'); if (orbSub) orbSub.textContent = `${Math.round((1 - pct) * 100)}% · Remaining`;
  const liq = $('#liquid-level'); if (liq) liq.style.height = `${clamp((1 - pct) * 100, 4, 96)}%`;
  const dialTicks = $$('.dial-tick');
  if (dialTicks.length) { const lit = Math.round((1 - pct) * 60); dialTicks.forEach((tk, idx) => tk.classList.toggle('lit', idx < lit)); }
}
function toggleTimer() {
  state.focus.running = !state.focus.running;
  haptic('tick');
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
