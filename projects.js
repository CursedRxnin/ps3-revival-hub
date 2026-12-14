import {bindLanguage,getLang} from './i18n.js';
bindLanguage();
const [games, projects] = await Promise.all([
  fetch('./data/games.json').then((r) => r.json()),
  fetch('./data/projects.json').then((r) => r.json())
]);

const by = {};
games.forEach((g) => (by[g.project] ||= []).push(g));
const names = Object.keys(by).sort((a, b) => by[b].length - by[a].length);

document.getElementById('projectGrid').innerHTML = names.map((n) => {
  const p = projects[n] || {};
  const chips = by[n].map((g) => `<a href="game.html?id=${encodeURIComponent(g.id)}">${g.title}</a>`).join('');
  return `
    <article class="card">
      <span class="ptype">${p.type || 'Project'} · ${by[n].length} ${by[n].length === 1 ? 'title' : 'titles'}</span>
      <h3>${n}</h3>
      <p>${p.desc || 'No description yet.'}</p>
      <div class="chips">${chips}</div>
      ${p.url ? `<a class="guide-link" href="${p.url}" target="_blank" rel="noopener">Project guide ↗</a>` : ''}
    </article>`;
}).join('');
