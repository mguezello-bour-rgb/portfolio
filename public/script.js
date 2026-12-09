// =========================================================
// Portfolio — logique du site public
// Les données viennent de /api/data (lecture seule).
// Toute modification se fait via /admin.
// =========================================================

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const PHONE_QUERY = window.matchMedia('(max-width: 760px)');
const IS_PHONE = PHONE_QUERY.matches;

const CATEGORIES = {
  projets: { label: 'Projet BUT', code: 'PRJ' },
  perso: { label: 'Projet personnel', code: 'PER' },
  reseaux: { label: 'Réseaux', code: 'RES' },
  telecoms: { label: 'Télécommunications', code: 'TEL' },
  dev: { label: 'Développement & automatisation', code: 'DEV' }
};

// Tous les éléments affichés, indexés pour la fenêtre de détail
const registry = [];

// ===============================
// 1) OUTILS
// ===============================

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function text(v, fallback = '') {
  return (typeof v === 'string' && v.trim()) ? v.trim() : fallback;
}

function arr(v) {
  return Array.isArray(v) ? v.filter(x => typeof x === 'string' && x.trim()) : [];
}

// Pour les listes : retire un tiret ou une puce tapé en début de ligne (le site ajoute déjà le sien)
function points(v) {
  return arr(v).map(s => s.replace(/^\s*[-–—•*]+\s*/, '')).filter(Boolean);
}

// Extrait un pourcentage de "acquis à 80%" → 80
function percent(resultat) {
  const m = /(\d{1,3})\s*%/.exec(resultat || '');
  return m ? Math.min(100, Number(m[1])) : null;
}

function ref(category, i) {
  return `${CATEGORIES[category].code}-${String(i + 1).padStart(2, '0')}`;
}

// Vérifie qu'un fichier existe (PDF) — résultat mis en cache
const assetCache = new Map();
function assetExists(url) {
  if (!url) return Promise.resolve(false);
  // Version hors-ligne (fichier ouvert par double-clic) : la vérification a déjà été faite à la création du zip
  if (window.PORTFOLIO_DATA) return Promise.resolve(true);
  if (!assetCache.has(url)) {
    assetCache.set(url, fetch(url, { method: 'HEAD' }).then(r => r.ok).catch(() => false));
  }
  return assetCache.get(url);
}

function register(item, category, i) {
  registry.push({ item, category, ref: ref(category, i) });
  return registry.length - 1;
}

// ===============================
// 2) RENDU
// ===============================

function projectCard(item, category, i) {
  const id = register(item, category, i);
  const title = text(item.titre, 'Sans titre');
  const techs = arr(item.technologies);
  const pct = percent(item.resultat);
  const placeholder = `<div class="card-placeholder">${ref(category, i)}</div>`;

  return `
    <article class="card reveal" tabindex="0" data-id="${id}">
      <div class="card-media">
        ${placeholder}
        ${text(item.image) ? `<img src="${esc(item.image)}" alt="${esc(title)}" loading="lazy" onerror="this.remove()">` : ''}
      </div>
      <div class="card-body">
        <p class="card-ref">${ref(category, i)}</p>
        <h3 class="card-title">${esc(title)}</h3>
        <p class="card-desc">${esc(text(item.description))}</p>
        <div class="tags">${techs.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
        ${pct !== null ? `
          <div class="card-progress">
            <header><span>Niveau d’acquisition</span><b>${pct} %</b></header>
            <div class="bar"><i data-width="${pct}"></i></div>
          </div>` : ''}
        <div class="card-foot">
          <span class="pdf-flag" data-pdf="${esc(text(item.pdf))}"></span>
          <span class="open">Voir la fiche →</span>
        </div>
      </div>
    </article>`;
}

function renderProjects(targetId, items, category) {
  const el = document.getElementById(targetId);
  if (el) el.innerHTML = items.map((it, i) => projectCard(it, category, i)).join('');
}

// Icônes au trait (choisies selon le sujet de la compétence)
const ICONS = {
  route: '<circle cx="5" cy="6" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="12" cy="18" r="2"/><path d="M7 6h10M6.2 7.8l4.8 8.4M17.8 7.8L13 16.2"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  gauge: '<path d="M4 18a8 8 0 1116 0"/><path d="M12 18l4-6"/>',
  cycle: '<path d="M20 11a8 8 0 00-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0014.3 4.9L20 16M20 20v-4h-4"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a1 1 0 01-1 1A16 16 0 014 5a1 1 0 011-1z"/>',
  fiber: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/>',
  antenna: '<path d="M12 10v11M8 21h8"/><circle cx="12" cy="8" r="2"/><path d="M7.5 3.5a7 7 0 000 9M16.5 3.5a7 7 0 010 9"/>',
  wave: '<path d="M2 9c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-2 5-1"/><path d="M2 16c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-2 5-1"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>',
  code: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4V7z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>',
  chart: '<path d="M4 20V11M10 20V5M16 20v-6M2 20h20"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/>',
  db: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>'
};

const ICON_RULES = [
  [/opnsense|pare-feu/, 'shield'], [/proxmox|virtualis/, 'box'], [/windows|active directory/, 'db'],
  [/debian|linux|openssh/, 'code'], [/apache|peertube/, 'globe'],
  [/vlan|802\.1q/, 'layers'], [/vpn|ipsec/, 'lock'], [/qos|quality/, 'gauge'],
  [/disponibilit|hsrp|vrrp/, 'cycle'], [/voip|sip|t[ée]l[ée]phon/, 'phone'], [/fibre|ftth|gpon/, 'fiber'],
  [/mobile|5g|lte/, 'antenna'], [/sdh|wdm|transmission/, 'wave'], [/s[ée]curit|firewall/, 'shield'],
  [/docker|conteneur/, 'box'], [/ansible|as code/, 'file'], [/monitoring|zabbix|grafana/, 'chart'],
  [/web|javascript/, 'globe'], [/donn[ée]es|sql/, 'db'], [/python|automatisation/, 'code'],
  [/bgp|ospf|routage|mpls/, 'route']
];
const DEFAULT_ICON = { reseaux: 'route', telecoms: 'antenna', dev: 'code' };

function iconFor(item, cat) {
  const hay = `${item.titre} ${arr(item.technologies).join(' ')}`.toLowerCase();
  const rule = ICON_RULES.find(([re]) => re.test(hay));
  const name = rule ? rule[1] : DEFAULT_ICON[cat];
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
}

const DOMAIN_INTRO = {
  reseaux: 'Conception et configuration de réseaux d’entreprise : commutation, routage, sécurisation des flux et haute disponibilité.',
  telecoms: 'Infrastructures de transport et de communication : fibre optique, téléphonie IP, réseaux mobiles et transmission.',
  dev: 'Scripts et outils pour automatiser, superviser et documenter les infrastructures.'
};

function renderSkills(data) {
  document.getElementById('skills-grid').innerHTML = ['reseaux', 'telecoms', 'dev'].map(cat => {
    const items = data[cat] || [];
    return `
      <div class="skill-col reveal${IS_PHONE ? ' collapsed' : ''}">
        <header aria-expanded="${!IS_PHONE}">
          <h3>${CATEGORIES[cat].label}</h3>
          <span>${String(items.length).padStart(2, '0')}</span>
          <p>${DOMAIN_INTRO[cat]}</p>
          <button type="button" class="skill-toggle">Voir les ${items.length} compétence${items.length > 1 ? 's' : ''}</button>
        </header>
        ${items.map((item, i) => {
          const id = register(item, cat, i);
          return `
            <article class="skill" tabindex="0" data-id="${id}">
              <div class="skill-line">
                <span class="skill-icon">${iconFor(item, cat)}</span>
                <h4 class="skill-name">${esc(text(item.titre, 'Sans titre'))}</h4>
                <span class="skill-code">${ref(cat, i)}</span>
              </div>
              <p class="skill-desc">${esc(text(item.description))}</p>
              <div class="tags">${arr(item.technologies).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
            </article>`;
        }).join('')}
      </div>`;
  }).join('');
}

// Indique "Rapport PDF" seulement si le fichier existe vraiment
async function markPdfFlags() {
  const flags = [...document.querySelectorAll('.pdf-flag[data-pdf]')];
  const results = await Promise.all(flags.map(async el => {
    const ok = await assetExists(el.dataset.pdf);
    if (ok) el.textContent = 'Rapport PDF disponible';
    return ok;
  }));
  const n = results.filter(Boolean).length;
  document.getElementById('sheet-reports').textContent = n ? `${n} rapport${n > 1 ? 's' : ''} PDF` : '—';
}

function renderStats(data) {
  const skills = ['reseaux', 'telecoms', 'dev'].flatMap(c => data[c] || []);
  const projects = [...(data.projets || []), ...(data.perso || [])];

  const techs = new Set();
  [...skills, ...projects].forEach(it => arr(it.technologies).forEach(t => techs.add(t.trim().toLowerCase())));

  const pcts = (data.projets || []).map(p => percent(p.resultat)).filter(p => p !== null);
  const avg = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : 0;

  document.getElementById('stat-projets').dataset.count = projects.length;
  document.getElementById('stat-comp').dataset.count = skills.length;
  document.getElementById('stat-tech').dataset.count = techs.size;
  document.getElementById('stat-acquis').dataset.count = avg;

  const nb = (data.projets || []).length;
  document.getElementById('sheet-projects').textContent = `${nb} projet${nb > 1 ? 's' : ''} BUT · ${(data.perso || []).length} personnel${(data.perso || []).length > 1 ? 's' : ''}`;
  document.getElementById('projets-count').textContent = `(${nb})`;
  document.getElementById('perso-count').textContent = `(${(data.perso || []).length})`;

  const domains = [
    ['Projets BUT', nb],
    ['Réseaux', (data.reseaux || []).length],
    ['Télécommunications', (data.telecoms || []).length],
    ['Développement & automatisation', (data.dev || []).length],
    ['Projets personnels', (data.perso || []).length]
  ];
  const max = Math.max(1, ...domains.map(d => d[1]));
  document.getElementById('domain-bars').innerHTML = domains.map(([label, n]) => `
    <div class="domain-bar">
      <header>${label}<span>${n} fiche${n > 1 ? 's' : ''}</span></header>
      <div class="bar"><i data-width="${(n / max) * 100}"></i></div>
    </div>`).join('');
}

// ===============================
// EXPÉRIENCES (alternance, stage…) — modifiables dans /admin
// ===============================

function statusClass(statut) {
  const s = (statut || '').toLowerCase();
  if (s.includes('cours')) return 'xp-status';
  if (s.includes('venir')) return 'xp-status xp-status-next';
  return 'xp-status xp-status-done';
}

// Couleurs de marque des entreprises (bandeau des cartes Expériences)
const BRAND_COLORS = [
  [/orange/i, ['#ff7900', '#d84f00']],
  [/kyntus/i, ['#1d4f94', '#0b2650']]
];
function brandColors(name) {
  const hit = BRAND_COLORS.find(([re]) => re.test(name || ''));
  return hit ? hit[1] : ['#1f4fbf', '#12307a'];
}
// "24/08/2026 - 27/08/2027" → dates de début et de fin
function parsePeriod(str) {
  const m = [...String(str || '').matchAll(/(\d{1,2})\/(\d{1,2})\/(\d{4})/g)];
  if (m.length < 2) return null;
  const d = x => new Date(+x[3], +x[2] - 1, +x[1]);
  return { start: d(m[0]), end: d(m[1]) };
}
function fmtDate(dt) {
  return dt.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' }).replace('.', '');
}
function duration({ start, end }) {
  const days = Math.round((end - start) / 864e5);
  if (days < 90) return Math.round(days / 7) + ' semaines';
  const months = Math.round(days / 30.44);
  return months >= 12 && months <= 13 ? '1 an' : months + ' mois';
}
const XP_SVG = p => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
const XP_ICON = {
  cal: XP_SVG('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  clock: XP_SVG('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  pin: XP_SVG('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  check: XP_SVG('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  tool: XP_SVG('<path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 005.4-5.4l-2.6 2.6-2.4-.6-.6-2.4 2.6-2.6z"/>')
};

function renderExperiences(list) {
  const grid = document.getElementById('xp-grid');
  const section = document.getElementById('experiences');
  if (!list.length) {
    grid.innerHTML = '<p class="muted">Aucune expérience renseignée pour le moment.</p>';
    return;
  }
  section.hidden = false;
  grid.innerHTML = list.map((xp, i) => {
    const missions = points(xp.missions);
    const outils = arr(xp.outils);
    const pdf = text(xp.pdf);
    const [c1, c2] = brandColors(xp.entreprise);
    const period = parsePeriod(xp.dates);
    const live = (xp.statut || '').toLowerCase().includes('cours');
    const progress = live && period
      ? Math.round(Math.min(1, Math.max(0, (Date.now() - period.start) / (period.end - period.start))) * 100)
      : null;
    return `
      <article class="xp reveal" id="xp-${i}" style="--b1:${c1};--b2:${c2}">
        <div class="xp-band">
          <span class="xp-chip">${esc(text(xp.type, 'Expérience'))}</span>
          ${text(xp.statut) ? `<span class="xp-chip xp-chip-status${live ? ' is-live' : ''}">${live ? '<i></i>' : '✓ '}${esc(xp.statut)}</span>` : ''}
          ${text(xp.image) ? `<div class="xp-logo"><img src="${esc(xp.image)}" alt="Logo ${esc(xp.entreprise)}" loading="lazy" onerror="this.parentElement.remove()"></div>` : ''}
        </div>
        <div class="xp-body">
          <h3 class="xp-company">${esc(text(xp.entreprise, 'Entreprise'))}</h3>
          ${text(xp.poste) ? `<p class="xp-role">${esc(xp.poste)}</p>` : ''}
          <div class="xp-facts">
            ${period ? `<span>${XP_ICON.cal}${fmtDate(period.start)} → ${fmtDate(period.end)}</span>` : (text(xp.dates) ? `<span>${XP_ICON.cal}${esc(xp.dates)}</span>` : '')}
            ${period ? `<span>${XP_ICON.clock}${duration(period)}</span>` : ''}
            ${text(xp.lieu) ? `<span>${XP_ICON.pin}${esc(xp.lieu)}</span>` : ''}
          </div>
          ${progress !== null ? `
            <div class="xp-progress">
              <header><span>Avancement de l’alternance</span><b>${progress} %</b></header>
              <div class="xp-track"><i data-width="${progress}"></i></div>
            </div>` : ''}
          ${missions.length ? `
            <h4 class="xp-label mono">Missions</h4>
            <ul class="xp-missions">${missions.map(m => `<li><span class="xp-check">${XP_ICON.check}</span><span>${esc(m)}</span></li>`).join('')}</ul>` : ''}
          ${outils.length ? `
            <div class="xp-tools">
              <span class="xp-label mono">${XP_ICON.tool}Outils</span>
              <div class="tags">${outils.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
            </div>` : ''}
          ${pdf ? `<a class="btn btn-line xp-doc" data-pdf-link="${esc(pdf)}" href="${esc(pdf)}" target="_blank" rel="noopener" hidden>Voir le document (PDF)</a>` : ''}
        </div>
      </article>`;
  }).join('');

  // Bouton PDF seulement si le fichier existe
  grid.querySelectorAll('[data-pdf-link]').forEach(async a => {
    if (await assetExists(a.dataset.pdfLink)) a.hidden = false;
  });

  // Badge « Actuellement … » et ligne « Situation » : première expérience en cours
  const current = list.find(xp => (xp.statut || '').toLowerCase().includes('cours'));
  if (current && text(current.entreprise)) {
    const type = (current.type || '').toLowerCase();
    const who = type.includes('altern') ? 'Alternant' : type.includes('stage') ? 'Stagiaire' : 'En poste';
    document.getElementById('status-text').innerHTML = `Actuellement ${who.toLowerCase()} chez <strong>${esc(current.entreprise)}</strong>`;
    document.getElementById('status-badge').hidden = false;
    document.getElementById('sheet-situation').textContent = `${who} chez ${current.entreprise}`;
    document.getElementById('sheet-situation-row').hidden = false;
  }
}

function renderCv(cv) {
  const pdf = cv && text(cv.pdf);
  if (!pdf) return;
  document.getElementById('cv-link').href = pdf;
  document.getElementById('hero-cv').href = pdf;
  document.getElementById('cv-card').hidden = false;
  document.getElementById('hero-cv').hidden = false;
}

function animateCount(el) {
  const target = Number(el.dataset.count) || 0;
  const suffix = el.dataset.suffix || '';
  if (REDUCED_MOTION) { el.textContent = target + suffix; return; }
  const start = performance.now();
  (function step(now) {
    const t = Math.min(1, (now - start) / 1200);
    el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3))) + suffix;
    if (t < 1) requestAnimationFrame(step);
  })(start);
}

// ===============================
// 3) FENÊTRE DE DÉTAIL
// ===============================

const modal = document.getElementById('modal');
const modalBody = document.getElementById('modal-body');
let lastFocus = null;

function openModal(id) {
  const entry = registry[id];
  if (!entry) return;
  const { item, category } = entry;
  const title = text(item.titre, 'Sans titre');
  const details = points(item.details);
  const transv = points(item.transversales);
  const techs = arr(item.technologies);
  const pct = percent(item.resultat);

  modalBody.innerHTML = `
    ${text(item.image) ? `<div class="modal-media"><img src="${esc(item.image)}" alt="${esc(title)}" onerror="this.parentElement.remove()"></div>` : ''}
    <div class="modal-content">
      <p class="modal-kicker">${entry.ref} · ${CATEGORIES[category].label}</p>
      <h2 class="modal-title" id="modal-title">${esc(title)}</h2>
      <p class="modal-desc">${esc(text(item.description))}</p>

      <div class="modal-grid">
        <div>
          ${details.length ? `
            <h3 class="modal-label">${transv.length ? 'Compétences acquises · techniques' : 'Travail réalisé'}</h3>
            <ul class="checklist">${details.map(d => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
          ${transv.length ? `
            <h3 class="modal-label modal-label-gap">Compétences acquises · transversales</h3>
            <ul class="checklist checklist-soft">${transv.map(d => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
        </div>
        <aside>
          ${text(item.resultat) ? `
            <div class="side">
              <h3 class="modal-label">Résultat</h3>
              ${pct !== null ? `
                <p class="result-pct">${pct} %</p>
                <div class="bar"><i data-width="${pct}"></i></div>
                <p class="result-note">${esc(item.resultat)}</p>` : `<p>${esc(item.resultat)}</p>`}
            </div>` : ''}
          ${techs.length ? `
            <div class="side">
              <h3 class="modal-label">Outils et technologies</h3>
              <div class="tags">${techs.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
            </div>` : ''}
        </aside>
      </div>
      <div class="modal-actions" id="modal-actions"></div>
    </div>`;

  // Bouton PDF seulement si le fichier existe
  const pdf = text(item.pdf);
  assetExists(pdf).then(ok => {
    const actions = document.getElementById('modal-actions');
    if (ok && actions) actions.innerHTML = `<a class="btn btn-solid" href="${esc(pdf)}" target="_blank" rel="noopener">Ouvrir le rapport PDF</a>`;
  });

  lastFocus = document.activeElement;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('locked');
  modalBody.scrollTop = 0;
  modal.querySelector('.modal-close').focus({ preventScroll: true });
  setTimeout(() => modalBody.querySelectorAll('.bar i').forEach(b => b.style.width = b.dataset.width + '%'), 150);
}

function closeModal() {
  if (!modal.classList.contains('open')) return;
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('locked');
  lastFocus?.focus?.({ preventScroll: true });
}

document.addEventListener('click', e => {
  if (e.target.closest('[data-close]')) return closeModal();

  // Téléphone : ouvrir / replier un domaine de compétences
  const colHeader = e.target.closest('.skill-col > header');
  if (colHeader && PHONE_QUERY.matches) {
    const col = colHeader.parentElement;
    const open = col.classList.toggle('collapsed') === false;
    colHeader.setAttribute('aria-expanded', open);
    const n = col.querySelectorAll('.skill').length;
    col.querySelector('.skill-toggle').textContent = open ? 'Masquer' : `Voir les ${n} compétence${n > 1 ? 's' : ''}`;
    return;
  }
  const el = e.target.closest('[data-id]');
  if (el) openModal(Number(el.dataset.id));
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
  if (e.key === 'Enter' && e.target.matches?.('article[data-id]')) openModal(Number(e.target.dataset.id));
});

// ===============================
// 4) NAVIGATION
// ===============================

const topbar = document.getElementById('topbar');
const nav = document.getElementById('nav');
const burger = document.getElementById('burger');

burger.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  burger.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
});
nav.addEventListener('click', e => {
  if (!e.target.closest('a')) return;
  nav.classList.remove('open');
  burger.classList.remove('open');
  burger.setAttribute('aria-expanded', 'false');
});

window.addEventListener('scroll', () => topbar.classList.toggle('scrolled', scrollY > 10), { passive: true });

const sectionObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    document.querySelectorAll('.nav-link').forEach(l =>
      l.classList.toggle('active', l.getAttribute('href') === '#' + entry.target.id));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
document.querySelectorAll('main > section[id]').forEach(s => sectionObserver.observe(s));

// ===============================
// 5) APPARITION AU SCROLL
// ===============================

const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const el = entry.target;
    el.classList.add('in');
    el.querySelectorAll('[data-count]').forEach(animateCount);
    el.querySelectorAll('.bar i[data-width], .xp-track i[data-width]').forEach(b => b.style.width = b.dataset.width + '%');
    revealObserver.unobserve(el);
  });
}, { threshold: 0.1 });

// ===============================
// 6) RECHERCHE DE COMPÉTENCE
// Cherche dans les compétences, projets et expériences, sans tenir compte
// des accents, majuscules ni tirets (« wifi » trouve « Wi-Fi »).
// ===============================

const KIND_ORDER = ['Expérience', 'Certification', 'Projet BUT', 'Compétence', 'Projet personnel'];
const SUGGESTIONS = ['Fibre', 'FTTH', 'Soudure', 'Habilitation', 'AIPR', '4G', 'Proxmox', 'Active Directory', 'VPN', 'Zabbix', 'Wi-Fi', 'VLAN'];
let searchIndex = [];

// Mots liés : taper « fibre » trouve aussi FTTH, soudure, réflectomètre…
const SYNONYMS = {
  fibre: ['ftth', 'optique', 'soudure', 'soudeuse', 'cliveuse', 'reflectometre', 'photometre', 'gpon', 'otdr', 'sous marin'],
  ftth: ['fibre', 'optique', 'gpon'],
  optique: ['fibre', 'ftth'],
  soudure: ['soudeuse', 'souder', 'soude', 'cliveuse'],
  wifi: ["point d'acces",'borne', 'netspot', 'couverture'],
  vlan: ['802.1q', 'pfsense', 'cisco2960'],
  virtualisation: ['proxmox', 'machine virtuelle', 'clone'],
  proxmox: ['virtualiser', 'bridge'],
  windows: ['active directory', 'gpo', 'ntfs', 'powershell'],
  linux: ['debian', 'ssh', 'sftp', 'bash'],
  vpn: ['wireguard', 'ipsec'],
  pare: ['opnsense', 'pfsense', 'firewall'],
  firewall: ['opnsense', 'pfsense', 'pare-feu'],
  routage: ['bgp', 'ospf', 'vlan', 'pfsense', 'mpls'],
  mesure: ['reflectometre', 'photometre', 'linkiq', 'dtx', 'netspot', 'tv explorer', 'fluke'],
  cable: ['cablage', 'rj45', 'fluke', 'linkiq', 'dtx', 'sous marin'],
  voip: ['sip', 'asterisk', 'telephonie'],
  telephonie: ['voip', 'sip', 'asterisk'],
  supervision: ['zabbix', 'grafana', 'monitoring'],
  securite: ['firewall', 'ipsec', 'vpn', 'aaa', 'epi', 'portail captif'],
  antenne: ['tnt', 'rateau', 'tv explorer', 'arcom'],
  tv: ['tnt', 'antenne'],
  maintenance: ['incident', 'sav', 'depannage'],
  chantier: ['sous traitant', 'pilotage', 'chef de projet'],
  gestion: ['pilotage', 'chef de projet', 'sous traitant', 'suivi'],
  python: ['netmiko', 'paramiko', 'automatisation'],
  habilitation: ['aipr', 'b0', 'h0', 'electrique'],
  electrique: ['b0', 'h0', 'habilitation electrique'],
  aipr: ['dt dict', 'reseaux enterres', 'concepteur'],
  '4g': ['lte', 'reseaux mobiles'],
  mobile: ['4g', '5g', 'lte'],
  certification: ['ccna', 'badge', 'habilitation']
};
function expand(words) {
  const out = new Set();
  words.forEach(w => {
    out.add(w);
    Object.entries(SYNONYMS).forEach(([key, list]) => {
      if (key === w || (w.length >= 3 && key.startsWith(w))) { out.add(key); list.forEach(x => out.add(norm(x).n)); }
    });
  });
  return [...out];
}
const KIND_LABEL = { 'Expérience': 'Expériences', 'Projet BUT': 'Projets BUT', 'Compétence': 'Compétences', 'Projet personnel': 'Projets personnels', 'Certification': 'Certifications' };

// Texte normalisé + correspondance vers les positions du texte d'origine (pour surligner)
function norm(str) {
  let n = '';
  const map = [];
  const s = String(str ?? '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i].normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    if (c === '-' || c === '‑') continue;
    for (const ch of c) { n += ch; map.push(i); }
  }
  return { n, map };
}

function terms(query) {
  return norm(query).n.split(/[\s,;/+]+/).filter(t => t.length >= 2);
}

function highlight(str, words) {
  const s = String(str ?? '');
  const { n, map } = norm(s);
  const ranges = [];
  words.forEach(w => {
    let at = n.indexOf(w);
    while (at !== -1) { ranges.push([map[at], map[at + w.length - 1] + 1]); at = n.indexOf(w, at + w.length); }
  });
  if (!ranges.length) return esc(s);
  ranges.sort((a, b) => a[0] - b[0]);
  let out = '', pos = 0;
  ranges.forEach(([a, b]) => {
    if (a < pos) a = pos;
    if (b <= a) return;
    out += esc(s.slice(pos, a)) + '<mark>' + esc(s.slice(a, b)) + '</mark>';
    pos = b;
  });
  return out + esc(s.slice(pos));
}

function buildSearch(data) {
  const kindOf = { reseaux: 'Compétence', telecoms: 'Compétence', dev: 'Compétence', projets: 'Projet BUT', perso: 'Projet personnel' };
  searchIndex = registry.map((r, id) => ({
    kind: kindOf[r.category],
    title: text(r.item.titre, 'Sans titre'),
    sub: r.category in CATEGORIES && kindOf[r.category] === 'Compétence' ? CATEGORIES[r.category].label : r.ref,
    lines: [text(r.item.description), ...points(r.item.details), ...points(r.item.transversales)].filter(Boolean),
    tags: arr(r.item.technologies),
    open: () => openModal(id)
  }));

  (Array.isArray(data.experiences) ? data.experiences : []).forEach((xp, i) => {
    searchIndex.push({
      kind: 'Expérience',
      title: `${text(xp.entreprise, 'Entreprise')} · ${text(xp.poste)}`,
      sub: [text(xp.type), text(xp.dates)].filter(Boolean).join(' · '),
      lines: points(xp.missions),
      tags: arr(xp.outils),
      open: () => {
        const card = document.getElementById('xp-' + i);
        if (!card) return;
        card.scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth', block: 'center' });
        card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
      }
    });
  });

  // Certifications et habilitations (bloc écrit dans index.html)
  document.querySelectorAll('.cert').forEach(el => {
    searchIndex.push({
      kind: 'Certification',
      title: el.querySelector('h4').textContent,
      sub: el.querySelector('.cert-meta')?.textContent || '',
      lines: [el.querySelector('.cert-desc')?.textContent || ''].filter(Boolean),
      tags: (el.dataset.tags || '').split(',').map(t => t.trim()).filter(Boolean),
      open: () => {
        el.scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth', block: 'center' });
        el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
      }
    });
  });

  // Pré-calcul du texte normalisé
  searchIndex.forEach(e => {
    e.nTitle = norm(e.title).n;
    e.nLines = e.lines.map(l => norm(l).n);
    e.nTags = e.tags.map(t => norm(t).n);
  });

  // Suggestions : seulement celles qui donnent au moins un résultat
  const suggest = document.getElementById('skill-suggest');
  const useful = SUGGESTIONS.filter(w => findMatches(expand(terms(w))).length);
  suggest.innerHTML = useful.length
    ? `<span class="mono muted">Essayer :</span>` + useful.map(w => `<button type="button" class="finder-chip" data-q="${esc(w)}">${esc(w)}</button>`).join('')
    : '';
}

function findMatches(words) {
  if (!words.length) return [];
  return searchIndex.map(e => {
    let score = 0;
    const lineHits = [];
    const tagHits = [];
    words.forEach(w => {
      if (e.nTitle.includes(w)) score += 5;
      e.nTags.forEach((t, k) => { if (t.includes(w)) { score += 3; if (!tagHits.includes(k)) tagHits.push(k); } });
      e.nLines.forEach((l, k) => { if (l.includes(w)) { score += 2; if (!lineHits.includes(k)) lineHits.push(k); } });
    });
    return score ? { e, score, lineHits, tagHits } : null;
  }).filter(Boolean)
    .sort((a, b) => KIND_ORDER.indexOf(a.e.kind) - KIND_ORDER.indexOf(b.e.kind) || b.score - a.score);
}

function runSearch(query) {
  const box = document.getElementById('skill-results');
  const clear = document.getElementById('skill-clear');
  const typed = terms(query);
  const words = expand(typed);
  clear.hidden = !query;
  if (!typed.length) { box.hidden = true; box.innerHTML = ''; return; }

  const matches = findMatches(words);
  box.hidden = false;
  if (!matches.length) {
    box.innerHTML = `<p class="finder-empty">Aucun résultat pour « ${esc(query.trim())} ». Essayez un autre mot, par exemple <em>fibre</em>, <em>VLAN</em> ou <em>Wi-Fi</em>.</p>`;
    return;
  }

  const groups = KIND_ORDER.map(kind => [kind, matches.filter(m => m.e.kind === kind)]).filter(([, list]) => list.length);
  const pro = matches.filter(m => m.e.kind === 'Expérience').length;
  const proofs = matches.reduce((n, m) => n + m.lineHits.length, 0);

  box.innerHTML = `
    <p class="finder-summary"><b>${matches.length}</b> résultat${matches.length > 1 ? 's' : ''}
      ${pro ? ` · <b>${pro}</b> en entreprise` : ''}${proofs ? ` · <b>${proofs}</b> tâche${proofs > 1 ? 's' : ''} correspondante${proofs > 1 ? 's' : ''}` : ''}</p>
    ${groups.map(([kind, list]) => `
      <div class="finder-group">
        <h4 class="mono">${list.length > 1 ? KIND_LABEL[kind] : kind} <span>${list.length}</span></h4>
        ${list.map(m => {
          const idx = searchIndex.indexOf(m.e);
          const lines = m.lineHits.slice(0, 3).map(k => `<li><span>${highlight(m.e.lines[k], words)}</span></li>`).join('');
          const tags = m.tagHits.map(k => `<span class="tag">${highlight(m.e.tags[k], words)}</span>`).join('');
          return `
            <button type="button" class="finder-hit${kind === 'Expérience' || kind === 'Certification' ? ' is-pro' : ''}" data-hit="${idx}">
              <span class="finder-hit-head"><strong>${highlight(m.e.title, words)}</strong><small>${esc(m.e.sub)}</small></span>
              ${lines ? `<ul>${lines}</ul>` : ''}
              ${tags ? `<span class="tags">${tags}</span>` : ''}
              <span class="finder-open">${kind === 'Expérience' ? 'Voir l’expérience' : kind === 'Certification' ? 'Voir la certification' : 'Voir la fiche'} →</span>
            </button>`;
        }).join('')}
      </div>`).join('')}`;
}

const searchInput = document.getElementById('skill-search');
let searchTimer;
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => runSearch(searchInput.value), 120);
});
searchInput.addEventListener('keydown', e => {
  if (e.key === 'Escape') { searchInput.value = ''; runSearch(''); }
});
document.getElementById('skill-clear').addEventListener('click', () => {
  searchInput.value = ''; runSearch(''); searchInput.focus();
});
document.getElementById('skill-suggest').addEventListener('click', e => {
  const b = e.target.closest('[data-q]');
  if (!b) return;
  searchInput.value = b.dataset.q;
  runSearch(b.dataset.q);
});
document.getElementById('skill-results').addEventListener('click', e => {
  const b = e.target.closest('[data-hit]');
  if (b) searchIndex[b.dataset.hit]?.open();
});
// Bouton de l'en-tête : descend à la recherche et place le curseur dedans
document.getElementById('hero-search').addEventListener('click', e => {
  e.preventDefault();
  document.getElementById('finder').scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth', block: 'start' });
  setTimeout(() => searchInput.focus({ preventScroll: true }), REDUCED_MOTION ? 0 : 450);
});

// ===============================
// 7) INITIALISATION
// ===============================

document.getElementById('year').textContent = new Date().getFullYear();
document.getElementById('sheet-date').textContent =
  new Date().toLocaleDateString('fr-FR', { month: '2-digit', year: 'numeric' });

async function init() {
  let data = {};
  try {
    if (window.PORTFOLIO_DATA) {
      // Version statique (en ligne ou zip) : données intégrées dans data.js
      data = window.PORTFOLIO_DATA;
    } else {
      // En local : l'API du serveur Node, sinon le fichier data.json publié à côté
      let res = await fetch('/api/data').catch(() => null);
      if (!res || !res.ok || !(res.headers.get('content-type') || '').includes('json')) res = await fetch('data.json');
      data = await res.json();
    }
  } catch (err) {
    console.error('Impossible de charger les données du portfolio :', err);
  }

  renderStats(data);
  renderCv(data.cv);
  renderExperiences(Array.isArray(data.experiences) ? data.experiences : []);
  renderProjects('projets-grid', data.projets || [], 'projets');
  renderProjects('perso-grid', data.perso || [], 'perso');
  renderSkills(data);
  buildSearch(data);
  markPdfFlags();

  document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));
}

init();
