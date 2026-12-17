import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, afterEach, vi } from 'vitest';
import {
  CURRENT_WEB_VERSION,
  checkForAppUpdate,
  findFlatpakAsset,
  formatBytes,
  installAppUpdate,
  isNewerStableVersion,
  parseStableSemver
} from '../src/lib/updater';

const ROOT_DIR = path.resolve(__dirname, '..');

type MockInvokeArgs = Record<string, string | number | boolean | null | undefined>;

interface MockTauriWindow extends Window {
  __TAURI_INTERNALS__?: {
    invoke: (cmd: string, args?: MockInvokeArgs) => Promise<string | boolean | number | null | void>;
  };
}

describe('Release Workflow, Flatpak Bundle & Stable Desktop Updater', () => {
  describe('CI, Tauri Config & Installer Sanity Checks', () => {
    const workflowPath = path.join(ROOT_DIR, '.github', 'workflows', 'ci-and-release.yml');
    const tauriConfPath = path.join(ROOT_DIR, 'src-tauri', 'tauri.conf.json');
    const cargoTomlPath = path.join(ROOT_DIR, 'src-tauri', 'Cargo.toml');
    const capabilitiesPath = path.join(ROOT_DIR, 'src-tauri', 'capabilities', 'default.json');
    const rustLibPath = path.join(ROOT_DIR, 'src-tauri', 'src', 'lib.rs');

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

    it('configures stable Linux Flatpak (GNOME 51) release and GitHub Pages deploy without AppImage, NSIS, or beta channel', () => {
      const yml = fs.readFileSync(workflowPath, 'utf8');
      const manifest = fs.readFileSync(path.join(ROOT_DIR, 'flatpak', 'com.weblove.studio.yml'), 'utf8');
      const buildScript = fs.readFileSync(path.join(ROOT_DIR, 'flatpak', 'build-flatpak.sh'), 'utf8');
      const testLocalScript = fs.readFileSync(path.join(ROOT_DIR, 'flatpak', 'test-local.sh'), 'utf8');

      expect(yml).toContain('release-flatpak:');
      expect(yml).toContain('org.gnome.Platform//51 org.gnome.Sdk//51');
      expect(yml).toContain('bash flatpak/build-flatpak.sh');
      expect(yml).toContain('flatpak/dist/*.flatpak');
      expect(yml).toContain('uses: softprops/action-gh-release@v2');
      expect(yml).toContain('prerelease: false');
      expect(yml).not.toContain('bundles: appimage');
      expect(yml).not.toContain('bundles: nsis');
      expect(yml).not.toContain('beta');
      expect(yml).toContain('deploy-pages:');
      expect(yml).toContain('VITE_BASE_PATH: /weblove/');
      expect(yml).toContain('uses: actions/deploy-pages@v4');

      expect(manifest).toContain("runtime-version: '51'");
      expect(buildScript).toContain('OUT_BUNDLE="$DIST_DIR/WebLove-${ARCH}.flatpak"');
      expect(testLocalScript).toContain('FLATPAK_USER_DIR="$TMP_FP"');
    });

    it('removes AppImage, NSIS, exe, and tauri-plugin-updater from Rust and Tauri config', () => {
      const confRaw = fs.readFileSync(tauriConfPath, 'utf8');
      const cargoToml = fs.readFileSync(cargoTomlPath, 'utf8');
      const capabilities = fs.readFileSync(capabilitiesPath, 'utf8');
      const rustLib = fs.readFileSync(rustLibPath, 'utf8');

      // SAFETY: tauri.conf.json conforms to the Tauri 2 config schema.
      const conf = JSON.parse(confRaw) as {
        bundle: { active: boolean; targets: string[] };
        plugins?: Record<string, Record<string, string | boolean | number>>;
      };

      expect(conf.bundle.active).toBe(false);
      expect(conf.bundle.targets).toEqual([]);
      expect(conf.plugins).toBeUndefined();

      expect(cargoToml).not.toContain('tauri-plugin-updater');
      expect(cargoToml).not.toContain('tauri-plugin-process');
      expect(capabilities).not.toContain('updater:default');

      expect(rustLib).toContain('install_flatpak_update');
      expect(rustLib).toContain('is_flatpak_env');
      expect(rustLib).not.toContain('AppImage');
      expect(rustLib).not.toContain('APPIMAGE');
      expect(rustLib).not.toContain('setup.exe');
      expect(rustLib).not.toContain('curl.exe');
      expect(rustLib).not.toContain('tauri_plugin_updater');
    });

    it('provides a Flatpak-only CLI installer and a lesson request issue template', () => {
      const installSh = fs.readFileSync(path.join(ROOT_DIR, 'install.sh'), 'utf8');

      const lessonTemplate = fs.readFileSync(
        path.join(ROOT_DIR, '.github', 'ISSUE_TEMPLATE', 'lesson_request.yml'),
        'utf8'
      );

      expect(installSh).toContain('APP_ID="com.weblove.studio"');
      expect(installSh).toContain('--user');
      expect(installSh).toContain('--system');
      expect(installSh).toContain('sudo flatpak "$@"');
      expect(installSh).not.toContain('.AppImage');
      expect(installSh).not.toContain('-setup.exe');
      expect(lessonTemplate).toContain('labels: ["curriculum"]');
    });

    it('keeps release version synchronized across package.json, Tauri, Cargo, updater, and Flatpak metainfo', () => {
      // SAFETY: package.json conforms to npm package manifest schema with a string version field.
      const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8')) as { version: string };
      // SAFETY: tauri.conf.json conforms to Tauri 2 config schema with a string version field.
      const tauriConf = JSON.parse(fs.readFileSync(tauriConfPath, 'utf8')) as { version: string };
      const cargoToml = fs.readFileSync(cargoTomlPath, 'utf8');
      const metainfo = fs.readFileSync(path.join(ROOT_DIR, 'flatpak', 'com.weblove.studio.metainfo.xml'), 'utf8');

      expect(pkg.version).toBe('0.2.1');
      expect(tauriConf.version).toBe(pkg.version);
      expect(CURRENT_WEB_VERSION).toBe(pkg.version);
      expect(cargoToml).toContain(`version = "${pkg.version}"`);
      expect(metainfo).toContain(`<release version="${pkg.version}"`);
    });
  });

  describe('Stable-Only Flatpak Updater Logic', () => {
    afterEach(() => {
      // SAFETY: jsdom window is extended in tests to stub __TAURI_INTERNALS__.
      delete (window as MockTauriWindow).__TAURI_INTERNALS__;
      vi.unstubAllGlobals();
    });

    it('parses strictly stable semver and ignores beta/prerelease versions', () => {
      expect(parseStableSemver('v1.2.3')).toEqual([1, 2, 3]);
      expect(parseStableSemver('0.1.2-beta.1')).toBeNull();
      expect(parseStableSemver('1.0.0-rc.1')).toBeNull();

      expect(isNewerStableVersion('0.1.2', '0.1.1')).toBe(true);
      expect(isNewerStableVersion('0.1.1', '0.1.1')).toBe(false);
      expect(isNewerStableVersion('0.1.2-beta.1', '0.1.1')).toBe(false);
      expect(isNewerStableVersion('0.1.2', '0.1.2-beta.1')).toBe(true);
      expect(formatBytes(1536)).toBe('1.5 KB');
      expect(formatBytes(10 * 1024 * 1024)).toBe('10.0 MB');
    });

    it('selects only official .flatpak bundles and ignores .asc signatures or external URLs', () => {
      const asset = findFlatpakAsset([
        {
          name: 'WebLove-x86_64.flatpak.asc',
          browser_download_url: 'https://github.com/learnnishkaam/weblove/releases/download/v0.2.1/WebLove-x86_64.flatpak.asc',
          size: 800
        },
        {
          name: 'WebLove-x86_64.flatpak',
          browser_download_url: 'https://evil.example.com/WebLove-x86_64.flatpak',
          size: 99999
        },
        {
          name: 'WebLove-x86_64.flatpak',
          browser_download_url: 'https://github.com/learnnishkaam/weblove/releases/download/v0.2.1/WebLove-x86_64.flatpak',
          size: 32500000
        }
      ]);

      expect(asset).toEqual({
        url: 'https://github.com/learnnishkaam/weblove/releases/download/v0.2.1/WebLove-x86_64.flatpak',
        size: 32500000
      });
    });

    it('detects a newer stable GitHub Release with a Flatpak bundle', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () =>
          new Response(
            JSON.stringify({
              tag_name: 'v0.2.1',
              name: 'WebLove v0.2.1',
              body: 'Stable release notes',
              html_url: 'https://github.com/learnnishkaam/weblove/releases/tag/v0.2.1',
              draft: false,
              prerelease: false,
              assets: [
                {
                  name: 'WebLove-x86_64.flatpak',
                  browser_download_url:
                    'https://github.com/learnnishkaam/weblove/releases/download/v0.2.1/WebLove-x86_64.flatpak',
                  size: 34000000
                }
              ]
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
        )
      );

      const invoke = vi.fn(async (cmd: string) => {
        if (cmd === 'get_app_version') return '0.2.0';

        return null;
      });

      // SAFETY: jsdom window is extended in tests to stub __TAURI_INTERNALS__.
      (window as MockTauriWindow).__TAURI_INTERNALS__ = { invoke };

      const res = await checkForAppUpdate();

      expect(res).toEqual({
        available: true,
        currentVersion: '0.2.0',
        version: '0.2.1',
        body: 'Stable release notes',
        releaseUrl: 'https://github.com/learnnishkaam/weblove/releases/tag/v0.2.1',
        flatpakUrl:
          'https://github.com/learnnishkaam/weblove/releases/download/v0.2.1/WebLove-x86_64.flatpak',
        flatpakSize: 34000000
      });

      await installAppUpdate(res);
      expect(invoke).toHaveBeenCalledWith('install_flatpak_update', {
        url: res.flatpakUrl,
        expectedSize: 34000000
      });
    });

    it('ignores prerelease/beta releases even if returned by the API', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () =>
          new Response(
            JSON.stringify({
              tag_name: 'v0.2.1-beta.1',
              draft: false,
              prerelease: true,
              assets: [
                {
                  name: 'WebLove-x86_64.flatpak',
                  browser_download_url:
                    'https://github.com/learnnishkaam/weblove/releases/download/beta/WebLove-x86_64.flatpak',
                  size: 34000000
                }
              ]
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
        )
      );

      // SAFETY: jsdom window is extended in tests to stub __TAURI_INTERNALS__.
      (window as MockTauriWindow).__TAURI_INTERNALS__ = {
        invoke: async (cmd) => (cmd === 'get_app_version' ? '0.1.1' : null)
      };

      const res = await checkForAppUpdate();
      expect(res.available).toBe(false);
    });

    it('returns available: false when running in a standard web browser', async () => {
      const res = await checkForAppUpdate();
      expect(res.available).toBe(false);
    });
  });
});
