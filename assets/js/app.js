import { XmbWaveEngine } from './xmb-wave.js';

const SECTIONS = [
  {
    id: 'official',
    title: 'Official Servers',
    desc: 'Platinum still obtainable on official servers'
  },
  {
    id: 'restored',
    title: 'Restored Servers',
    desc: 'Platinum obtainable via revival servers'
  },
  {
    id: 'restoring',
    title: 'In Restoration',
    desc: 'Servers currently being revived'
  },
  {
    id: 'unobtainable',
    title: 'Unobtainable Platinum',
    desc: 'Online trophies currently unattainable'
  }
];

const FALLBACK_GAMES = [
  {
    id: 'killzone-2',
    title: 'Killzone 2',
    serials: ['BCES00081', 'BCUS98116'],
    project: 'PS Rewired',
    category: 'restored',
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
    category: 'restored',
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
    category: 'restored',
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
    category: 'restored',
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
    category: 'restored',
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

new XmbWaveEngine('xmb-canvas');

let games = [];
let activeCategory = 'restored';
let selectedId = null;
const filters = {
  search: '',
  ofw: false
};

const tabsEl = document.getElementById('sectionTabs');
const stripEl = document.getElementById('discStrip');
const folioEl = document.getElementById('folioPanel');

function formatDate(iso) {
  if (!iso) return 'N/A';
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

function dotClass(status) {
  if (status === 'online') return 'dot-online';
  if (status === 'partial') return 'dot-partial';
  return 'dot-offline';
}

function badgeClass(status) {
  if (status === 'online') return 'sb-online';
  if (status === 'partial') return 'sb-partial';
  return 'sb-offline';
}

function trophyTag(status) {
  if (status === 'full') return `<span class="tag tag-plat">Platinum Obtainable</span>`;
  if (status === 'partial') return `<span class="tag tag-part">Partial Trophies</span>`;
  return `<span class="tag tag-none">Platinum Unobtainable</span>`;
}

function renderSectionTabs() {
  tabsEl.innerHTML = SECTIONS.map((sec) => {
    const count = games.filter((g) => (g.category || 'restored') === sec.id).length;
    const isActive = sec.id === activeCategory;
    return `
      <button class="sec-tab ${isActive ? 'active' : ''}" data-category="${sec.id}">
        <div class="sec-tab-top">
          <span>${sec.title}</span>
          <span class="sec-count">${count}</span>
        </div>
        <span class="sec-desc">${sec.desc}</span>
      </button>
    `;
  }).join('');
}

function getFilteredGames() {
  const q = filters.search.trim().toLowerCase();
  return games.filter((g) => {
    const cat = g.category || 'restored';
    if (cat !== activeCategory) return false;
    if (filters.ofw && g.requires_cfw) return false;
    if (!q) return true;
    return (
      g.title.toLowerCase().includes(q) ||
      g.project.toLowerCase().includes(q) ||
      (g.serials || []).some((s) => s.toLowerCase().includes(q))
    );
  });
}

function renderView() {
  renderSectionTabs();
  const list = getFilteredGames();

  if (!list.length) {
    stripEl.innerHTML = '';
    folioEl.innerHTML = `<div class="empty-notice">No titles in this category match your current filter.</div>`;
    return;
  }

  if (!list.some((g) => g.id === selectedId)) {
    selectedId = list[0].id;
  }

  const current = list.find((g) => g.id === selectedId) || list[0];

  stripEl.innerHTML = list.map((g) => `
    <button class="disc-pill ${g.id === current.id ? 'active' : ''}" data-select="${g.id}">
      <span class="dot ${dotClass(g.online_status)}"></span>
      <span>${g.title}</span>
    </button>
  `).join('');

  const isIp = /^\d+\.\d+\.\d+\.\d+$/.test(current.dns_primary);
  const serialsHtml = (current.serials || [])
    .map((s) => `<span class="serial-code">${s}</span>`)
    .join('');

  folioEl.innerHTML = `
    <div class="folio-top">
      <div>
        <div class="folio-project">${current.project}</div>
        <h2 class="folio-title">${current.title}</h2>
      </div>
      <span class="status-badge ${badgeClass(current.online_status)}">
        <span class="dot ${dotClass(current.online_status)}"></span>
        ${current.online_status.charAt(0).toUpperCase() + current.online_status.slice(1)}
      </span>
    </div>

    <div class="folio-body">
      <div>
        <div class="meta-tags">
          ${
            current.requires_cfw
              ? `<span class="tag tag-cfw">CFW / HEN Required</span>`
              : `<span class="tag tag-ofw">Stock OFW Ready</span>`
          }
          ${trophyTag(current.trophies_status)}
        </div>

        <div class="serial-list">${serialsHtml}</div>

        <p class="folio-notes">${current.trophies_notes || ''}</p>
      </div>

      <div class="connection-box">
        <div class="conn-row">
          <div>
            <div class="conn-label">Primary DNS / Status</div>
            <div class="conn-value">${current.dns_primary}</div>
          </div>
          ${
            isIp
              ? `<button class="copy-btn" data-copy="${current.dns_primary}">Copy</button>`
              : `<span class="conn-label">Info</span>`
          }
        </div>
        ${
          current.dns_secondary && current.dns_secondary !== '—'
            ? `
          <div class="conn-row">
            <div>
              <div class="conn-label">Secondary DNS</div>
              <div class="conn-value">${current.dns_secondary}</div>
            </div>
            <button class="copy-btn" data-copy="${current.dns_secondary}">Copy</button>
          </div>
        `
            : ''
        }
      </div>
    </div>

    <div class="folio-footer">
      <span>Last checked: ${formatDate(current.last_checked)}</span>
      ${
        current.guide_url
          ? `<a href="${current.guide_url}" target="_blank" rel="noopener" class="guide-link">Setup Guide ↗</a>`
          : ''
      }
    </div>
  `;
}

async function init() {
  try {
    const res = await fetch(`./data/games.json?t=${Date.now()}`);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!Array.isArray(data) || !data.length) throw new Error('Empty');
    games = data;
  } catch (_) {
    games = [...FALLBACK_GAMES];
  }
  renderView();
}

document.addEventListener('click', (e) => {
  const catBtn = e.target.closest('[data-category]');
  if (catBtn) {
    activeCategory = catBtn.dataset.category;
    selectedId = null;
    renderView();
    return;
  }

  const pick = e.target.closest('[data-select]');
  if (pick) {
    selectedId = pick.dataset.select;
    renderView();
    return;
  }

  const copyBtn = e.target.closest('[data-copy]');
  if (copyBtn) {
    navigator.clipboard.writeText(copyBtn.dataset.copy).then(() => {
      const prev = copyBtn.textContent;
      copyBtn.textContent = 'Copied';
      copyBtn.classList.add('copied');
      setTimeout(() => {
        copyBtn.textContent = prev;
        copyBtn.classList.remove('copied');
      }, 1300);
    });
  }

  if (e.target.dataset.close) {
    document.getElementById(e.target.dataset.close).classList.remove('open');
  }
  if (e.target.classList.contains('modal-backdrop')) {
    e.target.classList.remove('open');
  }
});

document.getElementById('searchInput').addEventListener('input', (e) => {
  filters.search = e.target.value;
  renderView();
});

document.getElementById('ofwChip').addEventListener('click', (e) => {
  e.currentTarget.classList.toggle('active');
  filters.ofw = e.currentTarget.classList.contains('active');
  renderView();
});

document.getElementById('guideBtn').addEventListener('click', () => {
  document.getElementById('guideModal').classList.add('open');
});

document.getElementById('addGameBtn').addEventListener('click', () => {
  document.getElementById('addGameModal').classList.add('open');
});

document.getElementById('addGameForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const title = document.getElementById('fTitle').value.trim();
  const serialsRaw = document.getElementById('fSerials').value.trim();
  const project = document.getElementById('fProject').value.trim();
  const category = document.getElementById('fCategory').value;
  const requiresCfw = document.getElementById('fCfw').value === 'true';
  const dns1 = document.getElementById('fDns1').value.trim();
  const dns2 = document.getElementById('fDns2').value.trim() || '1.1.1.1';
  const trophies = document.getElementById('fTrophies').value;
  const guideUrl = document.getElementById('fUrl').value.trim();
  const notes = document.getElementById('fNotes').value.trim();

  const entry = {
    id: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
    title,
    serials: serialsRaw ? serialsRaw.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean) : [],
    project,
    category,
    dns_primary: dns1,
    dns_secondary: dns2,
    test_domain: '',
    requires_cfw: requiresCfw,
    online_status: category === 'unobtainable' ? 'offline' : category === 'restoring' ? 'partial' : 'online',
    trophies_status: trophies,
    trophies_notes: notes || 'Added manually.',
    last_checked: new Date().toISOString(),
    guide_url: guideUrl
  };

  games.unshift(entry);
  activeCategory = category;
  selectedId = entry.id;
  renderView();

  document.getElementById('jsonOut').textContent = JSON.stringify(entry, null, 2);
  document.getElementById('jsonWrap').style.display = 'block';
});

document.getElementById('copyJsonBtn').addEventListener('click', function () {
  const txt = document.getElementById('jsonOut').textContent;
  navigator.clipboard.writeText(txt).then(() => {
    this.textContent = 'Copied';
    this.classList.add('copied');
    setTimeout(() => {
      this.textContent = 'Copy JSON';
      this.classList.remove('copied');
    }, 1300);
  });
});

init();
