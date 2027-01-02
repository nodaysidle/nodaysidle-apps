import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderHome, renderAppPage, renderNotFound, numberWord } from '../lib/render.mjs';

const site = {
  title: 'NODAYSIDLE',
  description: 'Native apps.',
  url: 'https://nodaysidle-apps.vercel.app',
  github: 'https://github.com/nodaysidle',
  repo: 'https://github.com/nodaysidle/nodaysidle-apps',
};

const media = { poster: '/assets/media/x.webp', mp4: '/assets/media/x.mp4', webm: '/assets/media/x.webm', alt: 'demo' };

const kurek = {
  id: 'kurek', name: 'Kurek', kind: 'download', repo: 'https://github.com/nodaysidle/kureksistant',
  version: 'v0.2.1', released: '2026-10-14', showFrom: '2026-10-14T17:30:00+02:00',
  release: 'https://github.com/nodaysidle/kureksistant/releases/tag/v0.2.1',
  pitch: 'A voice assistant daemon for Arch and Hyprland.', description: 'Middle-click to summon.',
  features: ['Runs as a user daemon'], icon: '/assets/icons/kurek.webp', media,
  platforms: ['Linux x86_64 (Arch / Hyprland)'],
  downloads: [{ label: '.tar.gz', platform: 'Linux x86_64 (Arch / Hyprland)', filename: 'k.tar.gz', url: 'https://github.com/x/k.tar.gz', size: 3623852 }],
};

const macosApp = {
  ...kurek, id: 'macos-app', name: 'Mac App', version: 'v0.1.2', released: '2026-10-16', showFrom: '2026-10-16T17:30:00+02:00',
  platforms: ['macOS Apple Silicon', 'Linux x86_64'],
};

const multi = {
  ...kurek, id: 'multi', name: 'Multi', version: 'v0.1.2', released: '2026-10-16', showFrom: '2026-10-16T17:30:00+02:00',
  platforms: ['Linux x86_64', 'Chrome / Chromium (MV3)'],
  downloads: [
    { label: '.zip', platform: 'Chrome / Chromium (MV3)', filename: 's.zip', url: 'https://github.com/x/s.zip', size: 16315230 },
    { label: '.AppImage', platform: 'Linux x86_64', filename: 's.AppImage', url: 'https://github.com/x/s.AppImage', size: 94943736, sha256: 'abc123' },
    { label: '.deb', platform: 'Linux x86_64', filename: 's.deb', url: 'https://github.com/x/s.deb', size: 17124308 },
  ],
};

const f1 = {
  id: 'f1-telemetry-pro', name: 'F1 Telemetry Pro', kind: 'web', repo: 'https://github.com/nodaysidle/F1-nodaysidle',
  liveUrl: 'https://f1-telemetry-pro.vercel.app', platformLabel: 'Web', showFrom: '2026-10-24T17:30:00+02:00',
  pitch: 'F1 telemetry in the browser.', description: 'Compare laps.', features: ['Four drivers'],
  icon: '/assets/icons/f1-telemetry-pro.webp', media: { poster: '/assets/media/f1.webp', alt: 'F1' },
};

const chrome = { ...kurek, id: 'nodaysrammar', name: 'nodaysrammar', platforms: ['Chrome / Chromium (MV3)'] };

test('numberWord spells small counts', () => {
  assert.equal(numberWord(8), 'Eight');
  assert.equal(numberWord(6), 'Six');
});

test('home headline counts visible apps', () => {
  const html = renderHome(site, [f1, multi, kurek]);
  assert.match(html, /Lights out\./);
  assert.match(html, /Three apps shipped\./);
});

test('home subtext lists platforms of visible apps', () => {
  assert.match(renderHome(site, [macosApp, chrome]), /Native apps for macOS, Linux and Chrome\./);
  assert.match(renderHome(site, [f1, macosApp, chrome]), /Native apps for macOS, Linux, Chrome and the web\./);
  assert.match(
    renderHome(site, [f1, kurek, chrome]),
    /Native Linux apps, plus Chrome and web tools\. Built by one studio, released on a schedule, one after another\./
  );
});

test('home lists apps newest first with web label', () => {
  const html = renderHome(site, [f1, kurek]);
  assert.ok(html.indexOf('F1 Telemetry Pro') < html.indexOf('Kurek'));
  assert.match(html, /web · 24 Oct/);
  assert.match(html, /v0\.2\.1 · 14 Oct/);
});

test('home links each icon to /apps/<id>/', () => {
  const html = renderHome(site, [f1, kurek]);
  assert.match(html, /<a class="app" href="\/apps\/kurek\/"/);
  assert.match(html, /<a class="app" href="\/apps\/f1-telemetry-pro\/"/);
});

test('download button text', () => {
  const html = renderAppPage(site, kurek, 0, [kurek, multi]);
  assert.match(html, /<a class="btn" href="https:\/\/github\.com\/nodaysidle\/kureksistant\/releases\/tag\/v0\.2\.1">Download v0\.2\.1 on GitHub<\/a>/);
});

test('web button text', () => {
  const html = renderAppPage(site, f1, 0, [f1, kurek]);
  assert.match(html, /<a class="btn" href="https:\/\/f1-telemetry-pro\.vercel\.app">Open the app<\/a>/);
  assert.doesNotMatch(html, /Download v/);
});

test('spec row lists one size per platform', () => {
  const html = renderAppPage(site, multi, 0, [multi]);
  assert.match(html, /\.zip 15\.6 MB/);
  assert.match(html, /\.AppImage 90\.5 MB/);
  assert.doesNotMatch(html, /\.deb 16/);
});

test('next wraps from last to first', () => {
  const html = renderAppPage(site, kurek, 1, [multi, kurek]);
  assert.match(html, /<a class="next" href="\/apps\/multi\/"/);
});

test('single app has no next link', () => {
  assert.doesNotMatch(renderAppPage(site, kurek, 0, [kurek]), /class="next"/);
});

test('escapes html in names and attributes', () => {
  const evil = { ...kurek, name: 'A&B <x>' };
  const page = renderAppPage(site, evil, 0, [evil]);
  const home = renderHome(site, [evil]);
  for (const html of [page, home]) {
    assert.match(html, /A&amp;B &lt;x&gt;/);
    assert.doesNotMatch(html, /A&B <x>/);
  }
  assert.match(page, /alt="A&amp;B &lt;x&gt; icon"/);
});

test('no em dash in rendered pages', () => {
  const all = [f1, multi, kurek];
  const pages = [renderHome(site, all), ...all.map((a, i) => renderAppPage(site, a, i, all))];
  for (const html of pages) assert.ok(!html.includes('—'));
});

test('verify section lists sha256 per file', () => {
  const html = renderAppPage(site, multi, 0, [multi]);
  assert.match(html, /<details class="verify">/);
  assert.match(html, /abc123/);
  assert.match(html, /s\.AppImage/);
});

test('verify section is omitted without checksums', () => {
  assert.doesNotMatch(renderAppPage(site, kurek, 0, [kurek]), /class="verify"/);
});

test('not found page links home', () => {
  const html = renderNotFound(site);
  assert.match(html, /<h1[^>]*>Off track\.<\/h1>/);
  assert.match(html, /<a href="\/">Back to all apps<\/a>/);
});

test('home and next link use shortName when set', () => {
  const browser = { ...kurek, id: 'browser-linux', name: 'NODAYSIDLE Browser for Linux', shortName: 'Browser' };
  assert.match(renderHome(site, [browser]), /<span class="name">Browser<\/span>/);
  assert.match(renderAppPage(site, kurek, 0, [kurek, browser]), /<b>Browser<\/b>/);
  assert.match(renderAppPage(site, browser, 0, [browser]), /<h1>NODAYSIDLE Browser for Linux<\/h1>/);
});

test('September is abbreviated Sep, not Sept', () => {
  const wb = { ...kurek, version: 'v1.1.2', released: '2026-09-21' };
  assert.match(renderHome(site, [wb]), /v1\.1\.2 · 21 Sep</);
  assert.match(renderAppPage(site, wb, 0, [wb]), /21 Sep 2026/);
});

test('no demo without media', () => {
  const bare = { ...kurek, media: undefined };
  const html = renderAppPage(site, bare, 0, [bare]);
  assert.doesNotMatch(html, /class="demo"/);
});

test('a download from an older release gets its own link', () => {
  const cascade = {
    ...multi, id: 'cascade', name: 'Cascade', version: 'v3.1.1',
    release: 'https://github.com/nodaysidle/nodaysidle-cascade-v3/releases/tag/v3.1.1',
    downloads: [
      { label: '.dmg', platform: 'macOS Apple Silicon', filename: 'c.dmg', url: 'https://github.com/x/c.dmg', size: 1, version: 'v3.1.0', release: 'https://github.com/nodaysidle/nodaysidle-cascade-v3/releases/tag/v3.1.0' },
      { label: '.AppImage', platform: 'Linux x86_64', filename: 'c.AppImage', url: 'https://github.com/x/c.AppImage', size: 2 },
    ],
  };
  const html = renderAppPage(site, cascade, 0, [cascade]);
  assert.match(html, /<a class="src" href="https:\/\/github\.com\/nodaysidle\/nodaysidle-cascade-v3\/releases\/tag\/v3\.1\.0">macOS \.dmg v3\.1\.0 on GitHub<\/a>/);
  assert.match(html, /\.dmg \(v3\.1\.0\) 1 B/);
});

test('a release without files says build from source, not download', () => {
  const pad = { ...kurek, id: 'scratch-pad', name: 'Scratch Pad', version: 'v0.3.1', released: '2026-12-01', release: 'https://github.com/nodaysidle/scratch-pad/releases/tag/v0.3.1', platforms: ['Linux x86_64 (Arch / Wayland / Hyprland)'], downloads: [] };
  const html = renderAppPage(site, pad, 0, [pad]);
  assert.match(html, /<a class="btn" href="https:\/\/github\.com\/nodaysidle\/scratch-pad\/releases\/tag\/v0\.3\.1">Get v0\.3\.1 on GitHub<\/a>/);
  assert.match(html, /<dt>Install<\/dt><dd>Build from source<\/dd>/);
  assert.doesNotMatch(html, /Download/);
  assert.doesNotMatch(html, /checksums/);
});
