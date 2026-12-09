import { exportProgress } from './storage';

export type UpdateChannel = 'stable' | 'beta';

export interface ChannelReleaseSummary {
  version: string;
  body?: string;
  tagName?: string;
  appImageUrl?: string;
  windowsSetupUrl?: string;
  flatpakUrl?: string;
}

export interface AppUpdateInfo {
  available: boolean;
  channel?: UpdateChannel;
  version?: string;
  body?: string;
  stableUpdate?: ChannelReleaseSummary | null;
  betaUpdate?: ChannelReleaseSummary | null;
  hasStableRelease?: boolean;
}

const PREF_WAIT_STABLE_VERSION = 'weblove_wait_stable_for_beta';

export interface UpdateProgress {
  stage: 'downloading' | 'installing';
  percent: number | null;
  downloaded: number;
  total: number | null;
}

interface TauriInternals {
  invoke: <T = void>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
  transformCallback?: (callback: (payload: any) => void, once?: boolean) => number;
}

interface TauriWindow extends Window {
  __TAURI_INTERNALS__?: TauriInternals;
}

function getTauriInternals(): TauriInternals | null {
  if (typeof window === 'undefined') return null;

  // SAFETY: Tauri injects __TAURI_INTERNALS__ on the browser window in desktop builds.
  return (window as TauriWindow).__TAURI_INTERNALS__ ?? null;
}

export function isTauriDesktop(): boolean {
  return getTauriInternals() !== null;
}

export async function openExternalUrl(url: string): Promise<boolean> {
  const internals = getTauriInternals();

  if (!internals) return false;

  try {
    await internals.invoke('open_external_url', { url });

    return true;
  } catch {
    return false;
  }
}

export async function openPreviewInBrowser(html: string): Promise<boolean> {
  const internals = getTauriInternals();
  if (!internals) return false;

  try {
    await internals.invoke('open_preview_in_browser', { html });

    return true;
  } catch {
    return false;
  }
}

export async function getAppVersion(): Promise<string> {
  const internals = getTauriInternals();
  if (!internals) return '0.1.1';

  try {
    return await internals.invoke<string>('get_app_version');
  } catch {
    return '0.1.1';
  }
}

export function dismissBetaVersion(version: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(PREF_WAIT_STABLE_VERSION, version);
    }
  } catch {
    // ignore
  }
}

export function isBetaVersionDismissed(version: string): boolean {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(PREF_WAIT_STABLE_VERSION) === version;
    }
  } catch {
    // ignore
  }

  return false;
}

interface ChannelCheckOutcome {
  info: { version: string; body?: string; channel: UpdateChannel } | null;
  manifestFound: boolean;
}

async function invokeChannelCheck(
  internals: TauriInternals,
  channel: UpdateChannel
): Promise<ChannelCheckOutcome> {
  try {
    const info = await internals.invoke<{
      version: string;
      body?: string;
      channel: UpdateChannel;
    } | null>('check_channel_update', { channel });

    return { info, manifestFound: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);

    // Treat missing release manifest (404 / no release on channel yet) as no update available.
    if (/404|not found|status.*404|could not fetch/i.test(msg)) {
      return { info: null, manifestFound: false };
    }

    throw err;
  }
}

interface GitHubReleaseAsset {
  name: string;
  browser_download_url: string;
}

interface GitHubReleaseItem {
  tag_name: string;
  name?: string | null;
  body?: string | null;
  draft?: boolean;
  prerelease?: boolean;
  assets?: GitHubReleaseAsset[];
}

interface ParsedSemver {
  major: number;
  minor: number;
  patch: number;
  pre: (number | string)[];
}

function parseSemver(raw: string): ParsedSemver | null {
  const cleaned = raw.trim().replace(/^v/i, '');
  const match = cleaned.match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/);
  if (!match) return null;

  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    pre: match[4]
      ? match[4].split('.').map((part) => (/^\d+$/.test(part) ? Number(part) : part))
      : []
  };
}

function compareSemver(aRaw: string, bRaw: string): number {
  const a = parseSemver(aRaw);
  const b = parseSemver(bRaw);
  if (!a || !b) return 0;

  if (a.major !== b.major) return a.major > b.major ? 1 : -1;
  if (a.minor !== b.minor) return a.minor > b.minor ? 1 : -1;
  if (a.patch !== b.patch) return a.patch > b.patch ? 1 : -1;

  if (a.pre.length === 0 && b.pre.length === 0) return 0;
  if (a.pre.length === 0) return 1;
  if (b.pre.length === 0) return -1;

  const len = Math.max(a.pre.length, b.pre.length);
  for (let i = 0; i < len; i++) {
    const ap = a.pre[i];
    const bp = b.pre[i];
    if (ap === undefined) return -1;
    if (bp === undefined) return 1;
    if (ap === bp) continue;
    if (typeof ap === 'number' && typeof bp === 'number') return ap > bp ? 1 : -1;
    if (typeof ap === 'number') return -1;
    if (typeof bp === 'number') return 1;
    return String(ap) > String(bp) ? 1 : -1;
  }

  return 0;
}

function extractReleaseVersion(release: GitHubReleaseItem): string | null {
  const candidates = [
    release.tag_name,
    release.name ?? '',
    ...(release.assets ?? []).map((a) => a.name)
  ];

  for (const text of candidates) {
    const match = text.match(/v?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)/);
    if (match?.[1]) return match[1];
  }

  return null;
}

function toReleaseSummary(release: GitHubReleaseItem, version: string): ChannelReleaseSummary {
  const assets = release.assets ?? [];
  return {
    version,
    body: release.body ?? undefined,
    tagName: release.tag_name,
    appImageUrl: assets.find((a) => a.name.endsWith('.AppImage'))?.browser_download_url,
    windowsSetupUrl: assets.find((a) => a.name.endsWith('-setup.exe') || a.name.endsWith('.exe'))
      ?.browser_download_url,
    flatpakUrl: assets.find((a) => a.name.endsWith('.flatpak'))?.browser_download_url
  };
}

async function fetchGitHubReleasesFallback(currentVersion: string): Promise<{
  stableUpdate: ChannelReleaseSummary | null;
  betaUpdate: ChannelReleaseSummary | null;
  hasStableRelease: boolean;
} | null> {
  if (typeof fetch !== 'function') return null;

  try {
    const res = await fetch('https://api.github.com/repos/learnnishkaam/weblove/releases?per_page=20', {
      headers: { Accept: 'application/vnd.github+json' }
    });
    if (!res.ok) return null;

    const releases = (await res.json()) as GitHubReleaseItem[];
    if (!Array.isArray(releases)) return null;

    let latestStable: { release: GitHubReleaseItem; version: string } | null = null;
    let latestBeta: { release: GitHubReleaseItem; version: string } | null = null;

    for (const rel of releases) {
      if (rel.draft) continue;
      const version = extractReleaseVersion(rel);
      if (!version) continue;

      if (rel.prerelease) {
        if (!latestBeta || compareSemver(version, latestBeta.version) > 0) {
          latestBeta = { release: rel, version };
        }
      } else if (!latestStable || compareSemver(version, latestStable.version) > 0) {
        latestStable = { release: rel, version };
      }
    }

    const stableUpdate =
      latestStable && compareSemver(latestStable.version, currentVersion) > 0
        ? toReleaseSummary(latestStable.release, latestStable.version)
        : null;
    const betaUpdate =
      latestBeta && compareSemver(latestBeta.version, currentVersion) > 0
        ? toReleaseSummary(latestBeta.release, latestBeta.version)
        : null;

    return {
      stableUpdate,
      betaUpdate,
      hasStableRelease: latestStable !== null
    };
  } catch {
    return null;
  }
}

/**
 * Checks both stable and beta release channels so the UI can let the user pick
 * stable vs beta and report accurately whether they are on latest stable or beta.
 * Falls back to GitHub Releases API when latest.json manifests are absent.
 * Returns `{ available: false }` when running in a standard web browser.
 */
export async function checkForAppUpdate(includeBeta = true): Promise<AppUpdateInfo> {
  const internals = getTauriInternals();

  if (!internals) {
    return { available: false };
  }

  let stableError: Error | string | null = null;
  let stableUpdate: ChannelReleaseSummary | null = null;
  let hasStableRelease = false;
  let stableManifestFound = false;

  try {
    const stableRes = await invokeChannelCheck(internals, 'stable');
    stableManifestFound = stableRes.manifestFound;
    hasStableRelease = stableRes.manifestFound;

    if (stableRes.info) {
      stableUpdate = { version: stableRes.info.version, body: stableRes.info.body };
    }
  } catch (err) {
    stableError = err instanceof Error ? err : String(err);
  }

  let betaUpdate: ChannelReleaseSummary | null = null;
  let betaManifestFound = !includeBeta;

  if (includeBeta) {
    try {
      const betaRes = await invokeChannelCheck(internals, 'beta');
      betaManifestFound = betaRes.manifestFound;

      if (betaRes.info) {
        betaUpdate = { version: betaRes.info.version, body: betaRes.info.body };
      }
    } catch {
      if (!stableUpdate && stableError) {
        throw stableError;
      }
    }
  }

  if (!stableManifestFound || !betaManifestFound) {
    const currentVersion = await getAppVersion();
    const fallback = await fetchGitHubReleasesFallback(currentVersion);
    if (fallback) {
      if (!stableManifestFound) {
        stableUpdate = fallback.stableUpdate;
        hasStableRelease = fallback.hasStableRelease;
      }
      if (includeBeta && !betaManifestFound) {
        betaUpdate = fallback.betaUpdate;
      }
    }
  }

  if (stableUpdate) {
    return {
      available: true,
      channel: 'stable',
      version: stableUpdate.version,
      body: stableUpdate.body,
      stableUpdate,
      betaUpdate,
      hasStableRelease
    };
  }

  if (betaUpdate) {
    return {
      available: true,
      channel: 'beta',
      version: betaUpdate.version,
      body: betaUpdate.body,
      stableUpdate: null,
      betaUpdate,
      hasStableRelease
    };
  }

  if (stableError && !includeBeta) {
    throw stableError;
  }

  return {
    available: false,
    stableUpdate: null,
    betaUpdate: null,
    hasStableRelease
  };
}

export async function listenToUpdateProgress(
  onProgress: (progress: UpdateProgress) => void
): Promise<() => void> {
  const internals = getTauriInternals();
  if (!internals || typeof internals.transformCallback !== 'function') {
    return () => {};
  }

  try {
    const handlerId = internals.transformCallback((event: { payload?: UpdateProgress }) => {
      if (event?.payload) {
        onProgress(event.payload);
      }
    });

    const eventId = await internals.invoke<number>('plugin:event|listen', {
      event: 'update-progress',
      target: { kind: 'Any' },
      handler: handlerId
    });

    return () => {
      internals.invoke('plugin:event|unlisten', { event: 'update-progress', eventId }).catch(() => {});
    };
  } catch {
    return () => {};
  }
}

/**
 * Backs up user progress to localStorage, downloads & installs the update
 * from the chosen channel ('stable' or 'beta'), and relaunches the app.
 */
export async function installAppUpdate(
  channel: UpdateChannel = 'stable',
  release?: ChannelReleaseSummary | null
): Promise<void> {
  const internals = getTauriInternals();

  if (!internals) return;

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem('weblove_pre_update_backup', exportProgress());
    }
  } catch {
    // Non-fatal: WebView localStorage persists across Tauri updates
  }

  await internals.invoke('install_channel_update', {
    channel,
    tag: release?.tagName,
    version: release?.version,
    appImageUrl: release?.appImageUrl,
    windowsSetupUrl: release?.windowsSetupUrl,
    flatpakUrl: release?.flatpakUrl
  });
}
