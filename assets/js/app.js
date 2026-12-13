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
const state = {
  search: '',
  project: 'all',
  ofw: false,
  platinum: false,
  online: false
};

const gridEl = document.getElementById('archiveGrid');
const projectSelect = document.getElementById('projectFilter');
const dbFeedEl = document.getElementById('dbFeedLabel');
const counterEl = document.getElementById('resultCounter');

function formatStamp(iso) {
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

function buildProjectOptions() {
  projectSelect.innerHTML = '<option value="all">All Revival Projects</option>';
  const list = [...new Set(games.map((g) => g.project))].sort();
  list.forEach((proj) => {
    const opt = document.createElement('option');
    opt.value = proj;
    opt.textContent = proj;
    projectSelect.appendChild(opt);
  });
}

function updateTelemetry() {
  document.getElementById('metricTotal').textContent = games.length;
  document.getElementById('metricOnline').textContent = games.filter((g) => g.online_status === 'online').length;
  document.getElementById('metricPlatinum').textContent = games.filter((g) => g.trophies_status === 'full').length;
}

function stateBadge(status) {
  if (status === 'online') {
    return `<span class="state-badge st-online"><span class="state-dot"></span>ONLINE</span>`;
  }
  if (status === 'partial') {
    return `<span class="state-badge st-partial"><span class="state-dot"></span>PARTIAL</span>`;
  }
  return `<span class="state-badge st-offline"><span class="state-dot"></span>OFFLINE</span>`;
}

function trophyBadge(status) {
  if (status === 'full') return `<span class="cap-tag cap-plat-full">Platinum Obtainable</span>`;
  if (status === 'partial') return `<span class="cap-tag cap-plat-part">Partial Trophies</span>`;
  return `<span class="cap-tag cap-plat-none">No Online Trophies</span>`;
}

function renderPlates() {
  const q = state.search.trim().toLowerCase();

  const filtered = games.filter((g) => {
    const matchQuery =
      !q ||
      g.title.toLowerCase().includes(q) ||
      g.project.toLowerCase().includes(q) ||
      (g.serials || []).some((s) => s.toLowerCase().includes(q));
    const matchProject = state.project === 'all' || g.project === state.project;
    const matchOfw = !state.ofw || !g.requires_cfw;
    const matchPlat = !state.platinum || g.trophies_status === 'full';
    const matchOnline = !state.online || g.online_status === 'online';
    return matchQuery && matchProject && matchOfw && matchPlat && matchOnline;
  });

  counterEl.textContent = `SHOWING ${filtered.length} / ${games.length}`;

  if (!filtered.length) {
    gridEl.innerHTML = `<div class="empty-state">No archived titles match the selected filters.</div>`;
    return;
  }

  gridEl.innerHTML = filtered.map((g) => {
    const isIp = /^\d+\.\d+\.\d+\.\d+$/.test(g.dns_primary);
    const serialsHtml = (g.serials || []).map((s) => `<span class="serial-pill">${s}</span>`).join('');

    return `
      <article class="disc-plate">
        <div>
          <div class="plate-top">
            <span class="project-stamp">${g.project}</span>
            ${stateBadge(g.online_status)}
          </div>

          <h2 class="plate-title">${g.title}</h2>
          <div class="serial-strip">${serialsHtml}</div>

          <div class="capability-row">
            ${
              g.requires_cfw
                ? `<span class="cap-tag cap-cfw">CFW / HEN Patch</span>`
                : `<span class="cap-tag cap-ofw">Stock OFW</span>`
            }
            ${trophyBadge(g.trophies_status)}
          </div>

          <p class="plate-notes">${g.trophies_notes || ''}</p>
        </div>

        <div>
          <div class="service-box">
            <div class="service-line">
              <div>
                <div class="service-k">Primary DNS / Route</div>
                <div class="service-v">${g.dns_primary}</div>
              </div>
              ${
                isIp
                  ? `<button class="grab-btn" data-copy="${g.dns_primary}">Copy</button>`
                  : `<span class="service-k">PATCH</span>`
              }
            </div>
            ${
              g.dns_secondary && g.dns_secondary !== '—'
                ? `
              <div class="service-line">
                <div>
                  <div class="service-k">Secondary DNS</div>
                  <div class="service-v">${g.dns_secondary}</div>
                </div>
                <button class="grab-btn" data-copy="${g.dns_secondary}">Copy</button>
              </div>
            `
                : ''
            }
          </div>

          <div class="plate-foot">
            <span>SYNC: ${formatStamp(g.last_checked)}</span>
            ${
              g.guide_url
                ? `<a href="${g.guide_url}" target="_blank" rel="noopener" class="doc-link">Guide ↗</a>`
                : ''
            }
          </div>
        </div>
      </article>
    `;
  }).join('');
}

async function bootArchive() {
  try {
    const res = await fetch(`./data/games.json?t=${Date.now()}`);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!Array.isArray(data) || !data.length) throw new Error('Empty');
    games = data;
    dbFeedEl.textContent = 'LIVE JSON FEED ACTIVE';
  } catch (_) {
    games = [...FALLBACK_GAMES];
    dbFeedEl.textContent = 'LOCAL CACHE FALLBACK';
  }
  buildProjectOptions();
  updateTelemetry();
  renderPlates();
}

document.getElementById('searchInput').addEventListener('input', (e) => {
  state.search = e.target.value;
  renderPlates();
});

projectSelect.addEventListener('change', (e) => {
  state.project = e.target.value;
  renderPlates();
});

document.querySelectorAll('.mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.mode;
    btn.classList.toggle('active');
    state[key] = btn.classList.contains('active');
    renderPlates();
  });
});

document.getElementById('paletteCycleBtn').addEventListener('click', (e) => {
  const paletteName = waveEngine.cyclePalette();
  e.currentTarget.textContent = `Wave: ${paletteName}`;
});

document.getElementById('openGuideModal').addEventListener('click', () => {
  document.getElementById('guideOverlay').classList.add('open');
});

document.getElementById('openSubmitModal').addEventListener('click', () => {
  document.getElementById('submitOverlay').classList.add('open');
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
  if (e.target.classList.contains('overlay')) {
    e.target.classList.remove('open');
  }
});

document.getElementById('submitForm').addEventListener('submit', (e) => {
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

  const item = {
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

  games.unshift(item);
  buildProjectOptions();
  updateTelemetry();
  renderPlates();

  document.getElementById('snippetBox').textContent = JSON.stringify(item, null, 2);
  document.getElementById('snippetWrap').style.display = 'block';
});

document.getElementById('copySnippetBtn').addEventListener('click', function () {
  const txt = document.getElementById('snippetBox').textContent;
  navigator.clipboard.writeText(txt).then(() => {
    this.textContent = 'Copied';
    this.classList.add('copied');
    setTimeout(() => {
      this.textContent = 'Copy JSON';
      this.classList.remove('copied');
    }, 1300);
  });
});

bootArchive();
