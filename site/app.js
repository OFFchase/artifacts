(function () {
'use strict';

/* Routes: #/            gallery
           #/<slug>      an artifact's entry page
           #/<slug>/<f>  one file of an artifact */

const MANIFEST = 'artifacts.json';
const THEME_KEY = 'artifacts-theme';
const LIBS = {
  marked: 'https://cdnjs.cloudflare.com/ajax/libs/marked/12.0.2/marked.min.js',
  purify: 'https://cdnjs.cloudflare.com/ajax/libs/dompurify/3.1.6/purify.min.js'
};
const SITE = new URL('./', location.href);

const $ = id => document.getElementById(id);
const els = {
  gallery: $('gallery'), footer: $('footer'), viewer: $('viewer'),
  grid: $('grid'), toolbar: $('toolbar'), search: $('search'), sort: $('sort'), count: $('count'),
  repoLink: $('repoLink'), repoName: $('repoName'),
  vtitle: $('vtitle'), vtabs: $('vtabs'), vmeta: $('vmeta'), vbody: $('vbody'), vsource: $('vsource'), vopen: $('vopen')
};

const state = { manifest: null, error: null, query: '', sort: 'recent', view: null, shown: null, lastSlug: null, scrollY: 0, token: 0 };

/* ---------- small helpers ---------- */
function h(tag, props, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'html') node.innerHTML = v; /* trusted constants only */
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) node.append(kid);
  return node;
}
const enc = encodeURIComponent;
const routeTo = (a, file) => '#/' + enc(a.slug) + (file && file !== a.entry ? '/' + enc(file) : '');
const fileUrl = (a, file) => enc(a.slug) + '/' + (file.toLowerCase() === 'index.html' ? '' : enc(file));
const sourceUrl = (a, file) => state.manifest.repository && `${state.manifest.repository}/${file ? 'blob' : 'tree'}/HEAD/${enc(a.slug)}${file ? '/' + enc(file) : ''}`;
const findArtifact = slug => state.manifest && state.manifest.artifacts.find(a => a.slug === slug);
const isTyping = t => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

function formatDate(iso) {
  const d = new Date(iso);
  return isNaN(d) ? '' : new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
}
function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1).replace(/\.0$/, '') + ' KB';
  return (bytes / 1024 / 1024).toFixed(1).replace(/\.0$/, '') + ' MB';
}
function escapeText(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const scripts = {};
function loadScript(src) {
  return scripts[src] || (scripts[src] = new Promise((resolve, reject) => {
    const s = h('script', { src, async: true });
    s.onload = resolve;
    s.onerror = () => { delete scripts[src]; s.remove(); reject(new Error('Could not load ' + src)); };
    document.head.append(s);
  }));
}

async function fetchText(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(res.status + ' ' + res.statusText);
  return res.text();
}

function stateBlock(kind, title, text, actions) {
  return h('div', { class: 'state ' + (kind || '') },
    h('h2', null, title),
    text ? h('p', null, text) : null,
    actions && actions.length ? h('div', { class: 'actions' }, actions) : null);
}

/* ---------- theme ---------- */
const THEME_ICONS = {
  auto: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M10 3.5a6.5 6.5 0 010 13z" fill="currentColor"/></svg>',
  light: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="3.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M10 1.8v2.1M10 16.1v2.1M1.8 10h2.1M16.1 10h2.1M4.2 4.2l1.5 1.5M14.3 14.3l1.5 1.5M4.2 15.8l1.5-1.5M14.3 5.7l1.5-1.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  dark: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16.5 12.4A7 7 0 017.6 3.5a7 7 0 108.9 8.9z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>'
};
const THEME_NEXT = { auto: 'light', light: 'dark', dark: 'auto' };
const THEME_NAME = { auto: 'Theme: match system', light: 'Theme: light', dark: 'Theme: dark' };

function themePref() {
  try { const t = localStorage.getItem(THEME_KEY); return t === 'light' || t === 'dark' ? t : 'auto'; }
  catch { return 'auto'; }
}
function applyTheme(pref) {
  const root = document.documentElement;
  if (pref === 'auto') delete root.dataset.theme; else root.dataset.theme = pref;
  document.querySelectorAll('.theme-toggle').forEach(b => {
    b.innerHTML = THEME_ICONS[pref];
    b.setAttribute('aria-label', THEME_NAME[pref] + '. Switch to ' + THEME_NAME[THEME_NEXT[pref]].slice(7));
    b.title = THEME_NAME[pref];
  });
  syncFrameTheme();
}
/* artifacts that honour :root[data-theme] (like the wheel desk) follow the site's choice */
function syncFrameTheme() {
  const frame = els.vbody.querySelector('iframe');
  try {
    const root = frame && frame.contentDocument && frame.contentDocument.documentElement;
    if (!root) return;
    const t = document.documentElement.dataset.theme;
    if (t) root.dataset.theme = t; else delete root.dataset.theme;
  } catch { /* cross-origin page: leave it alone */ }
}
document.querySelectorAll('.theme-toggle').forEach(b => b.addEventListener('click', () => {
  const next = THEME_NEXT[themePref()];
  try { if (next === 'auto') localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, next); } catch { /* not persisted */ }
  applyTheme(next);
}));
applyTheme(themePref());

/* ---------- manifest ---------- */
async function loadManifest() {
  state.error = null;
  state.manifest = null;
  route();
  try {
    if (location.protocol === 'file:') throw Object.assign(new Error('file'), { local: true });
    const data = JSON.parse(await fetchText(MANIFEST));
    if (!data || !Array.isArray(data.artifacts)) throw new Error('artifacts.json has no "artifacts" list');
    state.manifest = data;
  } catch (err) {
    state.error = err;
  }
  if (state.manifest && state.manifest.repository) {
    els.repoLink.href = state.manifest.repository;
    els.repoName.textContent = state.manifest.repository.replace(/^https:\/\/github\.com\//, '');
    els.repoLink.hidden = false;
  }
  state.shown = null;
  route();
}

/* ---------- gallery ---------- */
function haystack(a) {
  return (a.title + ' ' + a.summary + ' ' + a.slug + ' ' + a.files.map(f => f.name).join(' ')).toLowerCase();
}

function card(a, featured) {
  const media = a.preview
    ? h('img', { src: enc(a.slug) + '/' + enc(a.preview), alt: '', loading: featured ? 'eager' : 'lazy', decoding: 'async', width: 1280, height: 800 })
    : h('span', { class: 'placeholder' },
        h('span', { class: 'mark' }, (a.title.match(/[\p{L}\p{N}]/u) || ['A'])[0].toUpperCase()),
        h('span', { class: 'name' }, a.slug + '/'));
  const entryKind = (a.files.find(f => f.name === a.entry) || {}).kind;
  return h('li', { class: 'card' + (featured ? ' featured' : ''), 'data-slug': a.slug },
    h('a', { class: 'card-media', href: routeTo(a), tabindex: '-1', 'aria-hidden': 'true' }, media),
    h('div', { class: 'card-body' },
      h('p', { class: 'card-meta' },
        featured ? h('span', { class: 'badge' }, 'Latest') : null,
        a.updated ? h('time', { datetime: a.updated, title: a.updated }, 'Updated ' + formatDate(a.updated)) : null),
      h('h2', { class: 'card-title' }, h('a', { href: routeTo(a) }, a.title)),
      a.summary ? h('p', { class: 'card-summary' }, a.summary) : null,
      h('ul', { class: 'files', 'aria-label': 'Files' },
        a.files.map(f => h('li', null, h('a', { href: routeTo(a, f.name), title: formatSize(f.size) }, f.name)))),
      h('div', { class: 'card-actions' },
        h('a', { class: 'btn primary', href: routeTo(a) }, entryKind === 'html' ? 'Open' : 'Read'),
        entryKind === 'html' ? h('a', { class: 'btn', href: fileUrl(a, a.entry), target: '_blank', rel: 'noopener' }, 'New tab') : null)));
}

function skeletons(n) {
  return Array.from({ length: n }, () => h('li', { class: 'card skeleton', 'aria-hidden': 'true' },
    h('span', { class: 'card-media' }),
    h('div', { class: 'card-body' }, h('span', { class: 'sk short' }), h('span', { class: 'sk title' }), h('span', { class: 'sk' }), h('span', { class: 'sk' }))));
}

function renderGallery() {
  const { manifest, error } = state;
  els.grid.setAttribute('aria-busy', String(!manifest && !error));
  els.toolbar.hidden = !manifest || !manifest.artifacts.length;

  if (error) {
    els.count.textContent = '';
    const local = error.local;
    els.grid.replaceChildren(h('li', { class: 'state error' },
      h('h2', null, local ? 'Open this page through a web server' : 'The artifact list didn’t load'),
      h('p', null, local
        ? 'Browsers block a page opened from disk from reading the files next to it. Run npm start in the repository and open http://localhost:8000.'
        : 'artifacts.json could not be read (' + error.message + '). If you’re running the site yourself, build it with node scripts/build-manifest.mjs.'),
      local ? null : h('div', { class: 'actions' }, h('button', { class: 'btn primary', type: 'button', onclick: loadManifest }, 'Try again'))));
    return;
  }
  if (!manifest) {
    els.count.textContent = '';
    els.grid.replaceChildren(...skeletons(3));
    return;
  }

  const all = manifest.artifacts;
  if (!all.length) {
    els.grid.replaceChildren(h('li', { class: 'state' },
      h('h2', null, 'No artifacts yet'),
      h('p', null, 'Add a folder at the top of the repository with an index.html and a README.md, then rebuild artifacts.json.')));
    return;
  }

  const q = state.query.trim().toLowerCase();
  const terms = q.split(/\s+/).filter(Boolean);
  let list = all.filter(a => terms.every(t => haystack(a).includes(t)));
  if (state.sort === 'name') list = list.slice().sort((a, b) => a.title.localeCompare(b.title));
  else list = list.slice().sort((a, b) => Date.parse(b.updated) - Date.parse(a.updated));

  const noun = n => n + (n === 1 ? ' artifact' : ' artifacts');
  els.count.textContent = q ? list.length + ' of ' + noun(all.length) : noun(all.length);

  if (!list.length) {
    els.grid.replaceChildren(h('li', { class: 'state' },
      h('h2', null, 'Nothing matches “' + state.query.trim() + '”'),
      h('p', null, 'Search looks at names, descriptions and file names.'),
      h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', onclick: () => { els.search.value = ''; state.query = ''; renderGallery(); els.search.focus(); } }, 'Clear search'))));
    return;
  }
  const feature = !q && state.sort === 'recent';
  els.grid.replaceChildren(...list.map((a, i) => card(a, feature && i === 0)));
}

els.search.addEventListener('input', () => { state.query = els.search.value; renderGallery(); });
els.sort.addEventListener('change', () => { state.sort = els.sort.value; renderGallery(); });

function showGallery() {
  const returning = state.view === 'viewer';
  state.view = 'gallery';
  state.shown = null;
  state.token++;
  document.body.classList.remove('viewing');
  els.viewer.hidden = true;
  els.vbody.replaceChildren(); /* stop whatever the artifact was running */
  els.gallery.hidden = els.footer.hidden = false;
  document.title = 'Artifacts';
  renderGallery();
  if (returning) {
    window.scrollTo(0, state.scrollY);
    const back = state.lastSlug && els.grid.querySelector('[data-slug="' + CSS.escape(state.lastSlug) + '"] .card-title a');
    if (back) back.focus({ preventScroll: true });
  }
}

/* ---------- viewer ---------- */
function showViewer(slug, file) {
  if (state.view === 'gallery') state.scrollY = window.scrollY;
  state.view = 'viewer';
  state.lastSlug = slug;
  document.body.classList.add('viewing');
  els.gallery.hidden = els.footer.hidden = true;
  els.viewer.hidden = false;

  const key = slug + '\n' + (file || '');
  if (state.shown === key) return;
  const entering = !state.shown || state.shown.split('\n')[0] !== slug;
  state.shown = key;
  const token = ++state.token;

  const resetBar = title => {
    els.vtitle.textContent = title;
    els.vtabs.replaceChildren();
    els.vmeta.textContent = '';
    els.vsource.hidden = true;
    els.vopen.hidden = true;
  };
  const back = h('a', { class: 'btn primary', href: '#/' }, 'All artifacts');

  if (state.error) {
    resetBar('Artifacts');
    els.vbody.replaceChildren(stateBlock('error', 'The artifact list didn’t load', 'Go back to the list to try again.', [back]));
    return;
  }
  if (!state.manifest) {
    resetBar('Loading…');
    els.vbody.replaceChildren(h('div', { class: 'loading' }, h('span', { class: 'spinner' }), 'Loading…'));
    return;
  }

  const a = findArtifact(slug);
  if (!a) {
    resetBar('Not found');
    document.title = 'Not found · Artifacts';
    els.vbody.replaceChildren(stateBlock('', 'There’s no artifact called “' + slug + '”', 'It may have been renamed or removed.', [back]));
    els.vtitle.focus();
    return;
  }

  const name = file || a.entry;
  const f = a.files.find(x => x.name === name);
  els.vtitle.textContent = a.title;
  /* same artifact: keep the tab elements so keyboard focus stays on the one just used */
  if (entering || els.vtabs.children.length !== a.files.length) {
    els.vtabs.replaceChildren(...a.files.map(x => h('a', { href: routeTo(a, x.name), 'data-file': x.name }, x.name)));
  }
  for (const tab of els.vtabs.children) {
    if (tab.dataset.file === name) tab.setAttribute('aria-current', 'page'); else tab.removeAttribute('aria-current');
  }
  const current = els.vtabs.querySelector('[aria-current]');
  if (current) current.scrollIntoView({ block: 'nearest', inline: 'nearest' });

  if (!f) {
    document.title = a.title + ' · Artifacts';
    els.vmeta.textContent = '';
    els.vsource.hidden = true;
    els.vopen.hidden = true;
    els.vbody.replaceChildren(stateBlock('', a.title + ' has no file called “' + name + '”', null, [h('a', { class: 'btn primary', href: routeTo(a) }, 'Open ' + a.entry)]));
    els.vtitle.focus();
    return;
  }

  document.title = (name === a.entry ? a.title : name + ' · ' + a.title) + ' · Artifacts';
  els.vmeta.textContent = formatSize(f.size) + (a.updated ? ' · updated ' + formatDate(a.updated) : '');
  els.vopen.href = fileUrl(a, f.name);
  els.vopen.hidden = false;
  els.vopen.setAttribute('aria-label', 'Open ' + f.name + ' in a new tab');
  const src = sourceUrl(a, f.name);
  els.vsource.hidden = !src;
  if (src) { els.vsource.href = src; els.vsource.setAttribute('aria-label', 'View ' + f.name + ' on GitHub'); }

  els.vbody.scrollTop = 0;
  renderFile(a, f, token);
  if (entering) els.vtitle.focus({ preventScroll: true });
}

function renderFile(a, f, token) {
  const url = fileUrl(a, f.name);
  if (f.kind === 'html') {
    const cover = h('div', { class: 'loading' }, h('span', { class: 'spinner' }), 'Loading ' + f.name + '…');
    /* No sandbox: artifacts are this repo's own pages, served from the same origin, and they
       need that origin to fetch their sibling files and to pick up the site's theme. */
    const frame = h('iframe', { src: url, title: a.title, allow: 'fullscreen; clipboard-write' });
    frame.addEventListener('load', () => { syncFrameTheme(); cover.classList.add('done'); });
    els.vbody.replaceChildren(frame, cover);
    return;
  }
  if (f.kind === 'image') {
    els.vbody.replaceChildren(h('div', { class: 'image-view' }, h('img', { src: url, alt: f.name })));
    return;
  }
  if (f.kind === 'file') {
    els.vbody.replaceChildren(stateBlock('', f.name, 'This file type can’t be shown here (' + formatSize(f.size) + ').',
      [h('a', { class: 'btn primary', href: url, download: f.name }, 'Download')]));
    return;
  }

  els.vbody.replaceChildren(h('div', { class: 'loading' }, h('span', { class: 'spinner' }), 'Loading ' + f.name + '…'));
  const libs = f.kind === 'markdown' ? Promise.all([loadScript(LIBS.marked), loadScript(LIBS.purify)]) : null;
  Promise.all([fetchText(url), libs]).then(([text]) => {
    if (token !== state.token) return;
    const doc = h('article', { class: 'doc' });
    if (f.kind === 'markdown') {
      doc.innerHTML = window.DOMPurify.sanitize(window.marked.parse(text, { gfm: true }), { ADD_ATTR: ['target'] });
      enhanceDoc(doc, a);
    } else if (f.kind === 'json') {
      let pretty = text;
      try { pretty = JSON.stringify(JSON.parse(text), null, 2); } catch { /* show it as written */ }
      doc.classList.add('wide');
      const lines = highlightJson(pretty).split('\n').map(line => {
        const indent = line.length - line.trimStart().length;
        return '<div class="ln" style="--i:' + indent + '">' + line.slice(indent) + '</div>';
      });
      doc.append(h('pre', { class: 'code-view', html: lines.join('') }));
    } else {
      doc.classList.add('wide');
      doc.append(h('pre', { class: 'code-view' }, text));
    }
    els.vbody.replaceChildren(h('div', { class: 'doc-wrap' }, doc));
  }).catch(err => {
    if (token !== state.token) return;
    els.vbody.replaceChildren(stateBlock('error', 'Couldn’t load ' + f.name, err.message + '.', [
      h('button', { class: 'btn primary', type: 'button', onclick: () => { state.token++; renderFile(a, f, state.token); } }, 'Try again'),
      h('a', { class: 'btn', href: url, target: '_blank', rel: 'noopener' }, 'Open the raw file')]));
  });
}

/* JSON text to highlighted HTML; everything outside the spans is escaped */
function highlightJson(text) {
  return escapeText(text).replace(/("(?:\\.|[^\\"])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g,
    (m, str, colon, lit) => str ? (colon ? '<span class="k">' + str + '</span>' + colon : '<span class="s">' + str + '</span>')
      : lit ? '<span class="l">' + m + '</span>' : '<span class="n">' + m + '</span>');
}

/* Point a rendered document's links and images at the right place: files of any artifact
   open in the viewer, other relative paths resolve against the artifact's folder, and
   outside links open in a new tab. `file.md` written as code becomes a link too. */
function enhanceDoc(doc, a) {
  const base = new URL(enc(a.slug) + '/', SITE);
  const toViewer = url => {
    if (url.origin !== SITE.origin || !url.pathname.startsWith(SITE.pathname)) return null;
    const [slug, ...rest] = url.pathname.slice(SITE.pathname.length).split('/').map(decodeURIComponent);
    const target = findArtifact(slug);
    if (!target) return null;
    const name = rest.join('/');
    if (!name) return routeTo(target);
    return target.files.some(x => x.name === name) ? routeTo(target, name) : null;
  };

  /* GitHub-style heading ids, prefixed so they can't collide with the page's own ids */
  const seen = new Map();
  doc.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach(el => {
    const id = el.textContent.trim().toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '').replace(/\s/g, '-');
    const n = seen.get(id) || 0;
    seen.set(id, n + 1);
    el.id = 'h-' + id + (n ? '-' + n : '');
  });
  doc.querySelectorAll('a[href]').forEach(link => {
    const href = link.getAttribute('href');
    if (href.startsWith('#')) {
      const id = 'h-' + decodeURIComponent(href.slice(1)).toLowerCase();
      link.addEventListener('click', e => {
        e.preventDefault();
        const t = doc.querySelector('#' + CSS.escape(id));
        if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      return;
    }
    let url;
    try { url = new URL(href, base); } catch { return; }
    const inViewer = toViewer(url);
    if (inViewer) { link.href = inViewer; link.removeAttribute('target'); return; }
    link.href = url.href;
    if (url.origin !== location.origin) { link.target = '_blank'; link.rel = 'noopener'; }
  });
  doc.querySelectorAll('img[src]').forEach(img => {
    try { img.src = new URL(img.getAttribute('src'), base).href; } catch { /* keep as is */ }
    img.loading = 'lazy';
  });
  doc.querySelectorAll('code').forEach(code => {
    if (code.closest('pre, a')) return;
    const f = a.files.find(x => x.name === code.textContent.trim());
    if (!f) return;
    const link = h('a', { href: routeTo(a, f.name) });
    code.replaceWith(link);
    link.append(code);
  });
  doc.querySelectorAll('table').forEach(t => {
    const scroller = h('div', { class: 'table-scroll' });
    t.replaceWith(scroller);
    scroller.append(t);
  });
}

/* ---------- routing and keys ---------- */
function route() {
  const hash = location.hash.replace(/^#\/?/, '');
  if (!hash) return showGallery();
  const [slug, ...rest] = hash.split('/').map(p => { try { return decodeURIComponent(p); } catch { return p; } });
  showViewer(slug, rest.length ? rest.join('/') : null);
}
window.addEventListener('hashchange', route);

document.addEventListener('keydown', e => {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
  if (state.view === 'gallery' && e.key === '/' && !isTyping(e.target) && !els.toolbar.hidden) {
    e.preventDefault();
    els.search.focus();
  } else if (state.view === 'gallery' && e.key === 'Escape' && e.target === els.search && els.search.value) {
    els.search.value = ''; state.query = ''; renderGallery();
  } else if (state.view === 'viewer' && e.key === 'Escape' && !isTyping(e.target)) {
    location.hash = '#/';
  }
});

loadManifest();
})();
