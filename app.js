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

function getCoverCandidates(game) {
  if (game.cover_url) return [game.cover_url];
  const serials = (game.serials || []).filter(code => /^(BLUS|BCUS|BLES|BCES|BLAS|BCAS)\d{5}$/.test(code));
  return serials.flatMap(serial => {
    const region = /^(BLUS|BCUS|BLAS|BCAS)/.test(serial) ? 'US' : 'EU';
    return [
      `https://art.gametdb.com/ps3/cover/${region}/${serial}.jpg`,
      `https://art.gametdb.com/ps3/coverHQ/${region}/${serial}.jpg`
    ];
  });
}
window.ps3CoverFallback = function(img) {
  let urls = [];
  try { urls = JSON.parse(img.dataset.fallbacks || '[]'); } catch {}
  const next = Number(img.dataset.next || 0);
  if (next < urls.length) {
    img.dataset.next = String(next + 1);
    img.src = urls[next];
  } else {
    img.classList.add('cover-failed');
    img.remove();
    img.closest('.game-cover')?.classList.add('cover-placeholder');
  }
};
function buildCoverHtml(game, isLarge = false) {
  const [c1, c2] = Array.isArray(game.cover_accent) && game.cover_accent.length === 2
    ? game.cover_accent : ['#12345a', '#087fbd'];
  const candidates = getCoverCandidates(game);
  const fallbacks = escapeHtml(JSON.stringify(candidates));
  const imgTag = candidates.length
    ? `<img class="game-cover-image" src="${escapeHtml(candidates[0])}" data-fallbacks="${fallbacks}" data-next="1" alt="${escapeHtml(game.title)} cover" loading="lazy" referrerpolicy="no-referrer" onerror="window.ps3CoverFallback(this)" />`
    : '';
  return `<div class="game-cover ${isLarge ? 'game-cover-large' : ''}" style="--cover-a:${escapeHtml(c1)};--cover-b:${escapeHtml(c2)}">
    <div class="game-cover-strip"><span>PS3</span><span>BLU-RAY DISC</span></div>
    <div class="game-cover-art">${imgTag}<span class="cover-monogram">${escapeHtml(getTitleMonogram(game.title))}</span></div>
    <div class="game-cover-shine"></div>
  </div>`;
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
  const statusLabel = game.online_status === 'online'
    ? (getLang()==='ru'?'Доступен':'Listed playable')
    : game.online_status === 'partial'
      ? (getLang()==='ru'?'Тестирование':'Testing / partial')
      : (getLang()==='ru'?'Офлайн':'Offline');
  const statusClass = getStatusBadgeClass(game.online_status);
  const trophyLabel = game.trophies_status === 'full'
    ? (getLang()==='ru'?'Платина достижима':'Platinum obtainable')
    : game.trophies_status === 'partial'
      ? (getLang()==='ru'?'Часть трофеев':'Partial trophies')
      : game.trophies_status === 'none'
        ? (getLang()==='ru'?'Платина недоступна':'Platinum unavailable')
        : (getLang()==='ru'?'Не подтверждено':'Unconfirmed');
  const serial = (game.serials || [])[0] || '';
  return `<article class="game-card" data-state="${escapeHtml(game.online_status)}">
    <a class="game-card-link" href="game.html?id=${encodeURIComponent(game.id)}" aria-label="${escapeHtml(game.title)}">
      ${buildCoverHtml(game)}
      <div class="game-card-info">
        <div class="game-card-title">${escapeHtml(game.title)}</div>
        <div class="game-card-project">${escapeHtml(game.project || '—')}</div>
        <div class="game-card-badges">
          <span class="row-status ${statusClass}">${escapeHtml(statusLabel)}</span>
          <span class="game-trophy-pill">${escapeHtml(trophyLabel)}</span>
        </div>
        <div class="game-card-foot"><span>${escapeHtml(serial)}</span><span>${game.requires_cfw?'CFW / HEN':'OFW'}</span></div>
      </div>
    </a>
  </article>`;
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

  dom.ledger.innerHTML = `<div class="catalog-results"><span>${getLang()==='ru'?'Найдено игр':'Games found'}</span><b>${filtered.length}</b></div><div class="game-grid">${filtered.map(renderRow).join('')}</div>`;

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
