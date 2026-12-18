const EPIC_CLIENT_ID = '3446cd72694c4a4485d81b66c86de95a';
const EPIC_AUTH_URL = `https://www.epicgames.com/id/api/redirect?clientId=${EPIC_CLIENT_ID}&responseType=code`;
const DEFAULT_BACKEND_URL = 'https://doma.tail0580b3.ts.net/fnlocker';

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

function renderGrid(category) {
  const grid = document.getElementById('lockerGrid');
  grid.innerHTML = '';
  const items = (currentLocker && currentLocker[category]) || [];

  if (items.length === 0) {
    grid.innerHTML = `<p class="empty-note">Nessun oggetto in questa categoria.</p>`;
    return;
  }

  for (const item of items) {
    const card = document.createElement('div');
    card.className = 'item-card';
    card.style.setProperty('--rarity', `var(${RARITY_VAR[item.rarity] || '--common'})`);
    card.innerHTML = `
      <div class="thumb">${item.icon ? `<img src="${item.icon}" alt="${item.name}" loading="lazy" />` : ''}</div>
      <div class="meta">
        <span class="name">${item.name}</span>
        <span class="rarity">${item.rarity}</span>
      </div>`;
    grid.appendChild(card);
  }
}

function initTabs() {
  document.getElementById('tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('.tab');
    if (!btn) return;
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    btn.classList.add('active');
    currentCategory = btn.dataset.cat;
    renderGrid(currentCategory);
  });
}

initEpicLink();
initSettings();
initTabs();
document.getElementById('codeForm').addEventListener('submit', submitCode);
