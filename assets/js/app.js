import { XmbWaveEngine } from './xmb-wave.js';

const FALLBACK_GAMES = [
  {
    id: 'killzone-2',
    title: 'Killzone 2',
    serials: ['BCES00081', 'BCUS98116'],
    project: 'PS Rewired',
    dns_primary: '67.222.156.250',
    dns_secondary: '1.1.1.1',
    requires_cfw: false,
    online_status: 'online',
    trophies_status: 'full',
    trophies_notes: 'Supported via PS Rewired on stock OFW. Check the project guide for current online status and trophy details.',
    last_checked: '2026-12-13T08:04:00Z',
    guide_url: 'https://psrewired.com/guides/ps3'
  },
  {
    id: 'motorstorm-pacific-rift',
    title: 'MotorStorm: Pacific Rift',
    serials: ['BCES00129', 'BCUS98155'],
    project: 'PS Rewired',
    dns_primary: '67.222.156.250',
    dns_secondary: '1.1.1.1',
    requires_cfw: false,
    online_status: 'partial',
    trophies_status: 'partial',
    trophies_notes: 'Supported via PS Rewired on stock OFW. See the project guide for active modes and trophy availability.',
    last_checked: '2026-12-13T08:04:00Z',
    guide_url: 'https://psrewired.com/guides/ps3'
  },
  {
    id: 'warhawk',
    title: 'Warhawk',
    serials: ['BCES00008', 'BCUS98117', 'NPEA03017'],
    project: 'PSONE',
    dns_primary: '185.194.142.4',
    dns_secondary: '1.1.1.1',
    requires_cfw: false,
    online_status: 'online',
    trophies_status: 'full',
    trophies_notes: 'Supported via PSONE on stock OFW. Follow the PSONE guide for network setup and server info.',
    last_checked: '2026-12-13T08:04:00Z',
    guide_url: 'https://www.psone.online/getting-started'
  },
  {
    id: 'littlebigplanet-2',
    title: 'LittleBigPlanet 2',
    serials: ['BCES00850', 'BCUS98245'],
    project: 'Beacon / Project Lighthouse',
    dns_primary: 'Custom Patch',
    dns_secondary: '—',
    requires_cfw: true,
    online_status: 'online',
    trophies_status: 'full',
    trophies_notes: 'Requires a custom game patch on CFW or HEN. Check Beacon documentation for setup and online features.',
    last_checked: '2026-12-13T08:04:00Z',
    guide_url: 'https://www.lbpunion.com/beacon'
  },
  {
    id: 'demons-souls',
    title: "Demon's Souls",
    serials: ['BLES00932', 'BLUS30443', 'BCJS30022'],
    project: 'The Archstones',
    dns_primary: '142.93.245.186',
    dns_secondary: '1.1.1.1',
    requires_cfw: false,
    online_status: 'online',
    trophies_status: 'full',
    trophies_notes: 'Connect via DNS 142.93.245.186 on stock OFW. World tendency controls and online play are available.',
    last_checked: '2026-12-13T08:04:00Z',
    guide_url: 'https://thearchstones.com/serverinfo.html'
  }
];

const CATEGORIES = [
  {
    id: 'all',
    label: 'All Titles',
    icon: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="20" height="12" rx="4"/><path d="M6 12h4M8 10v4M15 11h.01M18 13h.01"/></svg>`,
    filter: () => true
  },
  {
    id: 'ofw',
    label: 'Stock OFW',
    icon: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`,
    filter: (g) => !g.requires_cfw
  },
  {
    id: 'platinum',
    label: 'Platinum Ready',
    icon: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`,
    filter: (g) => g.trophies_status === 'full'
  },
  {
    id: 'online',
    label: 'Online',
    icon: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
    filter: (g) => g.online_status === 'online'
  }
];

const waveEngine = new XmbWaveEngine('xmb-canvas');

let games = [];
let catIdx = 0;
let itemIdx = 0;
let query = '';

function updateClock() {
  const now = new Date();
  const d = now.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' });
  const t = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  document.getElementById('clockText').textContent = `${d}  ${t}`;
}

function getFiltered() {
  const fn = CATEGORIES[catIdx].filter;
  const q = query.trim().toLowerCase();
  return games.filter((g) => {
    if (!fn(g)) return false;
    if (!q) return true;
    return (
      g.title.toLowerCase().includes(q) ||
      g.project.toLowerCase().includes(q) ||
      (g.serials || []).some((s) => s.toLowerCase().includes(q))
    );
  });
}

function formatDate(iso) {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (isNaN(dt.getTime())) return iso;
  return dt.toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function renderCategories() {
  const strip = document.getElementById('catStrip');
  strip.innerHTML = CATEGORIES.map((c, i) => {
    const count = games.filter(c.filter).length;
    return `
      <div class="cat-tab ${i === catIdx ? 'active' : ''}" data-cat="${i}">
        <div class="cat-icon">${c.icon}</div>
        <div class="cat-title">${c.label}</div>
        <div class="cat-sub">${count} games</div>
      </div>
    `;
  }).join('');
  strip.style.transform = `translateX(-${catIdx * 120}px)`;
}

function renderList() {
  const list = getFiltered();
  const track = document.getElementById('gameListTrack');

  if (!list.length) {
    track.innerHTML = `
      <div class="game-row active">
        <div class="row-code">PS3</div>
        <div class="row-info">
          <div class="row-name">No matching games</div>
          <div class="row-meta">Clear search or change category</div>
        </div>
      </div>
    `;
    renderDetail(null);
    return;
  }

  if (itemIdx >= list.length) itemIdx = list.length - 1;

  track.innerHTML = list.map((g, i) => {
    const dot =
      g.online_status === 'online'
        ? 'dot-online'
        : g.online_status === 'partial'
        ? 'dot-partial'
        : 'dot-offline';
    const code = g.serials && g.serials[0] ? g.serials[0].slice(0, 4) : 'PS3';
    return `
      <div class="game-row ${i === itemIdx ? 'active' : ''}" data-item="${i}">
        <div class="row-code">${code}</div>
        <div class="row-info">
          <div class="row-name">${g.title}</div>
          <div class="row-meta">
            <span class="dot ${dot}"></span>
            <span>${g.project}</span>
            <span>•</span>
            <span>${g.requires_cfw ? 'CFW / HEN' : 'OFW'}</span>
          </div>
        </div>
      </div>
    `;
  }).join('');

  const offset = Math.max(0, itemIdx - 1) * 66;
  track.style.transform = `translateY(-${offset}px)`;

  renderDetail(list[itemIdx]);
}

function renderDetail(g) {
  const pane = document.getElementById('inspectorPane');
  if (!g) {
    pane.innerHTML = '';
    return;
  }

  const statusText =
    g.online_status === 'online'
      ? 'Online'
      : g.online_status === 'partial'
      ? 'Partial'
      : 'Offline';
  const statusClass =
    g.online_status === 'online'
      ? 'tag-online'
      : g.online_status === 'partial'
      ? 'tag-partial'
      : 'tag-offline';
  const dotClass =
    g.online_status === 'online'
      ? 'dot-online'
      : g.online_status === 'partial'
      ? 'dot-partial'
      : 'dot-offline';

  const trophyBadge =
    g.trophies_status === 'full'
      ? `<span class="pill-badge badge-plat">Platinum Obtainable</span>`
      : g.trophies_status === 'partial'
      ? `<span class="pill-badge badge-part">Partial Trophies</span>`
      : `<span class="pill-badge badge-none">No Online Trophies</span>`;

  const isIp = /^\d+\.\d+\.\d+\.\d+$/.test(g.dns_primary);
  const serials = (g.serials || []).map((s) => `<span class="mono-chip">${s}</span>`).join('');

  pane.innerHTML = `
    <div class="detail-card">
      <div class="detail-top">
        <div>
          <div class="detail-project">${g.project}</div>
          <h1 class="detail-title">${g.title}</h1>
        </div>
        <span class="status-tag ${statusClass}">
          <span class="dot ${dotClass}"></span>
          ${statusText}
        </span>
      </div>

      <div class="chips-line">${serials}</div>

      <div class="chips-line" style="margin-bottom: 16px;">
        ${
          g.requires_cfw
            ? `<span class="pill-badge badge-cfw">CFW / HEN</span>`
            : `<span class="pill-badge badge-ofw">Stock OFW</span>`
        }
        ${trophyBadge}
      </div>

      <div class="detail-notes">${g.trophies_notes || ''}</div>

      <div class="dns-box">
        <div class="dns-row">
          <div>
            <div class="dns-label">Primary DNS</div>
            <div class="dns-val">${g.dns_primary}</div>
          </div>
          ${
            isIp
              ? `<button class="action-btn" data-copy="${g.dns_primary}">Copy</button>`
              : `<span class="dns-label">Patch</span>`
          }
        </div>
        ${
          g.dns_secondary && g.dns_secondary !== '—'
            ? `
          <div class="dns-row">
            <div>
              <div class="dns-label">Secondary DNS</div>
              <div class="dns-val">${g.dns_secondary}</div>
            </div>
            <button class="action-btn" data-copy="${g.dns_secondary}">Copy</button>
          </div>
        `
            : ''
        }
      </div>

      <div class="detail-foot">
        <span>Updated: ${formatDate(g.last_checked)}</span>
        ${
          g.guide_url
            ? `<a class="action-btn" href="${g.guide_url}" target="_blank" rel="noopener">Guide ↗</a>`
            : ''
        }
      </div>
    </div>
  `;
}

function setCategory(next) {
  const total = CATEGORIES.length;
  catIdx = ((next % total) + total) % total;
  itemIdx = 0;
  renderCategories();
  renderList();
}

function setItem(next) {
  const list = getFiltered();
  if (!list.length) return;
  itemIdx = ((next % list.length) + list.length) % list.length;
  renderList();
}

async function loadGames() {
  const metaEl = document.getElementById('dbMeta');
  try {
    const res = await fetch(`./data/games.json?t=${Date.now()}`);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!Array.isArray(data) || !data.length) throw new Error('Empty');
    games = data;
    metaEl.textContent = `${games.length} titles • XMB Revival Index`;
  } catch (_) {
    games = [...FALLBACK_GAMES];
    metaEl.textContent = `${games.length} titles • Local Cache`;
  }
  renderCategories();
  renderList();
}

document.addEventListener('click', (e) => {
  const cat = e.target.closest('.cat-tab');
  if (cat) {
    setCategory(Number(cat.dataset.cat));
    return;
  }

  const row = e.target.closest('.game-row');
  if (row && row.dataset.item !== undefined) {
    setItem(Number(row.dataset.item));
    return;
  }

  const copyBtn = e.target.closest('[data-copy]');
  if (copyBtn) {
    navigator.clipboard.writeText(copyBtn.dataset.copy).then(() => {
      const old = copyBtn.textContent;
      copyBtn.textContent = 'Copied';
      copyBtn.classList.add('copied');
      setTimeout(() => {
        copyBtn.textContent = old;
        copyBtn.classList.remove('copied');
      }, 1200);
    });
  }
});

document.getElementById('gameListMask').addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    if (e.deltaY > 0) setItem(itemIdx + 1);
    else if (e.deltaY < 0) setItem(itemIdx - 1);
  },
  { passive: false }
);

document.addEventListener('keydown', (e) => {
  const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);
  if (e.key === 'Escape' && typing) {
    document.activeElement.blur();
    return;
  }
  if (typing) return;

  if (e.key === 'ArrowRight') {
    e.preventDefault();
    setCategory(catIdx + 1);
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    setCategory(catIdx - 1);
  } else if (e.key === 'ArrowDown') {
    e.preventDefault();
    setItem(itemIdx + 1);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    setItem(itemIdx - 1);
  } else if (e.key === 'Enter') {
    const current = getFiltered()[itemIdx];
    if (current && /^\d+\.\d+\.\d+\.\d+$/.test(current.dns_primary)) {
      navigator.clipboard.writeText(current.dns_primary);
    }
  }
});

document.getElementById('searchInput').addEventListener('input', (e) => {
  query = e.target.value;
  itemIdx = 0;
  renderList();
});

document.getElementById('paletteBtn').addEventListener('click', (e) => {
  const name = waveEngine.cyclePalette();
  e.currentTarget.textContent = `Wave: ${name}`;
});

updateClock();
setInterval(updateClock, 15000);
loadGames();
