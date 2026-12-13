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

const waveEngine = new XmbWaveEngine('xmb-canvas');

let games = [];
const filters = {
  search: '',
  project: 'all',
  ofw: false,
  platinum: false,
  online: false
};

const gridEl = document.getElementById('cardsGrid');
const projectSelect = document.getElementById('projectSelect');
const dbStatusEl = document.getElementById('dbStatus');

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

function populateProjects() {
  projectSelect.innerHTML = '<option value="all">All Projects</option>';
  const unique = [...new Set(games.map((g) => g.project))].sort();
  unique.forEach((p) => {
    const opt = document.createElement('option');
    opt.value = p;
    opt.textContent = p;
    projectSelect.appendChild(opt);
  });
}

function renderStats() {
  document.getElementById('statTotal').textContent = games.length;
  document.getElementById('statOnline').textContent = games.filter((g) => g.online_status === 'online').length;
  document.getElementById('statPlatinum').textContent = games.filter((g) => g.trophies_status === 'full').length;
}

function statusBadgeHtml(status) {
  if (status === 'online') {
    return `<span class="status-badge st-online"><span class="status-dot"></span>Online</span>`;
  }
  if (status === 'partial') {
    return `<span class="status-badge st-partial"><span class="status-dot"></span>Partial</span>`;
  }
  return `<span class="status-badge st-offline"><span class="status-dot"></span>Offline</span>`;
}

function trophyTagHtml(status) {
  if (status === 'full') return `<span class="tag tag-plat">Platinum Obtainable</span>`;
  if (status === 'partial') return `<span class="tag tag-part">Partial Trophies</span>`;
  return `<span class="tag tag-none">No Online Trophies</span>`;
}

function renderCards() {
  const q = filters.search.trim().toLowerCase();

  const list = games.filter((g) => {
    const matchText =
      !q ||
      g.title.toLowerCase().includes(q) ||
      g.project.toLowerCase().includes(q) ||
      (g.serials || []).some((s) => s.toLowerCase().includes(q));
    const matchProject = filters.project === 'all' || g.project === filters.project;
    const matchOfw = !filters.ofw || !g.requires_cfw;
    const matchPlat = !filters.platinum || g.trophies_status === 'full';
    const matchOnline = !filters.online || g.online_status === 'online';
    return matchText && matchProject && matchOfw && matchPlat && matchOnline;
  });

  if (!list.length) {
    gridEl.innerHTML = `<div class="empty-box">No games match the current filters.</div>`;
    return;
  }

  gridEl.innerHTML = list.map((g) => {
    const isIp = /^\d+\.\d+\.\d+\.\d+$/.test(g.dns_primary);
    const serialsHtml = (g.serials || []).map((s) => `<span class="id-chip">${s}</span>`).join('');

    return `
      <article class="game-card">
        <div>
          <div class="card-top">
            <div>
              <h2 class="card-title">${g.title}</h2>
              <div class="card-meta">
                <span>${g.project}</span>
                ${serialsHtml}
              </div>
            </div>
            ${statusBadgeHtml(g.online_status)}
          </div>

          <div class="badges-line">
            ${
              g.requires_cfw
                ? `<span class="tag tag-cfw">CFW / HEN Required</span>`
                : `<span class="tag tag-ofw">Stock OFW Ready</span>`
            }
            ${trophyTagHtml(g.trophies_status)}
          </div>

          <p class="card-notes">${g.trophies_notes || ''}</p>
        </div>

        <div>
          <div class="dns-block">
            <div class="dns-item">
              <div>
                <div class="dns-k">Primary DNS</div>
                <div class="dns-v">${g.dns_primary}</div>
              </div>
              ${
                isIp
                  ? `<button class="copy-btn" data-copy="${g.dns_primary}">Copy</button>`
                  : `<span class="dns-k">Patch</span>`
              }
            </div>
            ${
              g.dns_secondary && g.dns_secondary !== '—'
                ? `
              <div class="dns-item">
                <div>
                  <div class="dns-k">Secondary DNS</div>
                  <div class="dns-v">${g.dns_secondary}</div>
                </div>
                <button class="copy-btn" data-copy="${g.dns_secondary}">Copy</button>
              </div>
            `
                : ''
            }
          </div>

          <div class="card-foot">
            <span>Checked: ${formatDate(g.last_checked)}</span>
            ${
              g.guide_url
                ? `<a href="${g.guide_url}" target="_blank" rel="noopener" class="guide-link">Guide ↗</a>`
                : ''
            }
          </div>
        </div>
      </article>
    `;
  }).join('');
}

async function init() {
  try {
    const res = await fetch(`./data/games.json?t=${Date.now()}`);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!Array.isArray(data) || !data.length) throw new Error('Empty');
    games = data;
    dbStatusEl.textContent = 'Synced with data/games.json';
  } catch (_) {
    games = [...FALLBACK_GAMES];
    dbStatusEl.textContent = 'Using fallback list';
  }
  populateProjects();
  renderStats();
  renderCards();
}

document.getElementById('searchInput').addEventListener('input', (e) => {
  filters.search = e.target.value;
  renderCards();
});

projectSelect.addEventListener('change', (e) => {
  filters.project = e.target.value;
  renderCards();
});

document.querySelectorAll('.filter-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.key;
    btn.classList.toggle('active');
    filters[key] = btn.classList.contains('active');
    renderCards();
  });
});

document.getElementById('waveBtn').addEventListener('click', (e) => {
  const name = waveEngine.cyclePalette();
  e.currentTarget.textContent = `Wave: ${name}`;
});

document.getElementById('openGuideBtn').addEventListener('click', () => {
  document.getElementById('guideModal').classList.add('open');
});

document.getElementById('openAddBtn').addEventListener('click', () => {
  document.getElementById('addModal').classList.add('open');
});

document.addEventListener('click', (e) => {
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
  if (e.target.classList.contains('modal-bg')) {
    e.target.classList.remove('open');
  }
});

document.getElementById('addForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const title = document.getElementById('inTitle').value.trim();
  const serialsRaw = document.getElementById('inSerials').value.trim();
  const project = document.getElementById('inProject').value.trim();
  const requiresCfw = document.getElementById('inCfw').value === 'true';
  const dns1 = document.getElementById('inDns1').value.trim();
  const dns2 = document.getElementById('inDns2').value.trim() || '1.1.1.1';
  const trophies = document.getElementById('inTrophies').value;
  const guideUrl = document.getElementById('inUrl').value.trim();
  const notes = document.getElementById('inNotes').value.trim();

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
    trophies_status: trophies,
    trophies_notes: notes || 'Added manually.',
    last_checked: new Date().toISOString(),
    guide_url: guideUrl
  };

  games.unshift(entry);
  populateProjects();
  renderStats();
  renderCards();

  document.getElementById('jsonOutput').textContent = JSON.stringify(entry, null, 2);
  document.getElementById('jsonWrap').style.display = 'block';
});

document.getElementById('copyJsonBtn').addEventListener('click', function () {
  const txt = document.getElementById('jsonOutput').textContent;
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
