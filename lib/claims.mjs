import { execFileSync } from 'node:child_process';

const normalise = (text) => String(text).toLowerCase().replace(/\s+/g, ' ');

export function findFlaggedClaims(text, flagged) {
  const haystack = normalise(text);
  return flagged.filter((claim) => haystack.includes(normalise(claim)));
}

// Unsigned GitHub API calls are limited to 60 an hour per address, which a few runs use up.
// Sign in with GITHUB_TOKEN or GH_TOKEN, else the gh CLI's login; with neither, stay unsigned.
export function githubToken(env = process.env, ghToken = () => execFileSync('gh', ['auth', 'token'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })) {
  const fromEnv = (env.GITHUB_TOKEN || env.GH_TOKEN || '').trim();
  if (fromEnv) return fromEnv;
  try {
    return ghToken().trim();
  } catch {
    return '';
  }
}

let cachedToken;

export async function githubDescription(repo) {
  const slug = new URL(repo).pathname.replace(/^\/|\/$/g, '');
  cachedToken ??= githubToken();
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'nodaysidle-apps-build' };
  if (cachedToken) headers.Authorization = `Bearer ${cachedToken}`;
  try {
    const res = await fetch(`https://api.github.com/repos/${slug}`, {
      headers,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const body = await res.json();
    return body.description ?? '';
  } catch {
    return null;
  }
}

export async function checkApps(apps, flagged, fetchDescription) {
  const warnings = [];
  const unreachable = [];
  for (const app of apps) {
    const siteText = [app.pitch, app.description, ...(app.features ?? [])].join('\n');
    for (const claim of findFlaggedClaims(siteText, flagged)) {
      warnings.push(`${app.id}: site text contains flagged claim "${claim}"`);
    }
    const live = await fetchDescription(app.repo);
    if (live === null) {
      unreachable.push(app.repo);
      continue;
    }
    if (normalise(live) !== normalise(app.githubDescription)) {
      warnings.push(`${app.id}: GitHub description changed. Now: "${live}"`);
    }
    for (const claim of findFlaggedClaims(live, flagged)) {
      warnings.push(`${app.id}: GitHub description contains flagged claim "${claim}"`);
    }
  }
  return { warnings, unreachable };
}

export function summarise({ warnings, unreachable }) {
  if (warnings.length) return { exitCode: 1, message: `${warnings.length} claim warning(s).` };
  if (unreachable.length) {
    return { exitCode: 2, message: `Claim check incomplete: ${unreachable.length} repo(s) not reachable.` };
  }
  return { exitCode: 0, message: 'Claim check clean.' };
}
