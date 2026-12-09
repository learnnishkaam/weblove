<script lang="ts">
  import { onMount } from 'svelte';
  import {
    Keyboard,
    X,
    Download,
    Upload,
    Trash2,
    RefreshCw,
    Volume2,
    VolumeX,
    Settings,
    Sliders,
    Database,
    Map,
    LayoutGrid,
    Terminal
  } from '@lucide/svelte';
  import {
    getSoundVolume,
    isSoundEnabled,
    playSound,
    setSoundEnabled,
    setSoundVolume
  } from '../../lib/sound';
  import { exportProgress, importProgress, resetAllProgress, type HomeViewMode } from '../../lib/storage';
  import {
    isTauriDesktop,
    getAppVersion,
    checkForAppUpdate,
    installAppUpdate,
    dismissBetaVersion,
    type AppUpdateInfo
  } from '../../lib/updater';

  interface SettingsModalProps {
    isOpen?: boolean;
    onClose?: () => void;
    onOpenInspector?: () => void;
    availableUpdate?: AppUpdateInfo | null;
    betaDotDismissed?: boolean;
    onBetaUpdateSeen?: () => void;
    onUpdateChecked?: (res: AppUpdateInfo) => void;
    onProgressImported?: () => void;
    homeViewMode?: HomeViewMode;
    onHomeViewChange?: (mode: HomeViewMode) => void;
  }

  let {
    isOpen = false,
    onClose = () => {},
    onOpenInspector = () => {},
    availableUpdate = null,
    betaDotDismissed = false,
    onBetaUpdateSeen = () => {},
    onUpdateChecked = () => {},
    onProgressImported = () => {},
    homeViewMode = 'explorer',
    onHomeViewChange = () => {}
  }: SettingsModalProps = $props();

  let activeTab = $state<'general' | 'shortcuts' | 'backup' | 'updates'>('general');

  function handleOpenInspector() {
    playSound('tick');
    onClose();
    onOpenInspector();
  }

  function selectHomeViewMode(mode: HomeViewMode) {
    onHomeViewChange(mode);
    playSound('tick');
  }

  let updateState = $state<'idle' | 'checking' | 'available' | 'up-to-date' | 'installing' | 'error'>('idle');
  let updateInfo = $state<AppUpdateInfo | null>(null);
  let updateError = $state('');
  let appVersion = $state('0.1.1');

  onMount(() => {
    if (isTauriDesktop()) {
      getAppVersion().then((v) => {
        appVersion = v;
      });
    }
  });
  let soundEnabled = $state(isSoundEnabled());
  let soundVolume = $state(Math.round(getSoundVolume() * 100));
  let backupStatus = $state<{ type: 'idle' | 'success' | 'error'; message: string }>({ type: 'idle', message: '' });
  let confirmReset = $state(false);
  let importInputEl: HTMLInputElement | undefined = $state();

  function handleResetProgress() {
    resetAllProgress();
    confirmReset = false;
    backupStatus = { type: 'success', message: 'All progress and drafts cleared.' };
    playSound('tick');
    onProgressImported();
  }

  function handleExportProgress() {
    const json = exportProgress();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `weblove-progress-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    playSound('pop');
    backupStatus = { type: 'success', message: 'Progress exported as JSON.' };
  }

  async function handleImportFile(e: Event) {
    const input = e.currentTarget;

    if (!(input instanceof HTMLInputElement)) return;

    const file = input.files?.[0];

    if (!file) return;

    try {
      const text = await file.text();
      const ok = importProgress(text);

      if (ok) {
        playSound('success');
        backupStatus = { type: 'success', message: 'Progress imported successfully.' };
        onProgressImported();
      } else {
        playSound('error');
        backupStatus = { type: 'error', message: 'Invalid progress backup file.' };
      }
    } catch {
      playSound('error');
      backupStatus = { type: 'error', message: 'Failed to read backup file.' };
    } finally {
      input.value = '';
    }
  }

  function toggleSoundEffects() {
    const next = !soundEnabled;
    soundEnabled = next;
    setSoundEnabled(next);

    if (next) {
      playSound('pop');
    }
  }

  function handleVolumeInput(e: Event) {
    const input = e.currentTarget;
    if (!(input instanceof HTMLInputElement)) return;

    const pct = Math.min(100, Math.max(0, Number(input.value) || 0));
    soundVolume = pct;
    setSoundVolume(pct / 100);
  }

  function handleVolumeCommit() {
    if (soundEnabled && soundVolume > 0) {
      playSound('tick');
    }
  }

  $effect(() => {
    if (availableUpdate?.available) {
      updateInfo = availableUpdate;
      updateState = 'available';
    }
  });

  function markBetaUpdateSeenIfPresent(info: AppUpdateInfo | null) {
    const betaVer = info?.betaUpdate?.version;
    if (betaVer) {
      dismissBetaVersion(betaVer);
      onBetaUpdateSeen();
    }
  }

  $effect(() => {
    if (isOpen && activeTab === 'updates') {
      markBetaUpdateSeenIfPresent(updateInfo ?? availableUpdate);
    }
  });

  async function handleCheckUpdate() {
    updateState = 'checking';
    updateError = '';

    try {
      const res = await checkForAppUpdate(true);
      updateInfo = res;
      onUpdateChecked(res);

      if (res.available) {
        updateState = 'available';
        markBetaUpdateSeenIfPresent(res);
      } else {
        updateState = 'up-to-date';
      }
    } catch (e) {
      updateState = 'error';
      updateError = e instanceof Error ? e.message : 'Unable to check for updates';
    }
  }

  async function handleInstallUpdate(channel?: 'stable' | 'beta') {
    const targetChannel = channel ?? updateInfo?.channel;

    if (!targetChannel) return;

    const releaseSummary =
      targetChannel === 'beta' ? updateInfo?.betaUpdate : updateInfo?.stableUpdate;
    updateState = 'installing';

    try {
      await installAppUpdate(targetChannel, releaseSummary);
    } catch (e) {
      updateState = 'error';
      updateError = e instanceof Error ? e.message : 'Update installation failed';
    }
  }

  function handleWaitForStable() {
    if (updateInfo?.version) {
      dismissBetaVersion(updateInfo.version);
    }

    updateState = 'up-to-date';
    updateInfo = null;
  }

  const STUDIO_SHORTCUTS = [
    { keys: ['Ctrl', 'Enter'], desc: 'Run tests & verify solution (Mac: ⌘ + Enter)' },
    { keys: ['Shift', 'Enter'], desc: 'Quick update live preview sandbox' },
    { keys: ['Alt', 'H'], desc: 'Toggle solution hint' },
    { keys: ['Alt', 'W'], desc: 'Wrap selection (HTML tag or JS log / try-catch)' },
    { keys: ['Alt', '/'], desc: 'Toggle line comment' },
    { keys: ['Alt', '↑ / ↓'], desc: 'Move current line up or down' },
    { keys: ['Shift', 'Alt', '↓'], desc: 'Duplicate current line' },
    { keys: ['Tab', 'Shift+Tab'], desc: 'Indent / outdent selection' },
    { keys: ['Alt', '→'], desc: 'Next lesson in track' },
    { keys: ['Alt', '←'], desc: 'Previous lesson in track' },
    { keys: ['Ctrl', 'Shift', 'D'], desc: 'Toggle Curriculum Inspector' },
    { keys: ['Ctrl', 'Shift', 'U'], desc: 'Check for desktop app updates' },
    { keys: ['Esc'], desc: 'Close dialogs or solution modals' },
    { keys: ['?'], desc: 'Toggle keyboard shortcuts guide' },
  ];

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && isOpen) {
      onClose();
    }
  }

  onMount(() => {
    window.addEventListener('keydown', handleKeydown);

    return () => window.removeEventListener('keydown', handleKeydown);
  });
</script>

{#if isOpen}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    onclick={onClose}
    class="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
  >
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <div
      tabindex="-1"
      onclick={(e) => e.stopPropagation()}
      class="shortcuts-modal-panel w-full max-w-2xl h-[470px] max-h-[86vh] flex flex-col bg-white card-lingo rounded-3xl overflow-hidden shadow-2xl border-2 border-b-6 border-slate-300 outline-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-dialog-title"
    >
      <!-- Header -->
      <div class="shrink-0 flex items-center justify-between px-5 py-3.5 bg-[#F7DF1E] border-b-2 border-[#C9B50C]">
        <div class="flex items-center gap-2 font-black text-sm uppercase tracking-wider text-[#1c1917]" id="shortcuts-dialog-title">
          <Settings size={17} />
          <span>Settings</span>
        </div>
        <button
          type="button"
          data-sound="tick"
          onclick={onClose}
          class="w-7 h-7 rounded-full bg-white/80 hover:bg-white text-ink flex items-center justify-center border border-ink/20 cursor-pointer transition-colors"
          aria-label="Close settings dialog"
        >
          <X size={15} />
        </button>
      </div>

      <!-- Body: Left Tab Rail + Right Content -->
      <div class="flex-1 min-h-0 flex flex-col sm:flex-row overflow-hidden">
        <!-- Left Navigation Rail -->
        <nav
          aria-label="Settings sections"
          class="sm:w-44 shrink-0 bg-slate-50 border-b-2 sm:border-b-0 sm:border-r-2 border-slate-200 p-2.5 flex sm:flex-col gap-1.5 overflow-x-auto"
        >
          <button
            type="button"
            onclick={() => (activeTab = 'general')}
            class="flex items-center gap-2 px-3 py-2 rounded-2xl text-xs font-bold cursor-pointer transition-all shrink-0 {activeTab === 'general' ? 'bg-white text-ink border-2 border-b-4 border-slate-300 shadow-xs' : 'text-slate-600 hover:text-ink hover:bg-white/70 border-2 border-transparent'}"
          >
            <Sliders size={14} />
            <span>General</span>
          </button>
          <button
            type="button"
            onclick={() => (activeTab = 'shortcuts')}
            class="flex items-center gap-2 px-3 py-2 rounded-2xl text-xs font-bold cursor-pointer transition-all shrink-0 {activeTab === 'shortcuts' ? 'bg-white text-ink border-2 border-b-4 border-slate-300 shadow-xs' : 'text-slate-600 hover:text-ink hover:bg-white/70 border-2 border-transparent'}"
          >
            <Keyboard size={14} />
            <span>Shortcuts</span>
          </button>
          <button
            type="button"
            onclick={() => (activeTab = 'backup')}
            class="flex items-center gap-2 px-3 py-2 rounded-2xl text-xs font-bold cursor-pointer transition-all shrink-0 {activeTab === 'backup' ? 'bg-white text-ink border-2 border-b-4 border-slate-300 shadow-xs' : 'text-slate-600 hover:text-ink hover:bg-white/70 border-2 border-transparent'}"
          >
            <Database size={14} />
            <span>Backup</span>
          </button>
          {#if isTauriDesktop()}
            <button
              type="button"
              onclick={() => (activeTab = 'updates')}
              class="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl text-xs font-bold cursor-pointer transition-all shrink-0 {activeTab === 'updates' ? 'bg-white text-ink border-2 border-b-4 border-slate-300 shadow-xs' : 'text-slate-600 hover:text-ink hover:bg-white/70 border-2 border-transparent'}"
            >
              <span class="flex items-center gap-2">
                <RefreshCw size={14} />
                <span>Updates</span>
              </span>
              {#if updateInfo?.stableUpdate || availableUpdate?.stableUpdate || ((updateInfo?.betaUpdate || availableUpdate?.betaUpdate) && !betaDotDismissed)}
                <span class="w-2 h-2 rounded-full {updateInfo?.stableUpdate || availableUpdate?.stableUpdate ? 'bg-emerald-500' : 'bg-amber-500'}"></span>
              {/if}
            </button>
          {/if}
        </nav>

        <!-- Right Tab Panel -->
        <div class="flex-1 min-w-0 overflow-y-auto p-5 space-y-4">
          {#if activeTab === 'general'}
            <div>
              <h3 class="text-xs font-black uppercase tracking-wider text-slate-500 mb-2.5">Home Layout</h3>
              <div class="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onclick={() => selectHomeViewMode('explorer')}
                  class="p-3 rounded-2xl border-2 border-b-4 text-left cursor-pointer transition-all {homeViewMode === 'explorer' ? 'border-amber-400 bg-amber-50/70' : 'border-slate-200 bg-white hover:border-slate-300'}"
                >
                  <div class="flex items-center gap-1.5 text-xs font-black text-slate-800 mb-0.5">
                    <Map size={14} />
                    <span>Master Roadmap</span>
                  </div>
                  <p class="text-[11px] text-slate-500">Visual 13-level snake progression path</p>
                </button>
                <button
                  type="button"
                  onclick={() => selectHomeViewMode('levels')}
                  class="p-3 rounded-2xl border-2 border-b-4 text-left cursor-pointer transition-all {homeViewMode === 'levels' ? 'border-amber-400 bg-amber-50/70' : 'border-slate-200 bg-white hover:border-slate-300'}"
                >
                  <div class="flex items-center gap-1.5 text-xs font-black text-slate-800 mb-0.5">
                    <LayoutGrid size={14} />
                    <span>Level Cards</span>
                  </div>
                  <p class="text-[11px] text-slate-500">Compact grid of all 13 level cards</p>
                </button>
              </div>
            </div>

            <div class="pt-4 border-t-2 border-slate-100 space-y-3">
              <div class="flex items-center justify-between gap-3">
                <div class="text-xs">
                  <div class="font-bold text-slate-800">Sound Effects</div>
                  <div class="text-[11px] text-slate-500">Audio feedback for test results and navigation</div>
                </div>
                <button
                  type="button"
                  data-sound="none"
                  onclick={toggleSoundEffects}
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-b-3 {soundEnabled ? 'bg-emerald-100 border-emerald-300 text-emerald-800 hover:bg-emerald-200' : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'} text-xs font-bold cursor-pointer transition-colors shrink-0"
                >
                  {#if soundEnabled}
                    <Volume2 size={14} />
                    On
                  {:else}
                    <VolumeX size={14} />
                    Off
                  {/if}
                </button>
              </div>

              <div class="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 {soundEnabled ? '' : 'opacity-50'}">
                <label for="sound-volume-slider" class="text-[11px] font-bold text-slate-700 shrink-0">
                  Volume
                </label>
                <input
                  id="sound-volume-slider"
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={soundVolume}
                  disabled={!soundEnabled}
                  oninput={handleVolumeInput}
                  onchange={handleVolumeCommit}
                  class="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600 disabled:cursor-not-allowed"
                  aria-label="Sound effects volume"
                />
                <span class="text-[11px] font-mono font-bold text-slate-700 w-9 text-right shrink-0">
                  {soundVolume}%
                </span>
              </div>
            </div>

            <div class="pt-4 border-t-2 border-slate-100">
              <div class="flex items-center justify-between gap-3">
                <div class="text-xs">
                  <div class="font-bold text-slate-800">Curriculum Inspector</div>
                  <div class="text-[11px] text-slate-500">Audit lessons, SVGs, hints, and solutions (Ctrl+Shift+D)</div>
                </div>
                <button
                  type="button"
                  data-sound="none"
                  onclick={handleOpenInspector}
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-b-3 bg-indigo-50 border-indigo-300 text-indigo-800 hover:bg-indigo-100 text-xs font-bold cursor-pointer transition-colors shrink-0"
                >
                  <Terminal size={14} />
                  <span>Open Inspector</span>
                </button>
              </div>
            </div>
          {:else if activeTab === 'shortcuts'}
            <div class="space-y-2 divide-y divide-slate-100 text-xs">
              {#each STUDIO_SHORTCUTS as item, idx (idx)}
                <div class="flex items-center justify-between pt-2 first:pt-0">
                  <span class="text-slate-700 font-bold">{item.desc}</span>
                  <div class="flex items-center gap-1.5 shrink-0 ml-3">
                    {#each item.keys as k}
                      <kbd class="kbd-lingo text-[11px]">{k}</kbd>
                    {/each}
                  </div>
                </div>
              {/each}
            </div>
          {:else if activeTab === 'backup'}
            <div class="space-y-3">
              <div class="min-w-0">
                <div class="text-xs font-bold text-ink">Progress &amp; Backup</div>
                {#if backupStatus.type === 'success'}
                  <div class="text-[11px] text-emerald-700 font-semibold">{backupStatus.message}</div>
                {:else if backupStatus.type === 'error'}
                  <div class="text-[11px] text-red-600 font-semibold">{backupStatus.message}</div>
                {:else}
                  <div class="text-[11px] text-ink-muted">Export, restore, or reset completed lessons, playground projects &amp; drafts</div>
                {/if}
              </div>

              <input
                bind:this={importInputEl}
                type="file"
                accept=".json,application/json"
                onchange={handleImportFile}
                class="hidden"
              />

              {#if confirmReset}
                <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-red-50 border-2 border-red-300">
                  <span class="text-xs font-bold text-red-800">Erase all saved progress?</span>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      data-sound="tick"
                      onclick={() => (confirmReset = false)}
                      class="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      data-sound="none"
                      onclick={handleResetProgress}
                      class="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer transition-colors"
                    >
                      Yes, Reset
                    </button>
                  </div>
                </div>
              {:else}
                <div class="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onclick={() => importInputEl?.click()}
                    class="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border-2 border-b-4 border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                  >
                    <Upload size={13} />
                    Import
                  </button>
                  <button
                    type="button"
                    onclick={handleExportProgress}
                    class="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border-2 border-b-4 border-indigo-800 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    <Download size={13} />
                    Export
                  </button>
                  <button
                    type="button"
                    onclick={() => (confirmReset = true)}
                    class="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-red-50 border-2 border-b-4 border-red-200 text-red-700 text-xs font-bold cursor-pointer transition-colors"
                  >
                    <Trash2 size={13} />
                    Reset
                  </button>
                </div>
              {/if}
            </div>
          {:else if activeTab === 'updates' && isTauriDesktop()}
            <div class="space-y-3">
              <div class="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 border-2 border-slate-200">
                <div class="text-xs min-w-0">
                  <div class="font-bold text-slate-800">Desktop Updates (v{appVersion})</div>
                  {#if updateState === 'available' && updateInfo}
                    <div class="text-[11px] {updateInfo.channel === 'beta' ? 'text-amber-700' : 'text-emerald-700'} font-semibold">
                      {#if updateInfo.stableUpdate && updateInfo.betaUpdate}
                        Stable {updateInfo.stableUpdate.version} &amp; Beta {updateInfo.betaUpdate.version} available
                      {:else if updateInfo.channel === 'beta'}
                        {updateInfo.hasStableRelease
                          ? `Beta ${updateInfo.version} available — install beta or wait for stable?`
                          : `Beta ${updateInfo.version} is available — progress stays saved`}
                      {:else}
                        Stable {updateInfo.version} is ready — progress stays saved
                      {/if}
                    </div>
                  {:else if updateState === 'up-to-date'}
                    <div class="text-[11px] text-ink-muted">
                      {appVersion.toLowerCase().includes('-beta')
                        ? 'You are on the latest beta release'
                        : 'You are on the latest stable release'}
                    </div>
                  {:else if updateState === 'error'}
                    <div class="text-[11px] text-red-600" title={updateError}>{updateError}</div>
                  {:else}
                    <div class="text-[11px] text-ink-muted">Updates keep your progress, logo &amp; shortcuts</div>
                  {/if}
                </div>

                {#if updateState === 'available' && updateInfo}
                  <div class="flex items-center gap-1.5 shrink-0">
                    {#if updateInfo.stableUpdate && updateInfo.betaUpdate}
                      <button
                        type="button"
                        onclick={() => handleInstallUpdate('stable')}
                        class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition-colors"
                      >
                        <Download size={12} />
                        Stable
                      </button>
                      <button
                        type="button"
                        onclick={() => handleInstallUpdate('beta')}
                        class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer transition-colors"
                      >
                        <Download size={12} />
                        Beta
                      </button>
                    {:else}
                      {#if updateInfo.channel === 'beta' && updateInfo.hasStableRelease}
                        <button
                          type="button"
                          onclick={handleWaitForStable}
                          class="px-2.5 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                        >
                          Wait for Stable
                        </button>
                      {/if}
                      <button
                        type="button"
                        onclick={() => handleInstallUpdate()}
                        class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl {updateInfo.channel === 'beta' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-600 hover:bg-emerald-700'} text-white text-xs font-bold cursor-pointer transition-colors"
                      >
                        <Download size={13} />
                        {updateInfo.channel === 'beta' ? 'Install Beta' : 'Update & Restart'}
                      </button>
                    {/if}
                  </div>
                {:else}
                  <button
                    type="button"
                    disabled={updateState === 'checking' || updateState === 'installing'}
                    onclick={handleCheckUpdate}
                    class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-b-4 border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-700 text-xs font-bold cursor-pointer transition-colors shrink-0"
                  >
                    <RefreshCw size={13} class={updateState === 'checking' || updateState === 'installing' ? 'animate-spin' : ''} />
                    {updateState === 'installing' ? 'Installing...' : updateState === 'checking' ? 'Checking...' : 'Check Updates'}
                  </button>
                {/if}
              </div>
            </div>
          {/if}
        </div>
      </div>

      <!-- Footer -->
      <div class="shrink-0 px-5 py-3 bg-slate-50 border-t-2 border-slate-100 flex items-center justify-between">
        <span class="text-xs text-slate-500 font-medium">
          Press <kbd class="kbd-lingo text-[11px]">?</kbd> to toggle
        </span>
        <button
          type="button"
          onclick={onClose}
          class="btn-lingo-neutral text-xs py-1.5 px-4"
        >
          Got It
        </button>
      </div>
    </div>
  </div>
{/if}
