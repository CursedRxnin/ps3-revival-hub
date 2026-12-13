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
    trophies_notes: 'Supported via PS Rewired on stock OFW; check project guide for current matchmaking and trophy details.',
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
    trophies_notes: 'Supported via PS Rewired on stock OFW; refer to the project guide for supported modes and trophies.',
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
    trophies_notes: 'Supported via PSONE on stock OFW; check the PSONE guide for setup and server details.',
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
    trophies_notes: 'Requires game patch (CFW/HEN); verify online features and trophy requirements on Beacon docs.',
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
    trophies_notes: 'Configured via DNS 142.93.245.186 on stock OFW; world tendency and online features available.',
    last_checked: '2026-12-13T08:04:00Z',
    guide_url: 'https://thearchstones.com/serverinfo.html'
  }
];

// Subtle Web Audio API PS3 XMB navigation click synthesizer
class XmbSound {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  playTick(pitch = 620) {
    if (!this.enabled) return;
    try {
      if (!this.ctx) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(pitch, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.55, this.ctx.currentTime + 0.045);

      gain.gain.setValueAtTime(0.06, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.055);
    } catch (_) {
      // Ignore autoplay restrictions before first interaction
    }
  }
}

const waveEngine = new XmbWaveEngine('xmb-canvas');
const xmbSound = new XmbSound();

let allGames = [];
let activeCatIndex = 0;
let activeItemIndex = 0;
let searchQuery = '';

const CATEGORIES = [
  {
    id: 'all',
    label: 'All Games',
    icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="20" height="12" rx="4"/><path d="M6 12h4M8 10v4M15 11h.01M18 13h.01"/></svg>`,
    filter: (g) => true
  },
  {
    id: 'ofw',
    label: 'OFW Ready',
    icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`,
    filter: (g) => !g.requires_cfw
  },
  {
    id: 'platinum',
    label: 'Platinum Ready',
    icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`,
    filter: (g) => g.trophies_status === 'full'
  },
  {
    id: 'online',
    label: 'Online Now',
    icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
    filter: (g) => g.online_status === 'online'
  }
];

function updateClock() {
  const now = new Date();
  const datePart = now.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' });
  const timePart = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  document.getElementById('ps3Clock').textContent = `${datePart}  ${timePart}`;
}

function getFilteredGames() {
  const cat = CATEGORIES[activeCatIndex];
  const q = searchQuery.trim().toLowerCase();

  return allGames.filter((g) => {
    const inCat = cat.filter(g);
    if (!inCat) return false;
    if (!q) return true;
    return (
      g.title.toLowerCase().includes(q) ||
      g.project.toLowerCase().includes(q) ||
      (g.serials || []).some((s) => s.toLowerCase().includes(q))
    );
  });
}

function formatCheckedTime(iso) {
  if (!iso) return 'Unknown';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function renderCategories() {
  const track = document.getElementById('xmbCategoriesTrack');
  track.innerHTML = CATEGORIES.map((cat, idx) => {
    const count = allGames.filter(cat.filter).length;
    const isActive = idx === activeCatIndex;
    return `
      <div class="xmb-cat ${isActive ? 'active' : ''}" data-cat-idx="${idx}">
        <div class="xmb-cat-icon">${cat.icon}</div>
        <div class="xmb-cat-label">${cat.label}</div>
        <div class="xmb-cat-count">${count} titles</div>
      </div>
    `;
  }).join('');

  // Slide horizontal XMB bar smoothly
  const offset = activeCatIndex * 140;
  track.style.transform = `translateX(-${offset}px)`;
}

function renderItems() {
  const games = getFilteredGames();
  const track = document.getElementById('xmbItemsTrack');

  if (games.length === 0) {
    track.innerHTML = `
      <div class="xmb-item active">
        <div class="xmb-item-disc">PS3</div>
        <div class="xmb-item-info">
          <div class="xmb-item-title">No titles match your filter</div>
          <div class="xmb-item-sub">Try clearing the search query or switching category</div>
        </div>
      </div>
    `;
    renderInspector(null);
    return;
  }

  if (activeItemIndex >= games.length) {
    activeItemIndex = Math.max(0, games.length - 1);
  }

  track.innerHTML = games.map((game, idx) => {
    const isActive = idx === activeItemIndex;
    const dotClass =
      game.online_status === 'online'
        ? 'dot-online'
        : game.online_status === 'partial'
        ? 'dot-partial'
        : 'dot-offline';
    const discCode = (game.serials && game.serials[0]) ? game.serials[0].slice(0, 4) : 'PS3';

    return `
      <div class="xmb-item ${isActive ? 'active' : ''}" data-item-idx="${idx}">
        <div class="xmb-item-disc">${discCode}</div>
        <div class="xmb-item-info">
          <div class="xmb-item-title">${game.title}</div>
          <div class="xmb-item-sub">
            <span class="status-dot-inline ${dotClass}"></span>
            <span>${game.project}</span>
            <span>•</span>
            <span>${game.requires_cfw ? 'CFW / HEN' : 'OFW'}</span>
          </div>
        </div>
      </div>
    `;
  }).join('');

  // Keep selected item comfortably positioned in viewport
  const scrollStep = Math.max(0, activeItemIndex - 1) * 78;
  track.style.transform = `translateY(-${scrollStep}px)`;

  renderInspector(games[activeItemIndex]);
}

function renderInspector(game) {
  const container = document.getElementById('inspectorContainer');
  if (!game) {
    container.innerHTML = `
      <div class="inspector-card">
        <div class="inspector-project">PS3 Revival & Trophy Hub</div>
        <h2 class="inspector-title">No Game Selected</h2>
        <p class="notes-box" style="margin-top:14px;">
          Use Left/Right arrows to switch XMB categories, Up/Down arrows to browse games, or add a new revival server to the database.
        </p>
      </div>
    `;
    return;
  }

  const statusLabel =
    game.online_status === 'online'
      ? 'Online'
      : game.online_status === 'partial'
      ? 'Partial'
      : 'Offline';
  const statusPillClass =
    game.online_status === 'online'
      ? 'pill-online'
      : game.online_status === 'partial'
      ? 'pill-partial'
      : 'pill-offline';

  const trophyTag =
    game.trophies_status === 'full'
      ? `<span class="feature-tag tag-plat-full">Platinum Obtainable</span>`
      : game.trophies_status === 'partial'
      ? `<span class="feature-tag tag-plat-part">Partial Trophies</span>`
      : `<span class="feature-tag tag-plat-none">Trophies Unavailable</span>`;

  const isIp = /^\d+\.\d+\.\d+\.\d+$/.test(game.dns_primary);
  const serialChips = (game.serials || [])
    .map((s) => `<span class="serial-chip">${s}</span>`)
    .join('');

  container.innerHTML = `
    <div class="inspector-card">
      <div class="inspector-header">
        <div>
          <div class="inspector-project">${game.project}</div>
          <h2 class="inspector-title">${game.title}</h2>
        </div>
        <span class="status-pill ${statusPillClass}">
          <span class="status-dot-inline ${
            game.online_status === 'online'
              ? 'dot-online'
              : game.online_status === 'partial'
              ? 'dot-partial'
              : 'dot-offline'
          }"></span>
          ${statusLabel}
        </span>
      </div>

      <div class="serials-row">${serialChips}</div>

      <div class="tags-row">
        ${
          game.requires_cfw
            ? `<span class="feature-tag tag-cfw">CFW / HEN Required</span>`
            : `<span class="feature-tag tag-ofw">Stock OFW Compatible</span>`
        }
        ${trophyTag}
      </div>

      <div class="notes-box">${game.trophies_notes || 'No additional notes provided.'}</div>

      <div class="dns-panel">
        <div class="dns-line">
          <div>
            <div class="dns-meta-label">Primary DNS / Connection Method</div>
            <div class="dns-ip">${game.dns_primary}</div>
          </div>
          ${
            isIp
              ? `<button class="xmb-btn" data-copy="${game.dns_primary}">Copy DNS</button>`
              : `<span style="font-size:12px; color:var(--text-dim);">EBOOT / Patch</span>`
          }
        </div>
        ${
          game.dns_secondary && game.dns_secondary !== '—'
            ? `
          <div class="dns-line">
            <div>
              <div class="dns-meta-label">Secondary DNS</div>
              <div class="dns-ip">${game.dns_secondary}</div>
            </div>
            <button class="xmb-btn" data-copy="${game.dns_secondary}">Copy DNS</button>
          </div>
        `
            : ''
        }
      </div>

      <div class="inspector-footer">
        <span>Checked: ${formatCheckedTime(game.last_checked)}</span>
        ${
          game.guide_url
            ? `<a href="${game.guide_url}" target="_blank" rel="noopener" class="xmb-btn">Setup Guide ↗</a>`
            : ''
        }
      </div>
    </div>
  `;
}

function selectCategory(idx) {
  if (idx < 0) idx = CATEGORIES.length - 1;
  if (idx >= CATEGORIES.length) idx = 0;
  if (idx === activeCatIndex) return;
  activeCatIndex = idx;
  activeItemIndex = 0;
  xmbSound.playTick(740);
  renderCategories();
  renderItems();
}

function selectItem(idx) {
  const games = getFilteredGames();
  if (games.length === 0) return;
  if (idx < 0) idx = games.length - 1;
  if (idx >= games.length) idx = 0;
  if (idx === activeItemIndex) return;
  activeItemIndex = idx;
  xmbSound.playTick(560);
  renderItems();
}

async function initDatabase() {
  const statusEl = document.getElementById('dbSyncLabel');
  try {
    const res = await fetch(`./data/games.json?t=${Date.now()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) throw new Error('Empty JSON');
    allGames = data;
    statusEl.textContent = `Live DB (${allGames.length} titles)`;
  } catch (_) {
    allGames = [...FALLBACK_GAMES];
    statusEl.textContent = `Fallback DB (${allGames.length} titles)`;
  }
  renderCategories();
  renderItems();
}

// Event Listeners
document.addEventListener('click', (e) => {
  const catEl = e.target.closest('.xmb-cat');
  if (catEl) {
    selectCategory(Number(catEl.dataset.catIdx));
    return;
  }

  const itemEl = e.target.closest('.xmb-item');
  if (itemEl && itemEl.dataset.itemIdx !== undefined) {
    selectItem(Number(itemEl.dataset.itemIdx));
    return;
  }

  const copyBtn = e.target.closest('[data-copy]');
  if (copyBtn) {
    const val = copyBtn.dataset.copy;
    navigator.clipboard.writeText(val).then(() => {
      xmbSound.playTick(880);
      const prev = copyBtn.textContent;
      copyBtn.textContent = 'Copied!';
      copyBtn.classList.add('copied');
      setTimeout(() => {
        copyBtn.textContent = prev;
        copyBtn.classList.remove('copied');
      }, 1400);
    });
    return;
  }

  if (e.target.dataset.closeModal) {
    document.getElementById(e.target.dataset.closeModal).classList.remove('open');
  }
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
  }
});

// Mouse wheel scrolling on XMB list
document.getElementById('xmbItemsViewport').addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    if (e.deltaY > 0) selectItem(activeItemIndex + 1);
    else if (e.deltaY < 0) selectItem(activeItemIndex - 1);
  },
  { passive: false }
);

// DualShock-style Keyboard Navigation
document.addEventListener('keydown', (e) => {
  const isTyping = ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName);
  const anyModalOpen = document.querySelector('.modal-overlay.open');

  if (e.key === 'Escape') {
    if (anyModalOpen) {
      anyModalOpen.classList.remove('open');
    } else if (isTyping) {
      document.activeElement.blur();
    }
    return;
  }

  if (isTyping || anyModalOpen) return;

  if (e.key === 'ArrowRight') {
    e.preventDefault();
    selectCategory(activeCatIndex + 1);
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    selectCategory(activeCatIndex - 1);
  } else if (e.key === 'ArrowDown') {
    e.preventDefault();
    selectItem(activeItemIndex + 1);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    selectItem(activeItemIndex - 1);
  } else if (e.key === 'Enter') {
    const games = getFilteredGames();
    const current = games[activeItemIndex];
    if (current && /^\d+\.\d+\.\d+\.\d+$/.test(current.dns_primary)) {
      navigator.clipboard.writeText(current.dns_primary);
      xmbSound.playTick(880);
    }
  }
});

document.getElementById('xmbSearchInput').addEventListener('input', (e) => {
  searchQuery = e.target.value;
  activeItemIndex = 0;
  renderItems();
});

document.getElementById('themeSwitchBtn').addEventListener('click', () => {
  const themeName = waveEngine.nextTheme();
  xmbSound.playTick(820);
  document.getElementById('themeSwitchBtn').textContent = `Theme: ${themeName}`;
});

document.getElementById('soundToggleBtn').addEventListener('click', (e) => {
  xmbSound.enabled = !xmbSound.enabled;
  if (xmbSound.enabled) xmbSound.playTick(760);
  e.currentTarget.textContent = xmbSound.enabled ? 'SFX: ON' : 'SFX: OFF';
});

document.getElementById('openDnsGuideBtn').addEventListener('click', () => {
  xmbSound.playTick(700);
  document.getElementById('dnsGuideModal').classList.add('open');
});

document.getElementById('openSubmitBtn').addEventListener('click', () => {
  xmbSound.playTick(700);
  document.getElementById('submitGameModal').classList.add('open');
});

document.getElementById('submitGameForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const title = document.getElementById('gTitle').value.trim();
  const serialsRaw = document.getElementById('gSerials').value.trim();
  const project = document.getElementById('gProject').value.trim();
  const requiresCfw = document.getElementById('gCfw').value === 'true';
  const dns1 = document.getElementById('gDns1').value.trim();
  const dns2 = document.getElementById('gDns2').value.trim() || '1.1.1.1';
  const trophyStatus = document.getElementById('gTrophies').value;
  const guideUrl = document.getElementById('gUrl').value.trim();
  const notes = document.getElementById('gNotes').value.trim();

  const entry = {
    id: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
    title,
    serials: serialsRaw ? serialsRaw.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean) : [],
    project,
    dns_primary: dns1,
    dns_secondary: dns2,
    test_domain: '',
    requires_cfw: requiresCfw,
    online_status: 'online',
    trophies_status: trophyStatus,
    trophies_notes: notes || 'Community submission.',
    last_checked: new Date().toISOString(),
    guide_url: guideUrl
  };

  allGames.unshift(entry);
  activeCatIndex = 0;
  activeItemIndex = 0;
  renderCategories();
  renderItems();

  const jsonFormatted = JSON.stringify(entry, null, 2);
  document.getElementById('generatedJsonBox').textContent = jsonFormatted;
  document.getElementById('generatedJsonWrap').style.display = 'block';
  xmbSound.playTick(920);
});

document.getElementById('copyGeneratedJsonBtn').addEventListener('click', function () {
  const txt = document.getElementById('generatedJsonBox').textContent;
  navigator.clipboard.writeText(txt).then(() => {
    this.textContent = 'Copied!';
    this.classList.add('copied');
    setTimeout(() => {
      this.textContent = 'Copy JSON';
      this.classList.remove('copied');
    }, 1400);
  });
});

updateClock();
setInterval(updateClock, 15000);
initDatabase();
