import { mainAssets } from './data.mjs';

export const escapeHTML = (value) =>
  String(value).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );

export function safeURL(value) {
  const url = new URL(value);
  if (!['https:', 'mailto:'].includes(url.protocol)) {
    throw new Error(`Unsupported URL protocol: ${url.protocol}`);
  }
  return escapeHTML(value);
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Fixed English month abbreviations: Intl gives "Sept" in some locales and ICU versions.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function localParts(iso) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'Europe/Ljubljana',
  }).formatToParts(new Date(iso));
  const get = (type) => Number(parts.find((p) => p.type === type).value);
  return { day: get('day'), month: MONTHS[get('month') - 1], year: get('year') };
}

export function formatDate(iso) {
  const { day, month, year } = localParts(iso);
  return `${day} ${month} ${year}`;
}

const shortDate = (iso) => {
  const { day, month } = localParts(iso);
  return `${String(day).padStart(2, '0')} ${month}`;
};

const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
export const numberWord = (n) => WORDS[n] ?? String(n);

const listJoin = (items) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

// The order the platforms are named in on the homepage, and how each platform string maps to it.
const PLATFORM_GROUPS = [
  ['macOS', (p) => p.startsWith('macOS')],
  ['Linux', (p) => p.startsWith('Linux')],
  ['Chrome', (p) => p.startsWith('Chrome')],
];

function platformSummary(apps) {
  const platforms = apps.flatMap((a) => a.platforms ?? []);
  const names = PLATFORM_GROUPS.filter(([, match]) => platforms.some(match)).map(([name]) => name);
  if (apps.some((a) => a.kind === 'web')) names.push('the web');
  return listJoin(names);
}

// Data-driven homepage intro. Linux-only native catalogs use the Linux-first line;
// a macOS app in the visible set falls back to the older "Native apps for" list.
export function homeIntro(apps) {
  const platforms = apps.flatMap((a) => a.platforms ?? []);
  const hasMac = platforms.some((p) => p.startsWith('macOS'));
  const hasLinux = platforms.some((p) => p.startsWith('Linux'));
  const hasChrome = platforms.some((p) => p.startsWith('Chrome'));
  const hasWeb = apps.some((a) => a.kind === 'web');
  const tail = 'Built by one studio, released on a schedule, one after another.';
  if (!hasMac && hasLinux) {
    if (hasChrome && hasWeb) return `Native Linux apps, plus Chrome and web tools. ${tail}`;
    if (hasChrome) return `Native Linux apps, plus Chrome tools. ${tail}`;
    if (hasWeb) return `Native Linux apps, plus web tools. ${tail}`;
    return `Native Linux apps. ${tail}`;
  }
  return `Native apps for ${platformSummary(apps)}. ${tail}`;
}

const shippedDate = (app) => (app.kind === 'web' ? app.showFrom : app.released);
const appMeta = (app) => `${app.kind === 'web' ? 'web' : app.version} · ${shortDate(shippedDate(app))}`;

function iconImg(app, cls, size) {
  return `<img class="${cls}" src="${escapeHTML(app.icon)}" alt="${escapeHTML(app.name)} icon" width="${size}" height="${size}" decoding="async">`;
}

const lights = (cls = 'lights') =>
  `<div class="${cls}" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>`;

function layout(site, { title, description, canonical, body, pageClass }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHTML(title)}</title>
<meta name="description" content="${escapeHTML(description)}">
<meta name="theme-color" content="#050505">
<link rel="canonical" href="${escapeHTML(site.url + canonical)}">
<meta property="og:title" content="${escapeHTML(title)}">
<meta property="og:description" content="${escapeHTML(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${escapeHTML(site.url + canonical)}">
<meta name="twitter:card" content="summary">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/saira-condensed-800.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
<script src="/app.js" defer></script>
</head>
<body class="${pageClass}">
${body}
<footer class="footer">
<a href="${safeURL(site.github)}">GitHub</a>
<a href="${safeURL(site.repo)}">Source of this site</a>
</footer>
</body>
</html>
`;
}

export function renderHome(site, apps) {
  const items = apps
    .map(
      (app) => `<li><a class="app" href="/apps/${escapeHTML(app.id)}/">${iconImg(app, 'icon', 96)}<span class="name">${escapeHTML(app.shortName ?? app.name)}</span><span class="meta">${escapeHTML(appMeta(app))}</span></a></li>`
    )
    .join('\n');
  const body = `<header class="top"><a class="wordmark" href="/">NODAYSIDLE</a></header>
<main class="home">
${lights()}
<h1 class="headline">Lights out.<br>${escapeHTML(numberWord(apps.length))} apps shipped.</h1>
<p class="sub">${escapeHTML(homeIntro(apps))}</p>
<ul class="apps">
${items}
</ul>
</main>`;
  return layout(site, { title: site.title, description: site.description, canonical: '/', body, pageClass: 'page-home' });
}

export function renderNotFound(site) {
  const body = `<header class="top"><a class="wordmark" href="/">NODAYSIDLE</a></header>
<main class="lost">
${lights('lights lights-sm')}
<h1 class="headline">Off track.</h1>
<p>This page doesn't exist.</p>
<a href="/">Back to all apps</a>
</main>`;
  return layout(site, { title: `Not found · ${site.title}`, description: site.description, canonical: '/404', body, pageClass: 'page-404' });
}

// A release can be tagged without attached files; the app is then built from source.
const sourceOnly = (app) => app.kind === 'download' && !app.downloads?.length;

function specRow(app) {
  const rows =
    app.kind === 'web'
      ? [
          ['Platform', app.platformLabel],
          ['Live at', new URL(app.liveUrl).host],
          ['Shipped', formatDate(app.showFrom)],
        ]
      : [
          ['Platform', listJoin([...new Set(app.platforms.map((p) => p.replace(/ \(.*\)$/, '')))])],
          ['Version', app.version],
          ['Shipped', formatDate(app.released)],
          sourceOnly(app) ? ['Install', 'Build from source'] : ['Download', mainAssets(app).map((a) => `${a.label}${a.version ? ` (${a.version})` : ''} ${formatBytes(a.size)}`).join(' · ')],
        ];
  return `<dl class="spec">${rows
    .map(([k, v]) => `<div><dt>${escapeHTML(k)}</dt><dd>${escapeHTML(v)}</dd></div>`)
    .join('')}</dl>`;
}

function actions(app) {
  const primary =
    app.kind === 'web'
      ? `<a class="btn" href="${safeURL(app.liveUrl)}">Open the app</a>`
      : `<a class="btn" href="${safeURL(app.release)}">${sourceOnly(app) ? 'Get' : 'Download'} ${escapeHTML(app.version)} on GitHub</a>`;
  const note =
    app.kind === 'web'
      ? 'Runs in your browser. Nothing to install.'
      : sourceOnly(app)
        ? 'Opens the GitHub release page: release notes and the source. There is no prebuilt file for this version.'
        : 'Opens the GitHub release page: release notes, checksums and the download.';
  // A platform whose build comes from an older release gets its own link.
  const older = (app.downloads ?? [])
    .filter((d) => d.release && d.release !== app.release)
    .map((d) => `<a class="src" href="${safeURL(d.release)}">${escapeHTML(d.platform.split(' ')[0])} ${escapeHTML(d.label)} ${escapeHTML(d.version)} on GitHub</a>`)
    .join('');
  return `<div class="actions">${primary}${older}<a class="src" href="${safeURL(app.repo)}">Source code</a></div>
<p class="note">${escapeHTML(note)}</p>`;
}

function verifyBlock(app) {
  const hashed = (app.downloads ?? []).filter((d) => d.sha256);
  if (!hashed.length) return '';
  const rows = hashed
    .map((d) => `<li><span class="file">${escapeHTML(d.filename)}</span><code>${escapeHTML(d.sha256)}</code></li>`)
    .join('');
  return `<details class="verify"><summary>Verify the download</summary><ul>${rows}</ul><p>Check with <code>sha256sum &lt;file&gt;</code> on Linux or <code>shasum -a 256 &lt;file&gt;</code> on macOS.</p></details>`;
}

function installNotes(app) {
  const labels = { mac: 'macOS', linux: 'Linux', chrome: 'Chrome' };
  const parts = Object.entries(labels)
    .filter(([key]) => app.notes?.[key])
    .map(([key, label]) => `<p><b>${label}</b> ${escapeHTML(app.notes[key])}</p>`);
  return parts.length ? `<div class="install-notes">${parts.join('')}</div>` : '';
}

function demo(app) {
  const m = app.media;
  if (!m) return '';
  if (!m.mp4) {
    return `<img class="demo" src="${escapeHTML(m.poster)}" alt="${escapeHTML(m.alt)}" width="1600" height="900" loading="lazy" decoding="async">`;
  }
  return `<video class="demo" poster="${escapeHTML(m.poster)}" muted loop playsinline preload="metadata" aria-label="${escapeHTML(m.alt)}">
<source src="${escapeHTML(m.webm)}" type="video/webm">
<source src="${escapeHTML(m.mp4)}" type="video/mp4">
</video>`;
}

function nextLink(index, apps) {
  if (apps.length < 2) return '';
  const next = apps[(index + 1) % apps.length];
  return `<a class="next" href="/apps/${escapeHTML(next.id)}/"><span><small>next app</small><b>${escapeHTML(next.shortName ?? next.name)}</b></span>${iconImg(next, 'next-icon', 64).replace(/ alt="[^"]*"/, ' alt=""')}</a>`;
}

export function renderAppPage(site, app, index, apps) {
  const what = (app.features ?? []).map((f) => `<li>${escapeHTML(f)}</li>`).join('');
  const body = `<header class="bar"><a href="/">NODAYSIDLE · all apps</a>${lights('lights lights-sm')}<span>${index + 1} / ${apps.length}</span></header>
<main class="app-page">
<div class="head">${iconImg(app, 'icon-lg', 148)}<h1>${escapeHTML(app.name)}</h1></div>
<p class="pitch">${escapeHTML(app.pitch)}</p>
<p class="desc">${escapeHTML(app.description)}</p>
${what ? `<ul class="what">${what}</ul>` : ''}
${specRow(app)}
${actions(app)}
${installNotes(app)}
${verifyBlock(app)}
${demo(app)}
${nextLink(index, apps)}
</main>`;
  return layout(site, {
    title: `${app.name} · ${site.title}`,
    description: app.pitch,
    canonical: `/apps/${app.id}/`,
    body,
    pageClass: 'page-app',
  });
}
