const EPIC_CLIENT_ID = 'ec684b8c687f479fadea3cb2ad83f5c6';
const EPIC_AUTH_URL = `https://www.epicgames.com/id/api/redirect?clientId=${EPIC_CLIENT_ID}&responseType=code`;
const DEFAULT_BACKEND_URL = 'https://api.domafnlocker.us.ci';

const RARITY_VAR = {
  common: '--common', uncommon: '--uncommon', rare: '--rare',
  epic: '--epic', legendary: '--legendary', mythic: '--mythic'
};

const CATEGORY_LABEL = {
  outfits: 'Skin', backpacks: 'Zaino', pickaxes: 'Piccone',
  gliders: 'Deltaplano', contrails: 'Scia', wraps: 'Wrap',
  music: 'Musica', loadingscreens: 'Schermata', emotes: 'Emote'
};

let currentLocker = null;
let currentCategory = 'outfits';

function getBackendUrl() {
  return localStorage.getItem('fnlocker_backend') || DEFAULT_BACKEND_URL;
}

function setStatus(msg, kind) {
  const el = document.getElementById('statusMsg');
  el.textContent = msg;
  el.className = 'status' + (kind ? ' ' + kind : '');
}

function initEpicLink() {
  document.getElementById('epicAuthLink').href = EPIC_AUTH_URL;
}

function initSettings() {
  const panel = document.getElementById('settingsPanel');
  const input = document.getElementById('backendUrlInput');
  input.value = getBackendUrl();

  document.getElementById('settingsBtn').addEventListener('click', () => {
    panel.classList.toggle('hidden');
  });
  document.getElementById('saveBackendUrl').addEventListener('click', () => {
    const val = input.value.trim().replace(/\/$/, '') || DEFAULT_BACKEND_URL;
    localStorage.setItem('fnlocker_backend', val);
    panel.classList.add('hidden');
    setStatus('Indirizzo backend salvato.', 'ok');
  });
}

async function submitCode(e) {
  e.preventDefault();
  const code = document.getElementById('codeInput').value.trim();
  const backend = getBackendUrl();
  const btn = document.getElementById('submitBtn');

  if (!backend) {
    setStatus('Imposta prima l\'indirizzo del backend dalle impostazioni (⚙).', 'error');
    return;
  }
  if (!code) {
    setStatus('Incolla il codice ottenuto da Epic Games.', 'error');
    return;
  }

  btn.disabled = true;
  setStatus('Recupero in corso…');

  try {
    const res = await fetch(`${backend}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ authorizationCode: code })
    });
    const data = await res.json();

    if (!res.ok) {
      setStatus(data.message || 'Errore durante il login.', 'error');
      return;
    }

    setStatus('Armadietto caricato.', 'ok');
    renderAccount(data);
  } catch (err) {
    setStatus('Impossibile contattare il backend. Controlla l\'indirizzo e che sia raggiungibile.', 'error');
  } finally {
    btn.disabled = false;
  }
}

function renderAccount(data) {
  document.getElementById('displayName').textContent = data.displayName;
  document.getElementById('dashboard').classList.remove('hidden');
  renderStats(data.stats);
  currentLocker = data.locker;
  renderLoadoutStrip(data.locker);
  applyAccountName(data);
  renderGrid(currentCategory);
  document.getElementById('dashboard').scrollIntoView({ behavior: 'smooth' });
}

function renderStats(stats) {
  const row = document.getElementById('statsRow');
  row.innerHTML = '';

  if (!stats) {
    row.innerHTML = '<p class="empty-note">Statistiche non disponibili per questo account (profilo privato o nessuna partita registrata).</p>';
    return;
  }

  const entries = [
    ['Vittorie', stats.wins ?? 0],
    ['Partite', stats.matches ?? 0],
    ['Eliminazioni', stats.kills ?? 0],
    ['K/D', (stats.kd ?? 0).toFixed ? stats.kd.toFixed(2) : stats.kd],
    ['Win rate', `${(stats.winRate ?? 0).toFixed ? stats.winRate.toFixed(1) : stats.winRate}%`],
    ['Top 10', stats.top10 ?? stats.minutesPlayed ?? '—']
  ];

  for (const [label, value] of entries) {
    const div = document.createElement('div');
    div.className = 'stat';
    div.innerHTML = `<span class="value">${value}</span><span class="label">${label}</span>`;
    row.appendChild(div);
  }
}

function renderLoadoutStrip(locker) {
  const slots = document.querySelectorAll('#loadoutStrip .slot');
  const order = ['outfits', 'backpacks', 'pickaxes', 'gliders', 'contrails', 'wraps', 'emotes'];
  slots.forEach((slot, i) => {
    const cat = order[i];
    const item = (locker[cat] || [])[0];
    const iconWrap = slot.querySelector('.slot-icon');
    if (item && item.icon) {
      slot.classList.add('filled');
      slot.style.setProperty('--rarity', `var(${RARITY_VAR[item.rarity] || '--common'})`);
      iconWrap.innerHTML = `<img src="${item.icon}" alt="${item.name}" />`;
    }
  });
}

/* ===== Armadietto: ricerca, filtri, dettagli stili, esportazione ===== */
const RARITY_LABEL = { common: 'Comune', uncommon: 'Non comune', rare: 'Raro', epic: 'Epico', legendary: 'Leggendario', mythic: 'Mitico' };
const SECTION_TITLE = { outfits: 'Skin', backpacks: 'Zaini', pickaxes: 'Picconi', gliders: 'Deltaplani', contrails: 'Scie', wraps: 'Wrap', music: 'Musica', loadingscreens: 'Schermate', emotes: 'Emote' };
const EXP = { P: 32, HEAD: 104, SEC: 48, GAP: 8, NAME: 30 };
const filters = { q: '', rarity: 'all', pass: 'all' };
let accountName = '';
let shownItems = [];
let lastFocus = null;

const $ = (id) => document.getElementById(id);
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
const rarityText = (r) => RARITY_LABEL[r] || r || '—';
const rarityRank = (r) => { const i = Object.keys(RARITY_LABEL).indexOf(r); return i < 0 ? 99 : i; };
const rarityColor = (r) => getComputedStyle(document.documentElement).getPropertyValue(RARITY_VAR[r] || '--common').trim() || '#b7bcc6';

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('show'), 3200);
}

/* true / false / null (dato non disponibile dal backend) */
function passState(item) {
  const v = item.battlePass ?? item.battlepass ?? item.isBattlePass ?? item.bp;
  if (typeof v === 'boolean') return v;
  const parts = [item.source, item.introduction && item.introduction.text, item.set && item.set.text, item.gameplayTags, item.tags];
  if (item.source == null && !item.gameplayTags && !item.tags) return null;
  const txt = parts.flat().filter(Boolean).map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' ').toLowerCase();
  return /battle ?pass|pass battaglia/.test(txt);
}

/* Normalizza gli stili: accetta item.styles oppure item.variants (anche formato fortnite-api) */
function getStyles(item) {
  const out = [];
  for (const s of item.styles || item.variants || []) {
    if (Array.isArray(s.options)) s.options.forEach((o) => out.push({ group: s.channel || s.type || '', name: o.name || o.tag, icon: o.image || o.icon, owned: o.owned }));
    else out.push({ group: s.channel || '', name: s.name || s.tag, icon: s.image || s.icon, owned: s.owned });
  }
  return out.filter((s) => s.name || s.icon);
}

function visibleItems(cat, useFilters = true) {
  const items = (currentLocker && currentLocker[cat]) || [];
  if (!useFilters) return items;
  const q = filters.q.trim().toLowerCase();
  return items.filter((i) =>
    (!q || (i.name || '').toLowerCase().includes(q)) &&
    (filters.rarity === 'all' || i.rarity === filters.rarity) &&
    (filters.pass === 'all' || (filters.pass === 'yes') === (passState(i) === true)));
}

function refreshFilterUI() {
  const items = (currentLocker && currentLocker[currentCategory]) || [];
  const rs = [...new Set(items.map((i) => i.rarity).filter(Boolean))].sort((a, b) => rarityRank(a) - rarityRank(b));
  if (!rs.includes(filters.rarity)) filters.rarity = 'all';
  const sel = $('rarityFilter');
  sel.innerHTML = '';
  sel.appendChild(new Option('Tutte le rarità', 'all'));
  rs.forEach((r) => sel.appendChild(new Option(rarityText(r), r)));
  sel.value = filters.rarity;
  const hasPass = items.some((i) => passState(i) !== null);
  $('passFilter').classList.toggle('hidden', !hasPass);
  if (!hasPass) { filters.pass = 'all'; $('passFilter').value = 'all'; }
}

function updateTabCounts() {
  document.querySelectorAll('#tabs .tab').forEach((t) => {
    let c = t.querySelector('.count');
    if (!c) { c = el('span', 'count'); t.appendChild(c); }
    c.textContent = ((currentLocker || {})[t.dataset.cat] || []).length;
  });
}

function applyAccountName(data) {
  accountName = data.displayName || '';
  const title = `Armadietto di ${accountName}`;
  $('lockerTitle').textContent = title;
  const h1 = document.querySelector('.hero-text h1');
  if (h1) h1.textContent = title;
  document.title = title;
  Object.assign(filters, { q: '', rarity: 'all', pass: 'all' });
  $('searchInput').value = '';
  $('passFilter').value = 'all';
  updateTabCounts();
  refreshFilterUI();
}

function renderGrid(category) {
  const grid = $('lockerGrid');
  const all = (currentLocker && currentLocker[category]) || [];
  shownItems = visibleItems(category);
  grid.innerHTML = '';
  $('resultCount').textContent = shownItems.length === all.length ? `${all.length} oggetti` : `${shownItems.length} di ${all.length} oggetti`;

  if (!shownItems.length) {
    grid.appendChild(el('p', 'empty-note', all.length ? 'Nessun risultato con questi filtri.' : 'Nessun oggetto in questa categoria.'));
    return;
  }

  const frag = document.createDocumentFragment();
  shownItems.forEach((item, i) => {
    const card = el('button', 'item-card');
    card.type = 'button';
    card.dataset.i = i;
    card.style.setProperty('--rarity', `var(${RARITY_VAR[item.rarity] || '--common'})`);

    const thumb = el('div', 'thumb');
    if (item.icon) {
      const img = new Image();
      img.alt = item.name || '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.onload = () => img.classList.add('loaded');
      img.src = item.icon;
      if (img.complete && img.naturalWidth) img.classList.add('loaded');
      thumb.appendChild(img);
    }
    const n = getStyles(item).length;
    if (n > 1) thumb.appendChild(el('span', 'badge', `${n} stili`));
    card.appendChild(thumb);

    const meta = el('div', 'meta');
    meta.appendChild(el('span', 'name', item.name || ''));
    meta.appendChild(el('span', 'rarity', rarityText(item.rarity)));
    card.appendChild(meta);
    frag.appendChild(card);
  });
  grid.appendChild(frag);
  grid.classList.remove('swap');
  void grid.offsetWidth;
  grid.classList.add('swap');
}

function initTabs() {
  $('tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('.tab');
    if (!btn) return;
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    btn.classList.add('active');
    currentCategory = btn.dataset.cat;
    refreshFilterUI();
    renderGrid(currentCategory);
    btn.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  });
}

/* ---------- Dettaglio oggetto + stili ---------- */
function openModal(item) {
  if (!item) return;
  lastFocus = document.activeElement;
  const m = $('modal');
  const img = $('mImg');
  $('mName').textContent = item.name || '';
  img.src = item.icon || '';
  img.style.visibility = item.icon ? '' : 'hidden';
  $('modalSheet').style.setProperty('--rarity', `var(${RARITY_VAR[item.rarity] || '--common'})`);

  const chips = $('mChips');
  chips.innerHTML = '';
  const add = (t, dot) => { const c = el('span', 'chip', t); if (dot) c.style.setProperty('--dot', dot); chips.appendChild(c); };
  add(rarityText(item.rarity), `var(${RARITY_VAR[item.rarity] || '--common'})`);
  add(SECTION_TITLE[currentCategory]);
  if (passState(item)) add('Pass battaglia');
  const intro = (item.introduction && item.introduction.text) || item.introduction;
  if (typeof intro === 'string' && intro) add(intro);
  const set = (item.set && item.set.text) || item.set;
  if (typeof set === 'string' && set) add(set);

  const styles = getStyles(item);
  const box = $('mStyles');
  box.innerHTML = '';
  $('mStylesWrap').classList.toggle('hidden', !styles.length);
  $('mStyleName').textContent = 'Stili';
  styles.forEach((s) => {
    const b = el('button', 'style-opt');
    b.type = 'button';
    b.title = [s.group, s.name].filter(Boolean).join(' · ');
    if (s.owned === false) b.classList.add('locked');
    if (s.icon) { const im = new Image(); im.src = s.icon; im.alt = s.name || ''; im.loading = 'lazy'; b.appendChild(im); }
    else b.textContent = s.name;
    b.addEventListener('click', () => {
      box.querySelectorAll('.style-opt').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      if (s.icon) { img.src = s.icon; img.style.visibility = ''; }
      $('mStyleName').textContent = `Stili · ${s.name || ''}`;
    });
    box.appendChild(b);
  });

  m.classList.remove('hidden');
  requestAnimationFrame(() => m.classList.add('open'));
  m.querySelector('.modal-close').focus();
}

function closeModal() {
  const m = $('modal');
  if (m.classList.contains('hidden')) return;
  m.classList.remove('open');
  setTimeout(() => m.classList.add('hidden'), 220);
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}

/* ---------- Esportazione immagine ---------- */
const imgCache = new Map();
function loadImg(url) {
  if (!url) return Promise.resolve(null);
  if (!imgCache.has(url)) {
    const tryLoad = (src) => new Promise((res) => {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = src;
    });
    /* se il CDN blocca l'uso nel canvas, riprova tramite il proxy del backend */
    imgCache.set(url, tryLoad(url).then((im) => im || tryLoad(`${getBackendUrl()}/api/img?url=${encodeURIComponent(url)}`)));
  }
  return imgCache.get(url);
}

async function loadAll(items, onProgress) {
  const out = new Array(items.length);
  let next = 0, done = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await loadImg(items[i].icon);
      onProgress(++done);
    }
  };
  await Promise.all(Array.from({ length: 10 }, worker));
  return out;
}

function planLayout(sections) {
  const { P, HEAD, SEC, GAP, NAME } = EXP;
  const total = sections.reduce((a, s) => a + s.items.length, 0);
  let best;
  for (const cell of [132, 104, 80]) {
    for (let cols = Math.min(40, Math.max(6, Math.ceil(Math.sqrt(total * 1.3)))); cols <= 40; cols++) {
      const w = P * 2 + cols * cell + (cols - 1) * GAP;
      const h = P * 2 + HEAD + sections.reduce((a, s) => a + SEC + Math.ceil(s.items.length / cols) * (cell + NAME + GAP) + 16, 0);
      best = { w, h, cols, cell };
      if (h <= 16000 && w * h <= 60e6) return best;
    }
  }
  return best;
}

function fitText(g, t, max) {
  if (g.measureText(t).width <= max) return t;
  while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1);
  return t + '…';
}

function drawCard(g, item, im, x, y, w) {
  const h = w + EXP.NAME;
  g.fillStyle = 'rgba(255,255,255,0.05)';
  g.beginPath(); g.roundRect(x, y, w, h, 10); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 1; g.stroke();
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, 10); g.clip();
  g.fillStyle = rarityColor(item.rarity); g.fillRect(x, y, w, 3);
  g.restore();
  if (im) {
    const p = w * 0.07, s = w - p * 2, r = Math.min(s / im.width, s / im.height);
    const dw = im.width * r, dh = im.height * r;
    g.drawImage(im, x + (w - dw) / 2, y + 3 + p + (s - dh) / 2, dw, dh);
  }
  g.fillStyle = '#f4f4f6';
  g.font = `500 ${Math.max(10, Math.round(w * 0.09))}px "Work Sans", sans-serif`;
  g.textAlign = 'center';
  g.fillText(fitText(g, item.name || '', w - 12), x + w / 2, y + w + 20);
  g.textAlign = 'left';
}

async function exportImage(scope) {
  if (!currentLocker) return;
  const cats = scope === 'all' ? Object.keys(SECTION_TITLE) : [currentCategory];
  const sections = cats.map((c) => ({ cat: c, items: visibleItems(c, scope !== 'all') })).filter((s) => s.items.length);
  if (!sections.length) return toast('Niente da esportare.');

  const btn = $('exportBtn');
  btn.disabled = true;
  try {
    const flat = sections.flatMap((s) => s.items);
    const imgs = await loadAll(flat, (n) => { btn.textContent = `Preparazione ${n}/${flat.length}…`; });
    const missing = imgs.filter((i) => !i).length;
    await Promise.all([document.fonts.load('700 40px Rajdhani'), document.fonts.load('400 14px "Work Sans"')]).catch(() => {});

    const L = planLayout(sections);
    const c = document.createElement('canvas');
    c.width = L.w; c.height = L.h;
    const g = c.getContext('2d');
    const { P, HEAD, SEC, GAP, NAME } = EXP;
    g.fillStyle = '#050505'; g.fillRect(0, 0, L.w, L.h);

    const date = new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
    g.fillStyle = '#f4f4f6'; g.font = '700 42px Rajdhani, sans-serif';
    g.fillText(`Armadietto di ${accountName}`, P, P + 36);
    g.fillStyle = 'rgba(244,244,246,0.55)'; g.font = '400 16px "Work Sans", sans-serif';
    g.fillText(`${scope === 'all' ? 'Armadietto completo' : SECTION_TITLE[currentCategory]} · ${flat.length} oggetti · Esportato il ${date}`, P, P + 68);

    let y = P + HEAD, k = 0;
    for (const s of sections) {
      g.fillStyle = '#f4f4f6'; g.font = '600 24px Rajdhani, sans-serif';
      g.fillText(`${SECTION_TITLE[s.cat]}  ${s.items.length}`, P, y + 24);
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(P, y + 34, L.w - P * 2, 1);
      y += SEC;
      s.items.forEach((item, i) => {
        drawCard(g, item, imgs[k++], P + (i % L.cols) * (L.cell + GAP), y + Math.floor(i / L.cols) * (L.cell + NAME + GAP), L.cell);
      });
      y += Math.ceil(s.items.length / L.cols) * (L.cell + NAME + GAP) + 16;
    }

    const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
    if (!blob) return toast('Immagine troppo grande per questo browser. Prova con una sezione.');
    const slug = (accountName || 'account').replace(/[^\w-]+/g, '_');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `armadietto-${slug}-${scope === 'all' ? 'completo' : currentCategory}-${new Date().toISOString().slice(0, 10)}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast(missing ? `Esportata. ${missing} immagini non disponibili (bloccate dal server).` : 'Immagine esportata.');
  } catch (err) {
    toast('Esportazione non riuscita.');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Esporta';
  }
}

function initLockerTools() {
  let t;
  $('searchInput').addEventListener('input', (e) => {
    clearTimeout(t);
    t = setTimeout(() => { filters.q = e.target.value; renderGrid(currentCategory); }, 120);
  });
  $('rarityFilter').addEventListener('change', (e) => { filters.rarity = e.target.value; renderGrid(currentCategory); });
  $('passFilter').addEventListener('change', (e) => { filters.pass = e.target.value; renderGrid(currentCategory); });
  $('lockerGrid').addEventListener('click', (e) => {
    const c = e.target.closest('.item-card');
    if (c) openModal(shownItems[+c.dataset.i]);
  });
  $('modal').addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModal(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeModal(); $('exportMenu').classList.add('hidden'); }
  });
  const menu = $('exportMenu');
  $('exportBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    menu.querySelector('[data-scope="section"]').textContent = `Solo ${SECTION_TITLE[currentCategory]}`;
    menu.classList.toggle('hidden');
  });
  document.addEventListener('click', () => menu.classList.add('hidden'));
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-scope]');
    if (b) exportImage(b.dataset.scope);
  });
}

initEpicLink();
initSettings();
initTabs();
initLockerTools();
document.getElementById('codeForm').addEventListener('submit', submitCode);
