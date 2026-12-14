import {t,bindLanguage,getLang} from './i18n.js';
/**
 * PS3 Revival & Trophy Hub — Catalog Controller
 * Clean, modular UI rendering for official, restored, restoring, and unobtainable PS3 titles.
 */

const SECTIONS = [
  {
    id: 'official',
    title: 'Official Servers', titleKey:'officialTab',
    desc: 'Publisher servers still online on PS3', descKey:'officialDesc'
  },
  {
    id: 'restored',
    title: 'Restored Servers', titleKey:'restoredTab',
    desc: 'Playable via fan-made DNS or patches', descKey:'restoredDesc'
  },
  {
    id: 'restoring',
    title: 'In Restoration', titleKey:'restoringTab',
    desc: 'Active reverse-engineering & testing', descKey:'restoringDesc'
  },
  {
    id: 'unobtainable',
    title: 'Unobtainable Platinum', titleKey:'unobtainableTab',
    desc: 'Servers shut down, online trophies locked', descKey:'unobtainableDesc'
  }
];

const state = {
  games: [],
  activeCategory: 'restored',
  selectedId: null,
  filters: {
    search: '',
    project: '',
    ofwOnly: false
  }
};

const dom = {
  stats: document.getElementById('stats'),
  tabs: document.getElementById('sectionTabs'),
  projectChips: document.getElementById('projectChips'),
  ledger: document.getElementById('folioPanel'),
  searchInput: document.getElementById('searchInput'),
  ofwChip: document.getElementById('ofwChip'),
  addGameBtn: document.getElementById('addGameBtn'),
  addGameModal: document.getElementById('addGameModal'),
  addGameForm: document.getElementById('addGameForm'),
  jsonWrap: document.getElementById('jsonWrap'),
  jsonOut: document.getElementById('jsonOut'),
  copyJsonBtn: document.getElementById('copyJsonBtn')
};

/* --------------------------------------------------------------------------
   Helpers
   -------------------------------------------------------------------------- */

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDate(iso) {
  if (!iso) return 'N/A';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(getLang()==='ru'?'ru-RU':'en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric'
  });
}

function getTitleMonogram(title) {
  const words = title
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .split(/\s+/)
    .filter((w) => !['the', 'of', 'and', 'for', 'a', 'an'].includes(w.toLowerCase()));
  if (!words.length) return 'PS3';
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return (words[0][0] + words[1][0] + (words[2]?.[0] || '')).toUpperCase();
}

function buildCoverHtml(game, isLarge = false) {
  const [c1, c2] = Array.isArray(game.cover_accent) && game.cover_accent.length === 2
    ? game.cover_accent
    : ['#1e293b', '#0284c7'];
  const monogram = escapeHtml(getTitleMonogram(game.title));
  // GameTDB hosts original PS3 box scans keyed by the disc serial. Prefer a
  // user-supplied cover_url, otherwise resolve the first known retail serial.
  const serial = (game.serials || []).find((code) => /^(BLUS|BCUS|BLES|BCES|BLAS|BCAS)\d{5}$/.test(code));
  const region = serial && /^(BLUS|BCUS|BLAS|BCAS)/.test(serial) ? 'US' : 'EU';
  const coverUrl = game.cover_url || (serial ? `https://art.gametdb.com/ps3/cover/${region}/${serial}.jpg` : '');
  const imgTag = coverUrl
    ? `<img src="${escapeHtml(coverUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()" />`
    : '';

  return `
    <div class="ps3-cover ${isLarge ? 'ps3-cover-lg' : ''}" style="--c1:${escapeHtml(c1)}; --c2:${escapeHtml(c2)};" aria-hidden="true">
      <div class="ps3-cover-header">PS3</div>
      <div class="ps3-cover-art">
        <span>${monogram}</span>
        ${imgTag}
      </div>
    </div>
  `;
}

function getStatusBadgeClass(status) {
  if (status === 'online') return 'sb-online';
  if (status === 'partial') return 'sb-partial';
  return 'sb-offline';
}

function getTrophyTagHtml(status) {
  switch (status) {
    case 'full':
      return '<span class="tag tag-plat">Platinum Obtainable</span>';
    case 'partial':
      return '<span class="tag tag-part">Partial Trophies</span>';
    case 'none':
      return '<span class="tag tag-none">Platinum Unobtainable</span>';
    default:
      return '<span class="tag tag-unk">Trophies Unconfirmed</span>';
  }
}

/* --------------------------------------------------------------------------
   Filtering
   -------------------------------------------------------------------------- */

function getFilteredGames() {
  const query = state.filters.search.trim().toLowerCase();

  return state.games.filter((game) => {
    const category = game.category || 'restored';
    if (category !== state.activeCategory) return false;
    if (state.filters.ofwOnly && game.requires_cfw) return false;
    if (state.filters.project && game.project !== state.filters.project) return false;

    if (!query) return true;

    const inTitle = game.title.toLowerCase().includes(query);
    const inProject = game.project.toLowerCase().includes(query);
    const inSerials = (game.serials || []).some((s) => s.toLowerCase().includes(query));
    return inTitle || inProject || inSerials;
  });
}

/* --------------------------------------------------------------------------
   Rendering
   -------------------------------------------------------------------------- */

function renderStats() {
  const total = state.games.length;
  const countByStatus = (st) => state.games.filter((g) => g.online_status === st).length;
  const pct = (count) => (total ? ((count / total) * 100).toFixed(1) : '0');

  const onlineCount = countByStatus('online');
  const partialCount = countByStatus('partial');
  const offlineCount = countByStatus('offline');
  const stockCount = state.games.filter((g) => !g.requires_cfw).length;
  const projectCount = new Set(state.games.map((g) => g.project)).size;

  dom.stats.innerHTML = `
    <div class="pulse">
      <div class="pulse-num">
        <b>${onlineCount}/${total}</b>
        <span>titles playable online</span>
      </div>
      <div>
        <div class="pulse-bar">
          <i class="p-on" style="width:${pct(onlineCount)}%"></i>
          <i class="p-part" style="width:${pct(partialCount)}%"></i>
          <i class="p-off" style="width:${pct(offlineCount)}%"></i>
        </div>
        <div class="pulse-leg">
          <span>${onlineCount} online</span>
          <span>${partialCount} partial / testing</span>
          <span>${offlineCount} offline</span>
          <span>${stockCount} stock OFW</span>
          <span>${projectCount} networks</span>
        </div>
      </div>
    </div>
  `;
}

function renderSectionTabs() {
  dom.tabs.innerHTML = SECTIONS.map((section, idx) => {
    const count = state.games.filter((g) => (g.category || 'restored') === section.id).length;
    const isActive = section.id === state.activeCategory;

    return `
      <button class="sec-tab ${isActive ? 'active' : ''}" data-category="${section.id}" type="button">
        <div class="sec-tab-top">
          <span><em>0${idx + 1}</em>${escapeHtml(t(section.titleKey))}</span>
          <span class="sec-count">${count}</span>
        </div>
        <span class="sec-desc">${escapeHtml(t(section.descKey))}</span>
      </button>
    `;
  }).join('');
}

function renderProjectChips() {
  const projects = [
    ...new Set(
      state.games
        .filter((g) => (g.category || 'restored') === state.activeCategory)
        .map((g) => g.project)
    )
  ];

  if (projects.length < 2) {
    dom.projectChips.innerHTML = '';
    return;
  }

  dom.projectChips.innerHTML = ['', ...projects]
    .map((proj) => {
      const active = state.filters.project === proj ? 'active' : '';
      return `<button class="filter-chip ${active}" data-project="${escapeHtml(proj)}" type="button">${escapeHtml(proj || 'All Networks')}</button>`;
    })
    .join('');
}

function renderRow(game) {
  const isOpen = game.id === state.selectedId;
  const isIpAddress = /^\d+\.\d+\.\d+\.\d+$/.test(game.dns_primary);
  const statusLabel = game.online_status === 'online' ? t('listedPlayable') : game.online_status === 'partial' ? t('testingPartial') : t('offlineStatus');
  const statusDetail = game.online_status === 'online'
    ? 'A community or publisher route is listed. This does not guarantee 24/7 uptime or active opponents.'
    : game.online_status === 'partial'
      ? 'Testing, limited features, scheduled playtests or an unfinished restoration. Check the operator before connecting.'
      : 'The original online service is closed and no public replacement is listed here.';

  const serialsHtml = (game.serials || [])
    .map((code) => `<span class="serial-code">${escapeHtml(code)}</span>`)
    .join('');

  const secondaryDnsHtml =
    game.dns_secondary && game.dns_secondary !== '—'
      ? `
        <div class="conn-row">
          <div>
            <div class="conn-label">Secondary DNS</div>
            <div class="conn-value">${escapeHtml(game.dns_secondary)}</div>
          </div>
          <button class="copy-btn" data-copy="${escapeHtml(game.dns_secondary)}" type="button">Copy</button>
        </div>
      `
      : '';

  const expandedBody = isOpen
    ? `
      <div class="row-body">
        ${buildCoverHtml(game, true)}

        <div>
          ${serialsHtml ? `<div class="serial-list">${serialsHtml}</div>` : ''}
          <p class="folio-notes">${escapeHtml(game.trophies_notes || '')}</p>
          <div class="status-explainer"><strong>Server status — what this means</strong><p>${escapeHtml(game.status_detail || statusDetail)}</p></div>
          <div class="community-plan"><strong>Community plans &amp; progress</strong><p>${escapeHtml(game.community_plan || 'No specific public roadmap is recorded. Check the linked project for confirmed announcements; do not assume an unannounced restoration is planned.')}</p></div>
          ${
            game.verified === false
              ? '<p class="warn-note">Unverified entry — confirm DNS and trophy details in the project guide before relying on it.</p>'
              : ''
          }
          <a class="detail-link" href="game.html?id=${encodeURIComponent(game.id)}">${getLang()==='ru'?'Открыть страницу игры →':'Open game page →'}</a>
          <div class="folio-footer">
            <span>${getLang()==='ru'?'Проверено':'Verified'} ${formatDate(game.last_checked)}</span>
            ${
              game.guide_url
                ? `<a href="${escapeHtml(game.guide_url)}" target="_blank" rel="noopener" class="guide-link">Official Setup Guide ↗</a>`
                : ''
            }
          </div>
        </div>

        <div class="connection-box">
          <div class="conn-row">
            <div>
              <div class="conn-label">Primary DNS / Connection</div>
              <div class="conn-value">${escapeHtml(game.dns_primary)}</div>
            </div>
            ${
              isIpAddress
                ? `<button class="copy-btn" data-copy="${escapeHtml(game.dns_primary)}" type="button">Copy</button>`
                : ''
            }
          </div>
          ${secondaryDnsHtml}
        </div>
      </div>
    `
    : '';

  return `
    <article class="row ${isOpen ? 'open' : ''}" data-state="${escapeHtml(game.online_status)}">
      <button class="row-head" data-select="${escapeHtml(game.id)}" aria-expanded="${isOpen}" type="button">
        ${buildCoverHtml(game, false)}

        <span class="row-main">
          <b class="row-title">${escapeHtml(game.title)}</b>
          <span class="row-proj">${escapeHtml(game.project)}${game.verified === false ? ' · Needs re-check' : ''}</span>
        </span>

        <span class="row-tags">
          ${
            game.requires_cfw
              ? '<span class="tag tag-cfw">CFW / HEN</span>'
              : '<span class="tag tag-ofw">Stock OFW</span>'
          }
          ${getTrophyTagHtml(game.trophies_status)}
        </span>

        <span class="row-status ${getStatusBadgeClass(game.online_status)}">${escapeHtml(statusLabel)}</span>
        <span class="chev" aria-hidden="true"></span>
      </button>
      ${expandedBody}
    </article>
  `;
}

function render() {
  renderStats();
  const live = document.getElementById('liveSummary');
  if (live) { const total=state.games.length; const count=k=>state.games.filter(g=>g.category===k).length; live.innerHTML = `<div class="live-stat"><b>${total}</b><span>${t('tracked')}</span></div><div class="live-stat"><b>${count('official')+count('restored')}</b><span>${t('working')}</span></div><div class="live-stat"><b>${count('restoring')}</b><span>${t('testing')}</span></div><div class="live-stat"><b>${count('unobtainable')}</b><span>${t('offline')}</span></div>`; } 
  renderSectionTabs();
  renderProjectChips();

  const filtered = getFilteredGames();
  if (!filtered.length) {
    const hasAnyInCategory = state.games.some((g) => (g.category || 'restored') === state.activeCategory);
    dom.ledger.innerHTML = `<div class="empty-notice">${
      hasAnyInCategory
        ? t('searchEmpty')
        : t('sectionEmpty')
    }</div>`;
    return;
  }

  dom.ledger.innerHTML = filtered.map(renderRow).join('');

  if (state.selectedId) {
    history.replaceState(null, '', `#${state.selectedId}`);
  }
}

/* --------------------------------------------------------------------------
   Event Listeners & Initialization
   -------------------------------------------------------------------------- */

function bindEvents() {
  document.addEventListener('click', (event) => {
    const tabBtn = event.target.closest('[data-category]');
    if (tabBtn) {
      state.activeCategory = tabBtn.dataset.category;
      state.filters.project = '';
      state.selectedId = null;
      render();
      return;
    }

    const projectChip = event.target.closest('[data-project]');
    if (projectChip) {
      state.filters.project = projectChip.dataset.project;
      state.selectedId = null;
      render();
      return;
    }

    const rowBtn = event.target.closest('[data-select]');
    if (rowBtn) {
      const id = rowBtn.dataset.select;
      state.selectedId = state.selectedId === id ? null : id;
      render();
      return;
    }

    const copyBtn = event.target.closest('[data-copy]');
    if (copyBtn) {
      navigator.clipboard.writeText(copyBtn.dataset.copy).then(() => {
        const original = copyBtn.textContent;
        copyBtn.textContent = 'Copied';
        copyBtn.classList.add('copied');
        setTimeout(() => {
          copyBtn.textContent = original;
          copyBtn.classList.remove('copied');
        }, 1300);
      });
      return;
    }

    if (event.target.dataset.close) {
      document.getElementById(event.target.dataset.close)?.classList.remove('open');
    }
    if (event.target.classList.contains('modal-backdrop')) {
      event.target.classList.remove('open');
    }
  });

  dom.searchInput.addEventListener('input', (event) => {
    state.filters.search = event.target.value;
    render();
  });

  dom.ofwChip.addEventListener('click', () => {
    dom.ofwChip.classList.toggle('active');
    state.filters.ofwOnly = dom.ofwChip.classList.contains('active');
    render();
  });

  dom.addGameBtn.addEventListener('click', () => {
    dom.addGameModal.classList.add('open');
  });

  dom.addGameForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const title = document.getElementById('fTitle').value.trim();
    const category = document.getElementById('fCategory').value;
    const serialsRaw = document.getElementById('fSerials').value.trim();
    const project = document.getElementById('fProject').value.trim();
    const dns1 = document.getElementById('fDns1').value.trim();
    const dns2 = document.getElementById('fDns2').value.trim() || '—';
    const requiresCfw = document.getElementById('fCfw').value === 'true';
    const trophies = document.getElementById('fTrophies').value;
    const guideUrl = document.getElementById('fUrl').value.trim();
    const coverUrl = document.getElementById('fCover').value.trim();
    const notes = document.getElementById('fNotes').value.trim();

    const entry = {
      id: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
      title,
      serials: serialsRaw
        ? serialsRaw.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean)
        : [],
      project,
      category,
      dns_primary: dns1,
      dns_secondary: dns2,
      test_domain: '',
      requires_cfw: requiresCfw,
      online_status: category === 'unobtainable' ? 'offline' : category === 'restoring' ? 'partial' : 'online',
      trophies_status: trophies,
      cover_accent: ['#1e293b', '#38bdf8'],
      ...(coverUrl ? { cover_url: coverUrl } : {}),
      trophies_notes: notes || 'Added manually.',
      last_checked: new Date().toISOString(),
      guide_url: guideUrl,
      verified: false
    };

    state.games.unshift(entry);
    state.activeCategory = category;
    state.selectedId = entry.id;
    render();

    dom.jsonOut.textContent = JSON.stringify(entry, null, 2);
    dom.jsonWrap.style.display = 'block';
  });

  dom.copyJsonBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(dom.jsonOut.textContent).then(() => {
      dom.copyJsonBtn.textContent = 'Copied';
      dom.copyJsonBtn.classList.add('copied');
      setTimeout(() => {
        dom.copyJsonBtn.textContent = 'Copy JSON';
        dom.copyJsonBtn.classList.remove('copied');
      }, 1300);
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === '/' && document.activeElement.tagName !== 'INPUT') {
      event.preventDefault();
      dom.searchInput.focus();
    }
    if (event.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop.open').forEach((modal) => modal.classList.remove('open'));
    }
  });
}

async function init() {
  bindLanguage();
  bindEvents();

  try {
    const response = await fetch(`./data/games.json?t=${Date.now()}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    state.games = Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Failed to load games.json:', error);
    state.games = [];
  }

  const hashId = location.hash.slice(1);
  const initialMatch = state.games.find((g) => g.id === hashId);
  if (initialMatch) {
    state.activeCategory = initialMatch.category || 'restored';
    state.selectedId = initialMatch.id;
  }

  render();
}

init();
