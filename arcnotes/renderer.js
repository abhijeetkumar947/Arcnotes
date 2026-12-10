(() => {
  'use strict';

  // h = hue and s = surface saturation: the whole app is tinted from these
  const ACCENTS = [
    { name: 'Blue',     c: '#2563eb', d: '#1d4ed8', h: 220, s: 24 },
    { name: 'Orange',   c: '#ea580c', d: '#c2410c', h: 22,  s: 18 },
    { name: 'Burgundy', c: '#d81b60', d: '#b3174f', h: 335, s: 16 },
    { name: 'Slate',    c: '#475569', d: '#334155', h: 215, s: 9  },
    { name: 'Green',    c: '#16a34a', d: '#15803d', h: 145, s: 18 },
    { name: 'Purple',   c: '#7c3aed', d: '#6d28d9', h: 262, s: 22 },
    { name: 'Amber',    c: '#ca8a04', d: '#a16207', h: 40,  s: 18 }
  ];

  // Per-note background colours (Keep style)
  const NOTE_COLORS = [
    { id: 'none',   name: 'Default' },
    { id: 'red',    name: 'Red',    h: 0 },
    { id: 'orange', name: 'Orange', h: 24 },
    { id: 'yellow', name: 'Yellow', h: 46 },
    { id: 'green',  name: 'Green',  h: 140 },
    { id: 'teal',   name: 'Teal',   h: 180 },
    { id: 'blue',   name: 'Blue',   h: 215 },
    { id: 'purple', name: 'Purple', h: 270 },
    { id: 'pink',   name: 'Pink',   h: 330 }
  ];

  /* ---------- Icons (static markup, never built from user text) ---------- */
  const svg = (inner, fill) =>
    `<svg class="i" viewBox="0 0 24 24" fill="${fill || 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const PIN = '<path d="M12 17v5M8 3h8l-1 6 3 4H6l3-4z"/>';
  const FOLDER = '<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>';
  const ICON = {
    notes: svg('<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>'),
    folder: svg(FOLDER),
    folderPlus: svg(FOLDER + '<path d="M12 11v5M9.5 13.5h5"/>'),
    inbox: svg('<path d="M4 13l2.5-8h11L20 13v5a2 2 0 01-2 2H6a2 2 0 01-2-2z"/><path d="M4 13h4l1.5 2.5h5L16 13h4"/>'),
    hash: svg('<path d="M5 9h14M5 15h14M10 4L8 20M16 4l-2 16"/>'),
    pin: svg(PIN),
    pinFill: svg(PIN, 'currentColor'),
    trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3"/>'),
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    more: svg('<circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/>', 'currentColor'),
    edit: svg('<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 7l3 3"/>'),
    grid: svg('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'),
    list: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    palette: svg('<path d="M12 3a9 9 0 100 18c1.1 0 1.8-.9 1.5-1.9-.3-1 .3-2.1 1.4-2.1H17a4 4 0 004-4c0-5-4-10-9-10z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>'),
    save: svg('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
    panel: svg('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>')
  };

  const $ = (id) => document.getElementById(id);
  const els = {};
  [
    'sidebar', 'resizer', 'expandBtn', 'themeBtn', 'popover', 'swatches', 'accentName', 'nav',
    'searchWrap', 'search', 'searchClear', 'viewBtn', 'selbar', 'content', 'heading', 'takebar',
    'pinLabel', 'gridPinned', 'otherLabel', 'gridOthers', 'empty', 'ctx',
    'editorBack', 'editor', 'eTitle', 'eBody', 'eTagbar', 'eTagInput', 'eGroupBtn', 'eGroupLbl',
    'eColorBtn', 'ePinBtn', 'eSaveBtn', 'eDelBtn', 'eStamp', 'eCloseBtn',
    'modal', 'mTitle', 'mText', 'mInput', 'mOk', 'mCancel', 'toast'
  ].forEach((id) => { els[id] = $(id); });
  document.querySelectorAll('[data-icon]').forEach((el) => { el.innerHTML = ICON[el.dataset.icon] || ''; });

  /* ---------- Storage (same keys as before, so existing notes carry over) ---------- */
  const load = (k, fallback) => {
    try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fallback; }
    catch { return fallback; }
  };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  let firstRun = false;
  try { firstRun = localStorage.getItem('arcnotes.notes') === null; } catch {}

  let notes = load('arcnotes.notes', []);
  let groups = load('arcnotes.groups', []);
  if (!Array.isArray(notes)) notes = [];
  if (!Array.isArray(groups)) groups = [];
  groups = groups.filter((g) => g && g.id && typeof g.name === 'string');
  notes.forEach((n) => {
    if (!Array.isArray(n.tags)) n.tags = [];
    if (!n.group || !groups.some((g) => g.id === n.group)) n.group = null;
    if (typeof n.title !== 'string') n.title = '';
    if (typeof n.body !== 'string') n.body = '';
    if (!NOTE_COLORS.some((c) => c.id === n.color)) n.color = 'none';
    n.pinned = !!n.pinned;
    if (typeof n.updated !== 'number') n.updated = Date.now();
  });

  let accent = load('arcnotes.accent', 'Burgundy');
  let sb = load('arcnotes.sidebar', { w: 300, collapsed: false });
  let view = load('arcnotes.view', 'grid');
  let filter = { type: 'all', id: null };   // all | group | tag | none
  let query = '';
  let editing = null;                        // { note, isNew, added }
  let saveTimer = null;
  let toastTimer = null;
  const selected = new Set();

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  function toast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2200);
  }

  /* ---------- Accent theme (tints the whole app) ---------- */
  function hsl(h, s, l) {
    s /= 100; l /= 100;
    const k = (n) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    const x = (v) => Math.round(255 * v).toString(16).padStart(2, '0');
    return '#' + x(f(0)) + x(f(8)) + x(f(4));
  }

  function applyAccent(name) {
    const a = ACCENTS.find((x) => x.name === name) || ACCENTS[2];
    accent = a.name;
    const t = {
      '--accent': a.c,
      '--accent-2': a.d,
      '--bg': hsl(a.h, a.s, 9),
      '--panel': hsl(a.h, a.s, 11.5),
      '--panel-2': hsl(a.h, a.s * 0.95, 14.5),
      '--border': hsl(a.h, a.s * 0.85, 18.5),
      '--text': hsl(a.h, 30, 96),
      '--muted': hsl(a.h, 10, 62),
      '--faint': hsl(a.h, 8, 40),
      '--thumb': hsl(a.h, a.s * 0.8, 26)
    };
    Object.entries(t).forEach(([k, v]) => document.documentElement.style.setProperty(k, v));
    els.accentName.textContent = a.name;
    [...els.swatches.children].forEach((s) => s.classList.toggle('active', s.dataset.name === a.name));
    save('arcnotes.accent', a.name);
    try { window.arcnotes?.setTheme(t['--bg'], t['--text']); } catch {}
  }
  ACCENTS.forEach((a) => {
    const s = document.createElement('div');
    s.className = 'swatch';
    s.style.background = a.c;
    s.dataset.name = a.name;
    s.title = a.name;
    s.onclick = () => applyAccent(a.name);
    els.swatches.appendChild(s);
  });
  els.themeBtn.onclick = (e) => { e.stopPropagation(); hideMenu(); els.popover.classList.toggle('hidden'); };
  document.addEventListener('click', (e) => {
    if (!els.popover.contains(e.target)) els.popover.classList.add('hidden');
  });

  /* ---------- Sidebar resize / collapse ---------- */
  function applySidebar() {
    document.documentElement.style.setProperty('--sidebar-w', sb.w + 'px');
    els.sidebar.classList.toggle('collapsed', sb.collapsed);
    document.body.classList.toggle('sb-collapsed', sb.collapsed);
    els.expandBtn.classList.toggle('hidden', !sb.collapsed);
    if (sb.collapsed) els.popover.classList.add('hidden');
  }
  const saveSidebar = () => save('arcnotes.sidebar', sb);
  const toggleSidebar = () => { sb.collapsed = !sb.collapsed; applySidebar(); saveSidebar(); };
  els.expandBtn.onclick = toggleSidebar;

  els.resizer.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    els.resizer.setPointerCapture(e.pointerId);
    document.body.classList.add('resizing');
  });
  els.resizer.addEventListener('pointermove', (e) => {
    if (!document.body.classList.contains('resizing')) return;
    if (e.clientX < 120) {
      sb.collapsed = true;
    } else {
      sb.collapsed = false;
      sb.w = Math.min(Math.max(240, e.clientX), Math.max(240, Math.min(560, window.innerWidth - 320)));
    }
    applySidebar();
  });
  const endResize = () => {
    if (!document.body.classList.contains('resizing')) return;
    document.body.classList.remove('resizing');
    saveSidebar();
  };
  els.resizer.addEventListener('pointerup', endResize);
  els.resizer.addEventListener('pointercancel', endResize);
  els.resizer.addEventListener('dblclick', toggleSidebar);

  /* ---------- Data helpers ---------- */
  const persist = () => { save('arcnotes.notes', notes); save('arcnotes.groups', groups); };
  const byNewest = (a, b) => b.updated - a.updated;
  const groupById = (id) => groups.find((g) => g.id === id);
  const notesByIds = (ids) => notes.filter((n) => ids.includes(n.id));

  function inFilter(n) {
    if (filter.type === 'group') return n.group === filter.id;
    if (filter.type === 'tag') return n.tags.includes(filter.id);
    if (filter.type === 'none') return !n.group;
    return true;
  }
  function matchesQuery(n) {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const qt = q.replace(/^#+/, '');
    const g = groupById(n.group);
    return n.title.toLowerCase().includes(q) ||
      n.body.toLowerCase().includes(q) ||
      (!!qt && n.tags.some((t) => t.includes(qt))) ||
      (!!g && g.name.toLowerCase().includes(q));
  }

  function noteTint(id) {
    const c = NOTE_COLORS.find((x) => x.id === id);
    if (!c || c.id === 'none') return null;
    return { bg: hsl(c.h, 38, 20), border: hsl(c.h, 34, 32) };
  }

  function afterChange() {
    persist();
    renderAll();
    if (editing) refreshEditorChrome();
  }

  /* ---------- Rendering: sidebar ---------- */
  function counts() {
    const byGroup = new Map(), byTag = new Map();
    let ungrouped = 0;
    notes.forEach((n) => {
      if (n.group) byGroup.set(n.group, (byGroup.get(n.group) || 0) + 1); else ungrouped++;
      n.tags.forEach((t) => byTag.set(t, (byTag.get(t) || 0) + 1));
    });
    return { byGroup, byTag, ungrouped };
  }

  function wireDrop(el, gid) {
    el.addEventListener('dragover', (e) => {
      if ([...e.dataTransfer.types].includes('text/arcnotes')) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        el.classList.add('drop');
      }
    });
    el.addEventListener('dragleave', () => el.classList.remove('drop'));
    el.addEventListener('drop', (e) => {
      e.preventDefault();
      el.classList.remove('drop');
      let ids = [];
      try { ids = JSON.parse(e.dataTransfer.getData('text/arcnotes')); } catch {}
      if (Array.isArray(ids) && ids.length) moveToGroup(ids, gid);
    });
  }

  function navRow(o) {
    const d = document.createElement('div');
    d.className = 'nav-row' + (o.tag ? ' tag' : '') + (o.active ? ' active' : '');
    const ico = document.createElement('span'); ico.className = 'ico'; ico.innerHTML = o.icon;
    const lbl = document.createElement('span'); lbl.className = 'lbl'; lbl.textContent = o.label;
    const cnt = document.createElement('span'); cnt.className = 'cnt' + (o.more ? ' has-more' : ''); cnt.textContent = o.count;
    d.append(ico, lbl, cnt);
    if (o.more) {
      const m = document.createElement('button');
      m.className = 'more'; m.innerHTML = ICON.more; m.title = 'Group options';
      m.onclick = (e) => { e.stopPropagation(); const r = m.getBoundingClientRect(); o.more(r.left, r.bottom + 4); };
      d.appendChild(m);
    }
    d.onclick = o.onClick;
    if (o.onContext) d.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); o.onContext(e.clientX, e.clientY); });
    if (o.drop !== undefined) wireDrop(d, o.drop);
    return d;
  }

  function navHead(label, onAdd, addTitle) {
    const h = document.createElement('div');
    h.className = 'nav-head';
    const s = document.createElement('span'); s.textContent = label; h.appendChild(s);
    if (onAdd) {
      const b = document.createElement('button');
      b.className = 'add'; b.title = addTitle; b.innerHTML = ICON.plus; b.onclick = onAdd;
      h.appendChild(b);
    }
    return h;
  }

  function renderNav() {
    const c = counts();
    const nav = els.nav;
    nav.innerHTML = '';

    nav.appendChild(navRow({
      icon: ICON.notes, label: 'All notes', count: notes.length,
      active: filter.type === 'all', onClick: () => setFilter('all')
    }));

    nav.appendChild(navHead('GROUPS', () => newGroupFlow([]), 'New group'));
    groups.forEach((g) => {
      nav.appendChild(navRow({
        icon: ICON.folder, label: g.name, count: c.byGroup.get(g.id) || 0,
        active: filter.type === 'group' && filter.id === g.id,
        onClick: () => setFilter('group', g.id),
        more: (x, y) => showMenu(x, y, groupMenu(g)),
        onContext: (x, y) => showMenu(x, y, groupMenu(g)),
        drop: g.id
      }));
    });
    if (groups.length && c.ungrouped) {
      nav.appendChild(navRow({
        icon: ICON.inbox, label: 'Ungrouped', count: c.ungrouped,
        active: filter.type === 'none', onClick: () => setFilter('none'), drop: null
      }));
    }
    if (!groups.length) {
      const hint = document.createElement('div');
      hint.className = 'nav-hint';
      hint.textContent = 'Groups keep related notes together. Press + to make one, then drag notes onto it.';
      nav.appendChild(hint);
    }

    if (c.byTag.size) {
      nav.appendChild(navHead('TAGS'));
      [...c.byTag.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .forEach(([t, n]) => {
          nav.appendChild(navRow({
            icon: ICON.hash, label: t, count: n, tag: true,
            active: filter.type === 'tag' && filter.id === t, onClick: () => setFilter('tag', t)
          }));
        });
    }
  }

  function setFilter(type, id) {
    filter = { type, id: id ?? null };
    selected.clear();
    renderAll();
    els.content.scrollTop = 0;
  }

  /* ---------- Rendering: heading, grid, selection bar ---------- */
  function renderHeading() {
    const h = els.heading;
    if (filter.type === 'all') { h.classList.add('hidden'); return; }
    h.classList.remove('hidden');
    h.innerHTML = '';
    let title = '', icon = ICON.folder, g = null;
    if (filter.type === 'group') { g = groupById(filter.id); title = g ? g.name : ''; }
    else if (filter.type === 'tag') { title = '#' + filter.id; icon = ICON.hash; }
    else { title = 'Ungrouped'; icon = ICON.inbox; }
    const total = notes.filter(inFilter).length;

    const ico = document.createElement('span'); ico.className = 'h-ico ic'; ico.innerHTML = icon;
    const t = document.createElement('h2'); t.className = 'h-title'; t.textContent = title;
    const cnt = document.createElement('span'); cnt.className = 'h-count'; cnt.textContent = `${total} note${total === 1 ? '' : 's'}`;
    const sp = document.createElement('span'); sp.className = 'sp';
    h.append(ico, t, cnt, sp);
    if (g) {
      const rn = document.createElement('button'); rn.className = 'tb txt'; rn.innerHTML = ICON.edit + '<span>Rename</span>';
      rn.onclick = () => renameGroup(g);
      const dl = document.createElement('button'); dl.className = 'tb txt danger'; dl.innerHTML = ICON.trash + '<span>Delete group</span>';
      dl.onclick = () => deleteGroup(g);
      h.append(rn, dl);
    }
  }

  function buildCard(n) {
    const d = document.createElement('div');
    d.className = 'card' + (n.pinned ? ' pinned' : '') + (selected.has(n.id) ? ' sel' : '');
    d.dataset.id = n.id;
    d.draggable = true;
    const tint = noteTint(n.color);
    if (tint) { d.style.background = tint.bg; d.style.borderColor = tint.border; }

    const chk = document.createElement('div'); chk.className = 'chk'; chk.innerHTML = ICON.check; chk.title = 'Select';
    chk.addEventListener('click', (e) => { e.stopPropagation(); toggleSel(n.id); });
    const pin = document.createElement('button'); pin.className = 'pinb';
    pin.innerHTML = n.pinned ? ICON.pinFill : ICON.pin; pin.title = n.pinned ? 'Unpin' : 'Pin to top';
    pin.addEventListener('click', (e) => { e.stopPropagation(); togglePin([n.id]); });
    d.append(chk, pin);

    if (n.title.trim()) {
      const t = document.createElement('div'); t.className = 'c-title'; t.textContent = n.title; d.appendChild(t);
    }
    if (n.body.trim()) {
      const b = document.createElement('div'); b.className = 'c-body'; b.textContent = n.body.slice(0, 1200); d.appendChild(b);
    } else if (!n.title.trim()) {
      const e = document.createElement('div'); e.className = 'c-empty'; e.textContent = 'Empty note'; d.appendChild(e);
    }

    const g = groupById(n.group);
    if (g || n.tags.length) {
      const chips = document.createElement('div'); chips.className = 'chips';
      if (g) {
        const c = document.createElement('span'); c.className = 'chip'; c.innerHTML = ICON.folder;
        const s = document.createElement('span'); s.textContent = g.name; c.appendChild(s); chips.appendChild(c);
      }
      n.tags.forEach((t) => {
        const c = document.createElement('span'); c.className = 'chip'; c.textContent = '#' + t; chips.appendChild(c);
      });
      d.appendChild(chips);
    }

    d.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || selected.size) { toggleSel(n.id); return; }
      openEditor(n, false);
    });
    d.addEventListener('dragstart', (e) => {
      const ids = selected.has(n.id) ? [...selected] : [n.id];
      e.dataTransfer.setData('text/arcnotes', JSON.stringify(ids));
      e.dataTransfer.effectAllowed = 'move';
      document.body.classList.add('dragging');
      d.classList.add('dragging');
    });
    d.addEventListener('dragend', () => {
      document.body.classList.remove('dragging');
      d.classList.remove('dragging');
      els.nav.querySelectorAll('.drop').forEach((x) => x.classList.remove('drop'));
    });
    return d;
  }

  function toggleSel(id) {
    if (selected.has(id)) selected.delete(id); else selected.add(id);
    renderMain();
  }

  function renderEmpty(show, icon, title, text) {
    els.empty.classList.toggle('hidden', !show);
    if (!show) return;
    els.empty.innerHTML = '';
    const i = document.createElement('div'); i.className = 'e-ico ic'; i.innerHTML = icon;
    const h = document.createElement('h3'); h.textContent = title;
    const p = document.createElement('p'); p.textContent = text;
    els.empty.append(i, h, p);
  }

  function renderGrid() {
    [...selected].forEach((id) => { if (!notes.some((n) => n.id === id)) selected.delete(id); });
    const vis = notes.filter((n) => inFilter(n) && matchesQuery(n)).sort(byNewest);
    const pinned = vis.filter((n) => n.pinned);
    const others = vis.filter((n) => !n.pinned);

    els.gridPinned.innerHTML = ''; els.gridOthers.innerHTML = '';
    // Each card sits in a cell with a little headroom so its select circle is never clipped by the column
    const cell = (n) => { const w = document.createElement('div'); w.className = 'cw'; w.appendChild(buildCard(n)); return w; };
    pinned.forEach((n) => els.gridPinned.appendChild(cell(n)));
    others.forEach((n) => els.gridOthers.appendChild(cell(n)));
    els.gridPinned.classList.toggle('list', view === 'list');
    els.gridOthers.classList.toggle('list', view === 'list');
    els.pinLabel.classList.toggle('hidden', !pinned.length);
    els.otherLabel.classList.toggle('hidden', !(pinned.length && others.length));
    document.body.classList.toggle('selecting', selected.size > 0);

    if (!vis.length) {
      if (!notes.length) renderEmpty(true, ICON.notes, 'Notes you add appear here', 'Click “Take a note…” above to write your first note. Make groups in the sidebar to keep things tidy.');
      else if (query.trim()) renderEmpty(true, ICON.search, 'No matching notes', 'Try a different word, or clear the search.');
      else if (filter.type === 'group') renderEmpty(true, ICON.folder, 'This group is empty', 'Drag notes onto it in the sidebar, or open a note and use its Group button.');
      else renderEmpty(true, ICON.hash, 'Nothing here yet', 'No notes match this view.');
    } else renderEmpty(false);
  }

  function renderSelbar() {
    const on = selected.size > 0;
    els.selbar.classList.toggle('hidden', !on);
    els.searchWrap.classList.toggle('hidden', on);
    if (!on) return;
    const ids = [...selected];
    const list = notesByIds(ids);
    const allPinned = list.length && list.every((n) => n.pinned);
    els.selbar.innerHTML = '';
    const mk = (cls, html, title, onClick) => {
      const b = document.createElement('button'); b.className = cls; b.innerHTML = html; b.title = title;
      b.onclick = onClick; return b;
    };
    const cnt = document.createElement('span'); cnt.className = 'count'; cnt.textContent = `${ids.length} selected`;
    const sp = document.createElement('span'); sp.className = 'sp';
    els.selbar.append(
      mk('tb', ICON.close, 'Clear selection (Esc)', () => { selected.clear(); renderMain(); }),
      cnt, sp,
      mk('tb txt', (allPinned ? ICON.pinFill : ICON.pin) + `<span>${allPinned ? 'Unpin' : 'Pin'}</span>`, 'Pin', () => togglePin(ids)),
      mk('tb txt', ICON.folder + '<span>Group</span>', 'Move to group', (e) => {
        const r = e.currentTarget.getBoundingClientRect(); showMenu(r.left, r.bottom + 6, groupMenuItems(ids));
      }),
      mk('tb txt', ICON.palette + '<span>Colour</span>', 'Colour', (e) => {
        const r = e.currentTarget.getBoundingClientRect(); showMenu(r.left, r.bottom + 6, colorItems(ids));
      }),
      mk('tb txt danger', ICON.trash + '<span>Delete</span>', 'Delete', () => deleteNotes(ids))
    );
  }

  function renderViewBtn() {
    els.viewBtn.innerHTML = view === 'grid' ? ICON.list : ICON.grid;
    els.viewBtn.title = view === 'grid' ? 'List view' : 'Grid view';
  }

  function renderMain() { renderHeading(); renderGrid(); renderSelbar(); }
  function renderAll() {
    if (filter.type === 'group' && !groupById(filter.id)) filter = { type: 'all', id: null };
    if (filter.type === 'tag' && !notes.some((n) => n.tags.includes(filter.id))) filter = { type: 'all', id: null };
    renderNav(); renderMain();
  }

  els.viewBtn.onclick = () => { view = view === 'grid' ? 'list' : 'grid'; save('arcnotes.view', view); renderViewBtn(); renderGrid(); };
  els.search.addEventListener('input', () => {
    query = els.search.value;
    els.searchClear.classList.toggle('hidden', !query);
    renderGrid();
  });
  els.searchClear.onclick = () => { els.search.value = ''; query = ''; els.searchClear.classList.add('hidden'); renderGrid(); els.search.focus(); };

  /* ---------- Dialog (confirm / prompt) ---------- */
  let dlg = null;
  function dialog({ title, text = '', input = null, ok = 'OK', danger = false }) {
    return new Promise((resolve) => {
      els.mTitle.textContent = title;
      els.mText.textContent = text;
      els.mText.classList.toggle('hidden', !text);
      els.mInput.classList.toggle('hidden', input === null);
      if (input !== null) { els.mInput.value = input.value || ''; els.mInput.placeholder = input.placeholder || ''; }
      els.mOk.textContent = ok;
      els.mOk.classList.toggle('danger', danger);
      els.mOk.classList.toggle('primary', !danger);
      els.modal.classList.remove('hidden');
      dlg = { resolve, hasInput: input !== null };
      if (input !== null) { els.mInput.focus(); els.mInput.select(); } else els.mCancel.focus();
    });
  }
  function closeDialog(val) {
    if (!dlg) return;
    const d = dlg; dlg = null;
    els.modal.classList.add('hidden');
    d.resolve(val);
  }
  els.mOk.onclick = () => { if (dlg) closeDialog(dlg.hasInput ? els.mInput.value.trim() : true); };
  els.mCancel.onclick = () => { if (dlg) closeDialog(dlg.hasInput ? null : false); };
  els.mInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); els.mOk.click(); } });
  els.modal.addEventListener('mousedown', (e) => { if (e.target === els.modal) els.mCancel.click(); });

  /* ---------- Note + group actions ---------- */
  function togglePin(ids) {
    const list = notesByIds(ids);
    const all = list.length && list.every((n) => n.pinned);
    list.forEach((n) => { n.pinned = !all; });
    afterChange();
  }

  function setColor(ids, cid) {
    notesByIds(ids).forEach((n) => { n.color = cid; });
    afterChange();
  }

  function moveToGroup(ids, gid) {
    const g = gid ? groupById(gid) : null;
    const list = notesByIds(ids);
    list.forEach((n) => { n.group = g ? g.id : null; });
    selected.clear();
    afterChange();
    const k = list.length;
    toast(g ? `Moved ${k} note${k === 1 ? '' : 's'} to ${g.name}` : `Removed ${k} note${k === 1 ? '' : 's'} from group`);
  }

  async function newGroupFlow(ids) {
    const name = await dialog({ title: 'New group', input: { placeholder: 'Group name' }, ok: 'Create' });
    if (!name) return;
    const g = { id: uid(), name: name.slice(0, 60) };
    groups.push(g);
    notesByIds(ids).forEach((n) => { n.group = g.id; });
    selected.clear();
    afterChange();
    toast(ids.length ? `Group “${g.name}” created` : `Group “${g.name}” created. Drag notes onto it`);
  }

  async function renameGroup(g) {
    const name = await dialog({ title: 'Rename group', input: { value: g.name, placeholder: 'Group name' }, ok: 'Rename' });
    if (!name) return;
    g.name = name.slice(0, 60);
    afterChange();
  }

  async function deleteGroup(g) {
    const k = notes.filter((n) => n.group === g.id).length;
    const ok = await dialog({
      title: 'Delete group?',
      text: `“${g.name}” will be removed. Its ${k} note${k === 1 ? '' : 's'} will be kept and moved to Ungrouped.`,
      ok: 'Delete group', danger: true
    });
    if (!ok) return;
    notes.forEach((n) => { if (n.group === g.id) n.group = null; });
    groups = groups.filter((x) => x !== g);
    afterChange();
    toast('Group deleted, notes kept');
  }

  async function renameNote(n) {
    const name = await dialog({ title: 'Rename note', input: { value: n.title, placeholder: 'Title' }, ok: 'Rename' });
    if (name === null || name === false) return;
    n.title = name; n.updated = Date.now();
    afterChange();
  }

  async function deleteNotes(ids) {
    const list = notesByIds(ids);
    if (!list.length) return;
    const one = list.length === 1;
    const ok = await dialog({
      title: one ? 'Delete note?' : `Delete ${list.length} notes?`,
      text: one
        ? `“${list[0].title || 'Untitled'}” will be permanently deleted. This can't be undone.`
        : `These ${list.length} notes will be permanently deleted. This can't be undone.`,
      ok: 'Delete', danger: true
    });
    if (!ok) return;
    const gone = new Set(ids);
    if (editing && gone.has(editing.note.id)) closeEditor(true);
    notes = notes.filter((n) => !gone.has(n.id));
    selected.clear();
    afterChange();
    toast(one ? 'Note deleted' : `${list.length} notes deleted`);
  }

  function duplicate(n) {
    const c = { ...n, id: uid(), title: (n.title || 'Untitled') + ' copy', tags: [...n.tags], pinned: false, updated: Date.now() };
    notes.unshift(c);
    afterChange();
    toast('Note duplicated');
  }

  async function copyText(n) {
    try { await navigator.clipboard.writeText(n.body); }
    catch {
      const t = document.createElement('textarea');
      t.value = n.body; document.body.appendChild(t); t.select();
      document.execCommand('copy'); t.remove();
    }
    toast('Text copied');
  }

  async function saveToPc(n) {
    if (!window.arcnotes) { toast('Saving to PC works in the desktop app'); return; }
    try {
      const r = await window.arcnotes.saveNote(n.title || 'Untitled', n.body);
      if (r && r.ok) toast('Saved to PC');
      else if (!r || !r.canceled) toast('Could not save file');
    } catch { toast('Could not save file'); }
  }

  /* ---------- Menus ---------- */
  function groupMenuItems(ids, current) {
    const items = [{ label: 'New group…', action: () => newGroupFlow(ids) }];
    if (groups.length) items.push('sep');
    groups.forEach((g) => items.push({
      label: g.name, hint: current === g.id ? '✓' : '', action: () => moveToGroup(ids, g.id)
    }));
    items.push('sep', { label: 'No group', hint: current === null ? '✓' : '', action: () => moveToGroup(ids, null) });
    return items;
  }
  function colorItems(ids, current) {
    return [{ swatches: true, current, onPick: (cid) => setColor(ids, cid) }];
  }
  function groupMenu(g) {
    return [
      { label: 'Rename group', action: () => renameGroup(g) },
      { label: 'Delete group', hint: 'keeps notes', danger: true, action: () => deleteGroup(g) }
    ];
  }
  function cardMenu(n) {
    return [
      { label: 'Open', action: () => openEditor(n, false) },
      { label: n.pinned ? 'Unpin' : 'Pin to top', action: () => togglePin([n.id]) },
      { label: 'Rename', action: () => renameNote(n) },
      { label: 'Group', submenu: groupMenuItems([n.id], n.group) },
      { label: 'Colour', submenu: colorItems([n.id], n.color) },
      { label: 'Duplicate', action: () => duplicate(n) },
      { label: 'Copy text', action: () => copyText(n) },
      'sep',
      { label: 'Save to PC…', hint: 'Ctrl+S', action: () => saveToPc(n) },
      'sep',
      { label: 'Delete', danger: true, action: () => deleteNotes([n.id]) }
    ];
  }
  function multiMenu(ids) {
    const list = notesByIds(ids);
    const all = list.every((n) => n.pinned);
    return [
      { label: all ? 'Unpin' : 'Pin to top', action: () => togglePin(ids) },
      { label: 'Group', submenu: groupMenuItems(ids) },
      { label: 'Colour', submenu: colorItems(ids) },
      'sep',
      { label: `Delete ${ids.length} notes`, danger: true, action: () => deleteNotes(ids) },
      'sep',
      { label: 'Clear selection', hint: 'Esc', action: () => { selected.clear(); renderMain(); } }
    ];
  }

  function hideMenu() { els.ctx.classList.add('hidden'); }

  function buildItems(parent, items) {
    items.forEach((it) => {
      if (it === 'sep') {
        const s = document.createElement('div'); s.className = 'ctx-sep'; parent.appendChild(s); return;
      }
      if (it.swatches) {
        const row = document.createElement('div'); row.className = 'ctx-swatches';
        NOTE_COLORS.forEach((c) => {
          const b = document.createElement('button');
          b.className = 'sw' + (c.id === 'none' ? ' none' : '') + (it.current === c.id ? ' on' : '');
          b.title = c.name;
          if (c.id !== 'none') b.style.background = hsl(c.h, 55, 46);
          b.addEventListener('mousedown', (e) => e.preventDefault());
          b.addEventListener('click', (e) => { e.stopPropagation(); hideMenu(); it.onPick(c.id); });
          row.appendChild(b);
        });
        parent.appendChild(row);
        return;
      }
      const d = document.createElement('div');
      d.className = 'ctx-item' + (it.danger ? ' danger' : '') + (it.disabled ? ' disabled' : '') + (it.submenu ? ' has-sub' : '');
      const l = document.createElement('span'); l.textContent = it.label; d.appendChild(l);
      if (it.submenu || it.hint) {
        const h = document.createElement('span'); h.className = 'ctx-hint';
        h.textContent = it.submenu ? '›' : it.hint; d.appendChild(h);
      }
      d.addEventListener('mousedown', (e) => e.preventDefault());
      if (it.submenu) {
        const sub = document.createElement('div'); sub.className = 'ctx-sub';
        buildItems(sub, it.submenu); d.appendChild(sub);
      } else {
        d.addEventListener('click', (e) => { e.stopPropagation(); hideMenu(); it.action(); });
      }
      parent.appendChild(d);
    });
  }

  let ctxScroll = 0;
  function showMenu(x, y, items) {
    els.popover.classList.add('hidden');
    ctxScroll = els.content.scrollTop;
    els.ctx.innerHTML = '';
    buildItems(els.ctx, items);
    els.ctx.classList.remove('hidden');
    const r = els.ctx.getBoundingClientRect();
    const left = Math.max(6, Math.min(x, window.innerWidth - r.width - 6));
    els.ctx.style.left = left + 'px';
    els.ctx.style.top = Math.max(6, Math.min(y, window.innerHeight - r.height - 6)) + 'px';
    els.ctx.classList.toggle('flip', left + r.width + 210 > window.innerWidth);
  }

  els.content.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const card = e.target.closest('.card');
    if (!card) {
      showMenu(e.clientX, e.clientY, [
        { label: 'New note', hint: 'Ctrl+N', action: newNote },
        { label: 'New group', action: () => newGroupFlow([]) }
      ]);
      return;
    }
    const n = notes.find((x) => x.id === card.dataset.id);
    if (!n) return;
    if (selected.size > 1 && selected.has(n.id)) { showMenu(e.clientX, e.clientY, multiMenu([...selected])); return; }
    if (selected.size) { selected.clear(); renderMain(); }
    showMenu(e.clientX, e.clientY, cardMenu(n));
  });
  els.nav.addEventListener('contextmenu', (e) => { e.preventDefault(); });

  document.addEventListener('mousedown', (e) => { if (!els.ctx.contains(e.target)) hideMenu(); });
  window.addEventListener('blur', hideMenu);
  window.addEventListener('resize', hideMenu);
  // Close the menu only if the list really moved since it opened
  els.content.addEventListener('scroll', () => { if (Math.abs(els.content.scrollTop - ctxScroll) > 2) hideMenu(); });

  /* ---------- Editor popup ---------- */
  const normTag = (s) =>
    s.toLowerCase().trim().replace(/^#+/, '').replace(/\s+/g, '-')
      .replace(/[^\p{L}\p{N}_-]/gu, '').slice(0, 24);

  function newNote() {
    if (editing) closeEditor();
    const n = {
      id: uid(), title: '', body: '',
      tags: filter.type === 'tag' ? [filter.id] : [],
      group: filter.type === 'group' ? filter.id : null,
      color: 'none', pinned: false, updated: Date.now()
    };
    openEditor(n, true);
  }

  function ensureAdded() {
    if (editing && !editing.added) { notes.unshift(editing.note); editing.added = true; }
  }

  function openEditor(n, isNew) {
    if (editing) closeEditor();
    hideMenu();
    editing = { note: n, isNew: !!isNew, added: !isNew };
    els.eTitle.value = n.title;
    els.eBody.value = n.body;
    els.eTagInput.value = '';
    refreshEditorChrome();
    els.editorBack.classList.remove('hidden');
    els.eBody.focus();
    els.eBody.setSelectionRange(els.eBody.value.length, els.eBody.value.length);
  }

  function refreshEditorChrome() {
    if (!editing) return;
    const n = editing.note;
    const tint = noteTint(n.color);
    els.editor.style.background = tint ? tint.bg : '';
    els.editor.style.borderColor = tint ? tint.border : '';
    const g = groupById(n.group);
    els.eGroupLbl.textContent = g ? g.name : 'No group';
    els.ePinBtn.innerHTML = n.pinned ? ICON.pinFill : ICON.pin;
    els.ePinBtn.classList.toggle('on', n.pinned);
    els.ePinBtn.title = n.pinned ? 'Unpin' : 'Pin to top';
    els.eStamp.textContent = editing.added
      ? 'Edited ' + new Date(n.updated).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
      : 'New note';
    renderEditorTags();
  }

  function renderEditorTags() {
    els.eTagbar.querySelectorAll('.tag-chip').forEach((c) => c.remove());
    if (!editing) return;
    editing.note.tags.forEach((t) => {
      const chip = document.createElement('span'); chip.className = 'tag-chip';
      const hash = document.createElement('span'); hash.className = 'hash'; hash.textContent = '#';
      const txt = document.createElement('span'); txt.textContent = t;
      const x = document.createElement('button'); x.className = 'x'; x.textContent = '×'; x.title = 'Remove tag';
      x.onclick = () => removeTag(t);
      chip.append(hash, txt, x);
      els.eTagbar.insertBefore(chip, els.eTagInput);
    });
  }

  function commitTag() {
    if (!editing) return;
    const t = normTag(els.eTagInput.value);
    els.eTagInput.value = '';
    if (!t) return;
    ensureAdded();
    const n = editing.note;
    if (!n.tags.includes(t)) { n.tags.push(t); n.updated = Date.now(); afterChange(); }
  }
  function removeTag(t) {
    if (!editing) return;
    const n = editing.note;
    n.tags = n.tags.filter((x) => x !== t);
    n.updated = Date.now();
    afterChange();
  }
  els.eTagInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ',' || e.key === ' ') { e.preventDefault(); commitTag(); }
    else if (e.key === 'Backspace' && !els.eTagInput.value && editing && editing.note.tags.length) {
      removeTag(editing.note.tags[editing.note.tags.length - 1]);
    }
  });
  els.eTagInput.addEventListener('blur', commitTag);

  // Typing saves automatically a moment after you stop
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      persist();
      renderAll();
      if (editing) refreshEditorChrome();
    }, 250);
  }
  els.eTitle.addEventListener('input', () => {
    if (!editing) return;
    ensureAdded(); editing.note.title = els.eTitle.value; editing.note.updated = Date.now(); scheduleSave();
  });
  els.eBody.addEventListener('input', () => {
    if (!editing) return;
    ensureAdded(); editing.note.body = els.eBody.value; editing.note.updated = Date.now(); scheduleSave();
  });
  els.eTitle.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); els.eBody.focus(); } });
  els.eBody.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {   // Tab inserts 4 spaces (handy for code)
      e.preventDefault();
      const s = els.eBody.selectionStart, en = els.eBody.selectionEnd;
      els.eBody.setRangeText('    ', s, en, 'end');
      els.eBody.dispatchEvent(new Event('input'));
    }
  });

  function closeEditor(skipSave) {
    if (!editing) return;
    clearTimeout(saveTimer); saveTimer = null;
    const e = editing; editing = null;
    els.editorBack.classList.add('hidden');
    if (!skipSave) {
      const n = e.note;
      // A brand-new note that was left empty is discarded
      if (e.isNew && e.added && !n.title.trim() && !n.body.trim() && !n.tags.length) {
        notes = notes.filter((x) => x !== n);
      }
      persist();
      renderAll();
    }
  }

  els.takebar.onclick = newNote;
  els.eCloseBtn.onclick = () => closeEditor();
  els.editorBack.addEventListener('mousedown', (e) => { if (e.target === els.editorBack) closeEditor(); });
  els.ePinBtn.onclick = () => { if (!editing) return; ensureAdded(); togglePin([editing.note.id]); };
  els.eGroupBtn.onclick = () => {
    if (!editing) return;
    ensureAdded();
    const r = els.eGroupBtn.getBoundingClientRect();
    showMenu(r.left, r.top - 8 - Math.min(40 * (groups.length + 3), 300), groupMenuItems([editing.note.id], editing.note.group));
  };
  els.eColorBtn.onclick = () => {
    if (!editing) return;
    ensureAdded();
    const r = els.eColorBtn.getBoundingClientRect();
    showMenu(r.left, r.top - 96, colorItems([editing.note.id], editing.note.color));
  };
  els.eSaveBtn.onclick = () => { if (editing) saveToPc(editing.note); };
  els.eDelBtn.onclick = () => {
    if (!editing) return;
    if (!editing.added) { closeEditor(true); return; }
    deleteNotes([editing.note.id]);
  };

  /* ---------- Keyboard ---------- */
  const typing = (t) => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA');

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (dlg) { els.mCancel.click(); return; }
      if (!els.ctx.classList.contains('hidden')) { hideMenu(); return; }
      if (!els.popover.classList.contains('hidden')) { els.popover.classList.add('hidden'); return; }
      if (editing) { closeEditor(); return; }
      if (selected.size) { selected.clear(); renderMain(); }
      return;
    }
    if (dlg) return;
    if (e.key === 'Delete' && selected.size && !typing(e.target)) { deleteNotes([...selected]); return; }
    if (!e.ctrlKey) return;
    const k = e.key.toLowerCase();
    if (k === 'n') { e.preventDefault(); newNote(); }
    else if (k === 's') { e.preventDefault(); if (editing) saveToPc(editing.note); }
    else if (k === 'f') { e.preventDefault(); if (editing) closeEditor(); els.search.focus(); els.search.select(); }
    else if (k === 'b') { e.preventDefault(); toggleSidebar(); }
  });

  /* ---------- Init ---------- */
  applyAccent(accent);
  applySidebar();
  renderViewBtn();
  if (firstRun && !notes.length) {
    notes.push({
      id: uid(), title: 'Welcome to ArcNotes',
      body: 'Click “Take a note…” (or press Ctrl+N) to write a note. Click any card to open it.\n\nGroups are in the sidebar: press + to make one, then drag notes onto it. Right-click a note for Group, Colour, Pin, Rename and more.\nCtrl+click cards to select several, then group, colour or delete them together.\nAdd #tags inside a note and click a tag in the sidebar to filter.\n\nCtrl+N  new note\nCtrl+F  search\nCtrl+S  save the open note to a file on your PC\nCtrl+B  hide / show the sidebar',
      tags: ['welcome'], group: null, color: 'none', pinned: false, updated: Date.now()
    });
  }
  persist();
  renderAll();
})();
