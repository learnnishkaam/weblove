import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, afterEach, vi } from 'vitest';
import { checkForAppUpdate, type UpdateChannel } from '../src/lib/updater';

const ROOT_DIR = path.resolve(__dirname, '..');

interface ChannelResponse {
  version: string;
  body?: string;
  channel: UpdateChannel;
}

interface MockTauriWindow extends Window {
  __TAURI_INTERNALS__?: {
    invoke: (cmd: string, args?: { channel: UpdateChannel }) => Promise<ChannelResponse | null>;
  };
}

describe('Release Workflow, Tauri Bundle & Desktop Updater', () => {
  describe('CI & Release Workflow Sanity Checks', () => {
    const workflowPath = path.join(ROOT_DIR, '.github', 'workflows', 'ci-and-release.yml');
    const tauriConfPath = path.join(ROOT_DIR, 'src-tauri', 'tauri.conf.json');

    it('targets main only, triggers on v* tags and workflow_dispatch, and runs full verification', () => {
      const yml = fs.readFileSync(workflowPath, 'utf8');

      expect(yml).toContain('branches: [main]');
      expect(yml).not.toContain('master');
      expect(yml).toContain("- 'v*'");
      expect(yml).toContain('workflow_dispatch:');
      expect(yml).toContain('npx svelte-check --threshold warning');
      expect(yml).toContain('npm test');
      expect(yml).toContain('npm run build');
    });

    it('configures desktop release matrix (Linux AppImage + Windows NSIS) and GitHub Pages deploy', () => {
      const yml = fs.readFileSync(workflowPath, 'utf8');

      expect(yml).toContain('os: ubuntu-22.04');
      expect(yml).toContain('bundles: appimage');
      expect(yml).toContain('os: windows-latest');
      expect(yml).toContain('bundles: nsis');
      expect(yml).toContain('uses: tauri-apps/tauri-action@v0');
      expect(yml).toContain('args: --bundles ${{ matrix.bundles }}');
      expect(yml).toContain("prerelease: ${{ inputs.channel == 'beta' || contains(github.ref_name, 'beta') }}");
      expect(yml).toContain('deploy-pages:');
      expect(yml).toContain('VITE_BASE_PATH: /weblove/');
      expect(yml).toContain('uses: actions/deploy-pages@v4');
    });

    it('enables updater artifacts and both appimage and nsis targets in tauri.conf.json', () => {
      const raw = fs.readFileSync(tauriConfPath, 'utf8');
      // SAFETY: tauri.conf.json is validated to conform to Tauri 2 bundle schema.
      const conf = JSON.parse(raw) as {
        bundle: { active: boolean; createUpdaterArtifacts: boolean; targets: string[] };
      };

      expect(conf.bundle.active).toBe(true);
      expect(conf.bundle.createUpdaterArtifacts).toBe(true);
      expect(conf.bundle.targets).toContain('appimage');
      expect(conf.bundle.targets).toContain('nsis');
    });
  });

  describe('Desktop Updater Channel Fallback', () => {
    afterEach(() => {
      // SAFETY: jsdom window is extended in tests to stub __TAURI_INTERNALS__.
      delete (window as MockTauriWindow).__TAURI_INTERNALS__;
      vi.unstubAllGlobals();
    });

    it('falls back to beta channel when stable returns 404', async () => {
      vi.stubGlobal('fetch', vi.fn(async () => new Response('Not Found', { status: 404 })));
      // SAFETY: jsdom window is extended in tests to stub __TAURI_INTERNALS__.
      (window as MockTauriWindow).__TAURI_INTERNALS__ = {
        invoke: async (_cmd, args) => {
          if (args?.channel === 'stable') throw new Error('HTTP 404 Not Found');

          return { version: '1.0.0-beta.3', body: 'Beta release', channel: 'beta' };
        }
      };

      expect(await checkForAppUpdate(true)).toEqual({
        available: true,
        channel: 'beta',
        version: '1.0.0-beta.3',
        body: 'Beta release',
        stableUpdate: null,
        betaUpdate: { version: '1.0.0-beta.3', body: 'Beta release' },
        hasStableRelease: false
      });
    });

    it('reports both stable and beta updates when both channels have newer releases', async () => {
      // SAFETY: jsdom window is extended in tests to stub __TAURI_INTERNALS__.
      (window as MockTauriWindow).__TAURI_INTERNALS__ = {
        invoke: async (_cmd, args) => {
          if (args?.channel === 'stable') return { version: '1.0.1', body: 'Stable', channel: 'stable' };

          return { version: '1.1.0-beta.1', body: 'Beta', channel: 'beta' };
        }
      };

      const res = await checkForAppUpdate(true);
      expect(res.available).toBe(true);
      expect(res.hasStableRelease).toBe(true);
      expect(res.stableUpdate).toEqual({ version: '1.0.1', body: 'Stable' });
      expect(res.betaUpdate).toEqual({ version: '1.1.0-beta.1', body: 'Beta' });
    });

    it('returns available: false when both manifests return 404', async () => {
      vi.stubGlobal('fetch', vi.fn(async () => new Response('Not Found', { status: 404 })));
      // SAFETY: jsdom window is extended in tests to stub __TAURI_INTERNALS__.
      (window as MockTauriWindow).__TAURI_INTERNALS__ = {
        invoke: async () => {
          throw new Error('Could not fetch a valid release JSON from the remote: 404');
        }
      };

      expect(await checkForAppUpdate(true)).toEqual({
        available: false,
        stableUpdate: null,
        betaUpdate: null,
        hasStableRelease: false
      });
    });

    it('falls back to GitHub Releases API when latest.json manifests are absent', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () =>
          new Response(
            JSON.stringify([
              {
                tag_name: 'beta',
                name: 'WebLove Beta Release',
                prerelease: true,
                draft: false,
                assets: [
                  {
                    name: 'WebLove_0.2.0-beta.1_amd64.AppImage',
                    browser_download_url: 'https://example.com/WebLove_0.2.0-beta.1_amd64.AppImage'
                  }
                ]
              },
              {
                tag_name: 'v0.1.2',
                name: 'WebLove 0.1.2',
                prerelease: false,
                draft: false,
                assets: [
                  {
                    name: 'WebLove_0.1.2_amd64.AppImage',
                    browser_download_url: 'https://example.com/WebLove_0.1.2_amd64.AppImage'
                  },
                  {
                    name: 'WebLove-x86_64.flatpak',
                    browser_download_url: 'https://example.com/WebLove-x86_64.flatpak'
                  }
                ]
              }
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
        )
      );

      // SAFETY: jsdom window is extended in tests to stub __TAURI_INTERNALS__.
      (window as MockTauriWindow).__TAURI_INTERNALS__ = {
        invoke: async (cmd) => {
          if (cmd === 'get_app_version') return '0.1.1' as unknown as ChannelResponse;
          throw new Error('Could not fetch a valid release JSON from the remote: 404');
        }
      };

      const res = await checkForAppUpdate(true);
      expect(res.available).toBe(true);
      expect(res.channel).toBe('stable');
      expect(res.hasStableRelease).toBe(true);
      expect(res.stableUpdate?.version).toBe('0.1.2');
      expect(res.stableUpdate?.appImageUrl).toBe('https://example.com/WebLove_0.1.2_amd64.AppImage');
      expect(res.stableUpdate?.flatpakUrl).toBe('https://example.com/WebLove-x86_64.flatpak');
      expect(res.betaUpdate?.version).toBe('0.2.0-beta.1');
    });
  });
});
