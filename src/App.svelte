<script lang="ts">
  import { onMount } from 'svelte';
  import LevelsDashboard from './features/curriculum/LevelsDashboard.svelte';
  import LevelTracksView from './features/curriculum/LevelTracksView.svelte';
  import StudioLayout from './features/studio/StudioLayout.svelte';
  import CurriculumExplorer from './features/curriculum/CurriculumExplorer.svelte';
  import SettingsModal from './components/common/SettingsModal.svelte';
  import LessonSearchModal from './components/common/LessonSearchModal.svelte';
  import WindowControls from './components/common/WindowControls.svelte';
  import { getCompletedCount, getHomeViewMode, setHomeViewMode, type HomeViewMode } from './lib/storage';
  import { getTrackLocation } from './lib/curriculum';
  import { installButtonSoundListener } from './lib/sound';
  import {
    isTauriDesktop,
    openExternalUrl,
    checkForAppUpdate,
    installAppUpdate,
    listenToUpdateProgress,
    formatBytes,
    type AppUpdateInfo,
    type UpdateProgress
  } from './lib/updater';
  import { CheckCircle2, Map, LayoutGrid, Settings, Search, Code2 } from '@lucide/svelte';

  type ViewState = 'explorer' | 'levels' | 'tracks' | 'studio' | 'playground';

  type StudioOriginView = 'explorer' | 'levels' | 'tracks' | 'playground';

  const savedHomeMode: HomeViewMode = getHomeViewMode();

  let homeViewMode = $state<HomeViewMode>(savedHomeMode);
  let currentView: ViewState = $state(savedHomeMode);
  let studioReturnView: StudioOriginView = $state(savedHomeMode);
  let activeLevelId: string = $state('level_1_html_craftsperson');
  let activeTrackId: string = $state('');
  let activeLessonId: string = $state('');
  let isDevInspectorOpen: boolean = $state(false);
  let isSettingsOpen: boolean = $state(false);
  let isSearchOpen: boolean = $state(false);
  let pendingUpdate = $state<AppUpdateInfo | null>(null);
  let showUpdatePrompt = $state(false);
  let isInstallingUpdate = $state(false);
  let updateProgress = $state<UpdateProgress | null>(null);
  let updateInstallError = $state('');

  const hasSettingsUpdateDot = $derived(
    Boolean(pendingUpdate?.available && !isInstallingUpdate)
  );

  async function handleInstallUpdate(targetUpdate?: AppUpdateInfo | null) {
    const updateToInstall = targetUpdate ?? pendingUpdate;

    if (!updateToInstall?.available || isInstallingUpdate) return;

    isInstallingUpdate = true;
    updateInstallError = '';
    updateProgress = {
      stage: 'downloading',
      percent: 0,
      downloaded: 0,
      total: updateToInstall.flatpakSize ?? null
    };

    const unlisten = await listenToUpdateProgress((progress) => {
      updateProgress = progress;
    });

    try {
      await installAppUpdate(updateToInstall);
      pendingUpdate = null;
      showUpdatePrompt = false;
    } catch (err) {
      updateInstallError = err instanceof Error ? err.message : String(err);
    } finally {
      unlisten();
      isInstallingUpdate = false;
    }
  }

  let completedCount = $state(0);
  let progressVersion = $state(0);

  function refreshCompleted() {
    completedCount = getCompletedCount();
    progressVersion++;
  }

  const tracksBackLabel = $derived(
    homeViewMode === 'levels' ? 'Back to Level Cards' : 'Back to Roadmap'
  );

  const studioBackLabel = $derived.by(() => {
    switch (studioReturnView) {
      case 'tracks':
        return 'Back to Track Overview';
      case 'levels':
        return 'Back to Level Cards';
      case 'playground':
        return 'Back to Playground';
      default:
        return 'Back to Roadmap';
    }
  });

  function handleSelectLevel(levelId: string) {
    activeLevelId = levelId;
    activeTrackId = '';
    currentView = 'tracks';
  }

  function handleSelectLesson(trackId: string, lessonId: string) {
    if (currentView !== 'studio') {
      studioReturnView = currentView;
    }

    activeTrackId = trackId;
    activeLessonId = lessonId;
    const loc = getTrackLocation(trackId);

    if (loc?.levelId) {
      activeLevelId = loc.levelId;
    }

    currentView = 'studio';
  }

  function handleBackFromTracks() {
    currentView = homeViewMode;
    refreshCompleted();
  }

  function syncActiveLevelFromTrack() {
    if (!activeTrackId) return;

    const loc = getTrackLocation(activeTrackId);

    if (loc?.levelId) {
      activeLevelId = loc.levelId;
    }
  }

  function handleBackFromStudio() {
    if (studioReturnView === 'tracks') {
      syncActiveLevelFromTrack();
    }

    currentView = studioReturnView;
    refreshCompleted();
  }

  function handleOpenTrackOverviewFromStudio() {
    syncActiveLevelFromTrack();
    currentView = 'tracks';
    refreshCompleted();
  }

  function handleExternalLink(event: MouseEvent, url: string) {
    if (!isTauriDesktop()) return;

    event.preventDefault();
    void openExternalUrl(url);
  }

  onMount(() => {
    const uninstallButtonSounds = installButtonSoundListener();
    document.documentElement.classList.remove('dark');
    document.documentElement.removeAttribute('data-theme');
    document.body.classList.remove('dark');
    document.body.removeAttribute('data-theme');
    refreshCompleted();

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // Ctrl+Shift+D or Cmd+Shift+D toggles Curriculum Inspector
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'D' || e.key === 'd')) {
        e.preventDefault();
        isDevInspectorOpen = !isDevInspectorOpen;
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'U' || e.key === 'u')) {
        e.preventDefault();
        isSettingsOpen = true;
      } else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        isSearchOpen = !isSearchOpen;
      }
    };

    if (isTauriDesktop()) {
      checkForAppUpdate()
        .then((res) => {
          if (res.available) {
            pendingUpdate = res;
            showUpdatePrompt = true;
          }
        })
        .catch(() => {});
    }

    window.addEventListener('keydown', handleGlobalKeyDown);

    return () => {
      uninstallButtonSounds();
      window.removeEventListener('keydown', handleGlobalKeyDown);
    };
  });
</script>

<div class="h-screen bg-canvas text-ink flex flex-col font-sans overflow-hidden">
  {#if currentView !== 'studio'}
    <!-- Global Header -->
    <header
      data-tauri-drag-region
      class="h-16 bg-surface border-b-2 border-slate-200 px-4 sm:px-8 flex items-center justify-between shrink-0 transition-colors duration-200"
    >
      <div class="flex items-center gap-6">
        <!-- Brand Logo -->
        <button
          type="button"
          onclick={() => (currentView = homeViewMode)}
          class="flex items-center gap-2.5 text-left cursor-pointer group"
        >
          <img
            src={`${import.meta.env.BASE_URL}logo.svg`}
            alt="WebLove"
            class="w-9 h-9 rounded-xl shadow-xs transition-transform group-hover:scale-105"
          />
          <div>
            <h1 class="text-lg font-black font-display text-ink tracking-tight leading-none group-hover:text-tech-html transition-colors">
              WebLove
            </h1>
          </div>
        </button>

        <!-- View Switcher (Visible on explorer, levels, and playground views) -->
        {#if currentView === 'explorer' || currentView === 'levels' || currentView === 'playground'}
          <nav class="hidden md:flex items-center gap-1.5 p-1 bg-slate-100 rounded-2xl border-2 border-slate-200">
            <button
              type="button"
              onclick={() => (currentView = homeViewMode)}
              class={`px-3 py-1 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all ${
                currentView === 'explorer' || currentView === 'levels'
                  ? 'bg-white text-ink border-2 border-b-4 border-slate-300 shadow-xs'
                  : 'text-slate-600 hover:text-ink'
              }`}
            >
              {#if homeViewMode === 'levels'}
                <LayoutGrid size={14} />
                <span>Level Cards</span>
              {:else}
                <Map size={14} />
                <span>Master Roadmap</span>
              {/if}
            </button>
            <button
              type="button"
              onclick={() => (currentView = 'playground')}
              class={`px-3 py-1 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all ${
                currentView === 'playground'
                  ? 'bg-white text-ink border-2 border-b-4 border-slate-300 shadow-xs'
                  : 'text-slate-600 hover:text-ink'
              }`}
            >
              <Code2 size={14} />
              <span>Playground</span>
            </button>
          </nav>
        {/if}
      </div>

      <!-- Right Header Actions -->
      <div class="flex items-center gap-3">
        <!-- Quick Search Button (Ctrl+K) -->
        <button
          type="button"
          onclick={() => (isSearchOpen = true)}
          class="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 border-2 border-slate-200 text-xs font-mono font-bold text-slate-700 transition-all cursor-pointer"
          title="Quick Jump to Lesson (Ctrl+K)"
        >
          <Search size={14} />
          <span class="hidden sm:inline">Search</span>
          <kbd class="hidden md:inline text-[10px] text-slate-400 font-sans ml-0.5">Ctrl+K</kbd>
        </button>

        <!-- Settings / Shortcuts Button -->
        <button
          type="button"
          onclick={() => (isSettingsOpen = true)}
          class="relative flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 border-2 border-slate-200 text-xs font-mono font-bold text-slate-700 transition-all cursor-pointer"
          title="Settings &amp; Keyboard Shortcuts"
        >
          <Settings size={14} />
          <span class="hidden sm:inline">Settings</span>
          {#if hasSettingsUpdateDot}
            <span
              class="w-2 h-2 rounded-full bg-amber-500"
              title="Stable update available"
            ></span>
          {/if}
        </button>

        <!-- Progress badge -->
        <div class="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border-2 border-emerald-300 text-xs font-mono font-bold text-emerald-800">
          <CheckCircle2 size={14} class="text-emerald-600" />
          <span>{completedCount} solved</span>
        </div>

        <!-- GitHub Logo Button -->
        <a
          href="https://github.com/learnnishkaam/weblove"
          target="_blank"
          rel="noopener noreferrer"
          onclick={(e) => handleExternalLink(e, 'https://github.com/learnnishkaam/weblove')}
          class="group w-8 h-8 flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 border-2 border-slate-200 text-slate-800 transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:shadow-xs active:translate-y-0.5 active:scale-95 cursor-pointer"
          title="GitHub (learnnishkaam/weblove)"
          aria-label="GitHub"
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="currentColor"
            aria-hidden="true"
            class="transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6"
          >
            <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
          </svg>
        </a>

        <!-- Buy Me a Coffee Logo Button -->
        <a
          href="https://buymeacoffee.com/haydermuhib"
          target="_blank"
          rel="noopener noreferrer"
          onclick={(e) => handleExternalLink(e, 'https://buymeacoffee.com/haydermuhib')}
          class="group w-8 h-8 flex items-center justify-center rounded-xl bg-[#FFDD00] hover:bg-[#f5d300] border-2 border-[#d4b600] text-[#1c1917] transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:shadow-xs active:translate-y-0.5 active:scale-95 cursor-pointer"
          title="Buy Me a Coffee (@haydermuhib)"
          aria-label="Buy Me a Coffee"
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="currentColor"
            aria-hidden="true"
            class="transition-transform duration-200 group-hover:scale-110 group-hover:rotate-6"
          >
            <path d="M20.216 6.415l-.132-.666c-.119-.598-.388-1.163-1.001-1.379-.197-.069-.42-.098-.57-.241-.152-.143-.196-.366-.231-.572-.065-.378-.125-.756-.192-1.133-.057-.325-.102-.69-.25-.987-.195-.4-.597-.634-.996-.788a5.723 5.723 0 00-.626-.194c-1-.263-2.05-.36-3.077-.416a25.834 25.834 0 00-3.7.062c-.915.083-1.88.184-2.75.5-.318.116-.646.256-.888.501-.297.302-.393.77-.177 1.146.154.267.415.456.692.58.36.162.737.284 1.123.366 1.075.238 2.189.331 3.287.37 1.218.05 2.437.01 3.65-.118.299-.033.598-.073.896-.119.354-.054.577-.37.456-.716-.088-.252-.348-.409-.618-.366-.788.126-1.584.2-2.382.228-.76.027-1.523.01-2.28-.062-.454-.043-.908-.108-1.356-.2-.21-.043-.425-.093-.614-.195-.102-.054-.21-.136-.232-.257-.025-.135.098-.24.212-.295.442-.213.95-.296 1.434-.358a22.028 22.028 0 014.66-.07c.823.063 1.653.165 2.444.413.173.054.345.125.49.24.132.104.228.248.268.412.044.185.072.374.104.562l.148.878H5.052c-.576 0-1.08.435-1.158 1.006l-.155 1.135a1.15 1.15 0 001.14 1.307h.527l.872 9.485a3.01 3.01 0 003 2.742h5.444a3.01 3.01 0 003-2.742l.872-9.485h.527a1.15 1.15 0 001.14-1.307l-.045-.328zM16.48 19.37a1.505 1.505 0 01-1.5 1.37H9.536a1.505 1.505 0 01-1.5-1.37l-.824-8.953h10.092l-.824 8.953zm2.192-10.453H5.844l.078-.57h12.672l.078.57z" />
          </svg>
        </a>

        <WindowControls />
      </div>
    </header>
  {/if}

  <!-- Active View Body -->
  <div class="flex-1 min-h-0 overflow-hidden">
    {#if currentView === 'explorer'}
      <CurriculumExplorer
        {progressVersion}
        onSelectLevel={handleSelectLevel}
        onSelectLesson={handleSelectLesson}
      />
    {:else if currentView === 'levels'}
      <div class="h-full overflow-y-auto scrollbar-themed">
        <LevelsDashboard onSelectLevel={handleSelectLevel} onSelectLesson={handleSelectLesson} />
      </div>
    {:else if currentView === 'tracks'}
      <LevelTracksView
        levelId={activeLevelId}
        currentTrackId={activeTrackId}
        {progressVersion}
        backLabel={tracksBackLabel}
        onBack={handleBackFromTracks}
        onSelectLesson={handleSelectLesson}
      />
    {:else if currentView === 'playground'}
      {#await import('./features/playground/PlaygroundView.svelte') then { default: PlaygroundView }}
        <PlaygroundView />
      {/await}
    {:else if currentView === 'studio'}
      <StudioLayout
        trackId={activeTrackId}
        lessonId={activeLessonId}
        backTitle={studioBackLabel}
        onBack={handleBackFromStudio}
        onOpenTrackOverview={handleOpenTrackOverviewFromStudio}
        onOpenSettings={() => (isSettingsOpen = true)}
        onNavigateLesson={(tId: string, lId: string) => {
          activeTrackId = tId;
          activeLessonId = lId;
          const loc = getTrackLocation(tId);
          if (loc?.levelId) {
            activeLevelId = loc.levelId;
          }
        }}
      />
    {/if}
  </div>

  <!-- Curriculum & Exercise Inspector (lazy-loaded on demand) -->
  {#if isDevInspectorOpen}
    {#await import('./features/curriculum/CurriculumDevInspector.svelte') then { default: CurriculumDevInspector }}
      <CurriculumDevInspector
        isOpen={isDevInspectorOpen}
        onClose={() => (isDevInspectorOpen = false)}
        onSelectLesson={handleSelectLesson}
      />
    {/await}
  {/if}

  <!-- Settings & Shortcuts Modal -->
  <SettingsModal
    isOpen={isSettingsOpen}
    onClose={() => (isSettingsOpen = false)}
    onOpenInspector={() => {
      isSettingsOpen = false;
      isDevInspectorOpen = true;
    }}
    availableUpdate={pendingUpdate}
    isInstallingUpdate={isInstallingUpdate}
    updateProgress={updateProgress}
    updateInstallError={updateInstallError}
    onInstallUpdate={handleInstallUpdate}
    onUpdateChecked={(res) => {
      pendingUpdate = res.available ? res : null;
      updateInstallError = '';
    }}
    onProgressImported={refreshCompleted}
    homeViewMode={homeViewMode}
    onHomeViewChange={(mode) => {
      homeViewMode = mode;
      setHomeViewMode(mode);
      if (currentView === 'explorer' || currentView === 'levels') {
        currentView = mode;
      }
    }}
  />

  <!-- Lesson Search & Quick Jump (Ctrl+K) -->
  <LessonSearchModal
    isOpen={isSearchOpen}
    onClose={() => (isSearchOpen = false)}
    onSelectLesson={handleSelectLesson}
  />

  <!-- Stable Update Prompt (Linux Flatpak Desktop) -->
  {#if showUpdatePrompt && pendingUpdate?.available}
    <div class="fixed bottom-4 right-4 z-50 w-80 sm:w-96 bg-white border-2 border-b-4 border-slate-300 rounded-2xl p-4 shadow-xl">
      <div class="flex items-center justify-between gap-2 mb-1.5">
        <span class="text-xs font-black uppercase tracking-wider text-amber-700">
          Update Available
        </span>
        <span class="text-[11px] font-mono font-bold text-slate-500">v{pendingUpdate.version}</span>
      </div>

      {#if isInstallingUpdate}
        <div class="mt-2 mb-1">
          <div class="flex items-center justify-between text-xs font-bold text-slate-800 mb-1.5">
            <span>
              {#if updateProgress?.stage === 'restarting'}
                Restarting WebLove…
              {:else if updateProgress?.stage === 'installing'}
                Installing Flatpak update…
              {:else}
                Downloading update…
              {/if}
            </span>
            {#if updateProgress?.percent !== null && updateProgress?.percent !== undefined}
              <span class="font-mono tabular-nums">{updateProgress.percent}%</span>
            {/if}
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={updateProgress?.percent ?? undefined}
            aria-label="Update download and install progress"
            class="h-3 w-full rounded-full border-2 border-slate-300 bg-slate-100 overflow-hidden"
          >
            {#if updateProgress?.percent !== null && updateProgress?.percent !== undefined}
              <div
                class="h-full bg-emerald-500 transition-all duration-150"
                style="width: {updateProgress.percent}%"
              ></div>
            {:else}
              <div class="h-full w-2/5 animate-pulse bg-emerald-500"></div>
            {/if}
          </div>
          <div class="flex items-center justify-between text-[11px] font-mono text-slate-500 mt-1.5">
            <span>
              {#if updateProgress?.stage === 'downloading' && updateProgress.downloaded > 0}
                {formatBytes(updateProgress.downloaded)}{updateProgress.total ? ` / ${formatBytes(updateProgress.total)}` : ''}
              {:else}
                Your progress &amp; drafts stay saved.
              {/if}
            </span>
          </div>
        </div>
      {:else}
        <p class="text-xs text-slate-700 font-medium mb-3">
          Stable version <span class="font-mono font-bold">v{pendingUpdate.version}</span> is ready to install. Your progress stays saved.
        </p>
        {#if updateInstallError}
          <p class="text-[11px] font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-2.5 py-1.5 mb-3">
            {updateInstallError}
          </p>
        {/if}
        <div class="flex items-center justify-end gap-2">
          <button
            type="button"
            onclick={() => {
              showUpdatePrompt = false;
            }}
            class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border-2 border-b-3 border-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
          >
            Later
          </button>
          <button
            type="button"
            onclick={() => handleInstallUpdate(pendingUpdate)}
            class="px-3 py-1.5 rounded-xl border-2 border-b-4 bg-emerald-500 hover:bg-emerald-600 border-emerald-700 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            Update &amp; Restart
          </button>
        </div>
      {/if}
    </div>
  {/if}
</div>
