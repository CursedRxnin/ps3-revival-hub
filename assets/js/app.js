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
let selectedId = null;
const filters = {
  search: '',
  project: 'all',
  ofw: false,
  platinum: false,
  online: false
};

const railEl = document.getElementById('discRail');
const folioEl = document.getElementById('folioCard');
const queueEl = document.getElementById('queueList');
const projectSelect = document.getElementById('projectSelect');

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

function ledClass(status) {
  if (status === 'online') return 'led-online';
  if (status === 'partial') return 'led-partial';
  return 'led-offline';
}

function pillClass(status) {
  if (status === 'online') return 'sp-online';
  if (status === 'partial') return 'sp-partial';
  return 'sp-offline';
}

function trophyHtml(status) {
  if (status === 'full') return `<span class="badge b-full">Platinum Obtainable</span>`;
  if (status === 'partial') return `<span class="badge b-part">Partial Trophies</span>`;
  return `<span class="badge b-none">No Online Trophies</span>`;
}

function getFiltered() {
  const q = filters.search.trim().toLowerCase();
  return games.filter((g) => {
    const matchText =
      !q ||
      g.title.toLowerCase().includes(q) ||
      g.project.toLowerCase().includes(q) ||
      (g.serials || []).some((s) => s.toLowerCase().includes(q));
    const matchProj = filters.project === 'all' || g.project === filters.project;
    const matchOfw = !filters.ofw || !g.requires_cfw;
    const matchPlat = !filters.platinum || g.trophies_status === 'full';
    const matchOnline = !filters.online || g.online_status === 'online';
    return matchText && matchProj && matchOfw && matchPlat && matchOnline;
  });
}

function buildProjectSelect() {
  projectSelect.innerHTML = '<option value="all">All Projects</option>';
  [...new Set(games.map((g) => g.project))].sort().forEach((p) => {
    const opt = document.createElement('option');
    opt.value = p;
    opt.textContent = p;
    projectSelect.appendChild(opt);
  });
}

function updateCounters() {
  document.getElementById('cntTotal').textContent = games.length;
  document.getElementById('cntOnline').textContent = games.filter((g) => g.online_status === 'online').length;
  document.getElementById('cntPlat').textContent = games.filter((g) => g.trophies_status === 'full').length;
}

function renderAll() {
  const list = getFiltered();

  if (!list.length) {
    railEl.innerHTML = '';
    queueEl.innerHTML = '';
    folioEl.innerHTML = `<div style="color:var(--ink-dim); text-align:center; padding:32px;">No titles match your filters.</div>`;
    return;
  }

  if (!list.some((g) => g.id === selectedId)) {
    selectedId = list[0].id;
  }

  const active = list.find((g) => g.id === selectedId) || list[0];

  railEl.innerHTML = list.map((g) => {
    const serial = g.serials && g.serials[0] ? g.serials[0] : 'PS3';
    return `
      <button class="disc-tab ${g.id === active.id ? 'selected' : ''}" data-pick="${g.id}">
        <div class="disc-tab-top">
          <span>${serial}</span>
          <span class="led ${ledClass(g.online_status)}"></span>
        </div>
        <div class="disc-tab-name">${g.title}</div>
      </button>
    `;
  }).join('');

  const isIp = /^\d+\.\d+\.\d+\.\d+$/.test(active.dns_primary);
  const serialTags = (active.serials || []).map((s) => `<span class="serial-tag">${s}</span>`).join('');
  const statusLabel = active.online_status.toUpperCase();

  folioEl.innerHTML = `
    <div>
      <div class="folio-head">
        <div>
          <div class="folio-project">${active.project}</div>
          <h2 class="folio-title">${active.title}</h2>
        </div>
        <span class="status-pill ${pillClass(active.online_status)}">
          <span class="led ${ledClass(active.online_status)}"></span>
          ${statusLabel}
        </span>
      </div>

      <div class="serials">${serialTags}</div>

      <div class="badges">
        ${
          active.requires_cfw
            ? `<span class="badge b-cfw">CFW / HEN Required</span>`
            : `<span class="badge b-ofw">Stock OFW Ready</span>`
        }
        ${trophyHtml(active.trophies_status)}
      </div>

      <p class="folio-notes">${active.trophies_notes || ''}</p>
    </div>

    <div>
      <div class="dns-box">
        <div class="dns-row">
          <div>
            <div class="dns-lbl">Primary DNS</div>
            <div class="dns-addr">${active.dns_primary}</div>
          </div>
          ${
            isIp
              ? `<button class="copy-btn" data-copy="${active.dns_primary}">Copy</button>`
              : `<span class="dns-lbl">PATCH</span>`
          }
        </div>
        ${
          active.dns_secondary && active.dns_secondary !== '—'
            ? `
          <div class="dns-row">
            <div>
              <div class="dns-lbl">Secondary DNS</div>
              <div class="dns-addr">${active.dns_secondary}</div>
            </div>
            <button class="copy-btn" data-copy="${active.dns_secondary}">Copy</button>
          </div>
        `
            : ''
        }
      </div>

      <div class="folio-foot">
        <span>Checked: ${formatStamp(active.last_checked)}</span>
        ${
          active.guide_url
            ? `<a href="${active.guide_url}" target="_blank" rel="noopener" class="guide-ref">Setup Guide ↗</a>`
            : ''
        }
      </div>
    </div>
  `;

  queueEl.innerHTML = `<div class="queue-heading">Titles in View (${list.length})</div>` + list.map((g) => `
    <div class="queue-item ${g.id === active.id ? 'active' : ''}" data-pick="${g.id}">
      <div>
        <div class="q-title">${g.title}</div>
        <div class="q-sub">${g.project} • ${g.requires_cfw ? 'CFW/HEN' : 'OFW'}</div>
      </div>
      <span class="led ${ledClass(g.online_status)}"></span>
    </div>
  `).join('');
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
  buildProjectSelect();
  updateCounters();
  renderAll();
}

folioEl.addEventListener('mousemove', (e) => {
  const rect = folioEl.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 100;
  const y = ((e.clientY - rect.top) / rect.height) * 100;
  folioEl.style.setProperty('--mx', `${x}%`);
  folioEl.style.setProperty('--my', `${y}%`);
});

document.addEventListener('click', (e) => {
  const pick = e.target.closest('[data-pick]');
  if (pick) {
    selectedId = pick.dataset.pick;
    renderAll();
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
  if (e.target.classList.contains('modal-bg')) {
    e.target.classList.remove('open');
  }
});

document.getElementById('searchInput').addEventListener('input', (e) => {
  filters.search = e.target.value;
  renderAll();
});

projectSelect.addEventListener('change', (e) => {
  filters.project = e.target.value;
  renderAll();
});

document.querySelectorAll('.chip-toggle').forEach((btn) => {
  btn.addEventListener('click', () => {
    const k = btn.dataset.filter;
    btn.classList.toggle('active');
    filters[k] = btn.classList.contains('active');
    renderAll();
  });
});

document.getElementById('waveCycleBtn').addEventListener('click', (e) => {
  const name = waveEngine.cyclePalette();
  e.currentTarget.textContent = `Wave: ${name}`;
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
  selectedId = entry.id;
  buildProjectSelect();
  updateCounters();
  renderAll();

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
