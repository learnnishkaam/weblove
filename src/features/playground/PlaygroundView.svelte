<script lang="ts">
  import { onMount } from 'svelte';
  import CodeMirrorEditor from '../studio/editor/CodeMirrorEditor.svelte';
  import EditorFeaturesModal from '../studio/editor/EditorFeaturesModal.svelte';
  import BrowserPreview from '../studio/preview/BrowserPreview.svelte';
  import { clampEditorFontSize } from '../studio/studioHelpers';
  import { formatCode } from '../../lib/formatter';
  import { isTauriDesktop, openExternalUrl } from '../../lib/updater';
  import {
    PLAYGROUND_MODES,
    PLAYGROUND_MODE_ORDER,
    buildPlaygroundExportFiles,
    resolveActiveTabSpec,
    type PlaygroundTabKey
  } from './playgroundModes';
  import {
    PLAYGROUND_TEMPLATES,
    createZipArchive,
    type PlaygroundTemplate
  } from './projectExport';
  import { playSound } from '../../lib/sound';
  import {
    getPlaygroundProjects,
    createPlaygroundProject,
    savePlaygroundProject,
    deletePlaygroundProject,
    type PlaygroundProject
  } from '../../lib/storage';
  import {
    Plus,
    Trash2,
    Sparkles,
    Maximize2,
    Minimize2,
    FolderCode,
    Play,
    Download,
    HelpCircle,
    Database,
    ExternalLink
  } from '@lucide/svelte';

  const LEARN_DUCKDB_URL = 'https://learnnishkaam.github.io/learn-duckdb/';

  let projects = $state<PlaygroundProject[]>([]);
  let activeProjectId = $state('');
  let activeTab = $state<PlaygroundTabKey>('html');
  let focusMode = $state(false);
  let showTemplateMenu = $state(false);
  let showEditorFeaturesModal = $state(false);
  let refreshKey = $state(0);

  let editorFontSize = $state(
    typeof window !== 'undefined'
      ? clampEditorFontSize(Number(localStorage.getItem('weblove_editor_font_size')) || 14)
      : 14
  );

  let activeProject = $derived(projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null);
  let modeSpec = $derived(PLAYGROUND_MODES[activeProject?.mode ?? 'web']);
  let currentTabSpec = $derived(resolveActiveTabSpec(modeSpec.mode, activeTab));
  let playgroundSyntaxError = $derived(activeProject ? modeSpec.validate(activeProject) : null);

  onMount(() => {
    const loaded = getPlaygroundProjects();

    if (loaded.length === 0) {
      const initial = createPlaygroundProject('My First Scratchpad');
      projects = [initial];
      selectProject(initial);
    } else {
      projects = loaded;
      selectProject(loaded[0]);
    }
  });

  function selectProject(proj: PlaygroundProject) {
    activeProjectId = proj.id;
    activeTab = PLAYGROUND_MODES[proj.mode].defaultTab;
    refreshKey++;
  }

  function handleCreateFromTemplate(tpl: PlaygroundTemplate) {
    const created = createPlaygroundProject(`${tpl.label} ${projects.length + 1}`, {
      mode: tpl.mode,
      html: tpl.html,
      css: tpl.css,
      js: tpl.js
    });

    projects = getPlaygroundProjects();
    selectProject(created);
    showTemplateMenu = false;
    playSound('pop');
  }

  function handleExportProjectZip() {
    if (!activeProject) return;

    const zipBytes = createZipArchive(buildPlaygroundExportFiles(activeProject));
    const blob = new Blob([new Uint8Array(zipBytes)], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);

    const slug = (activeProject.title || 'playground')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'playground';

    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    playSound('pop');
  }

  function handleDeleteProject(id: string) {
    deletePlaygroundProject(id);
    const remaining = getPlaygroundProjects();

    if (remaining.length === 0) {
      const fresh = createPlaygroundProject('My First Scratchpad');
      projects = [fresh];
      selectProject(fresh);
    } else {
      projects = remaining;

      if (activeProjectId === id) {
        selectProject(remaining[0]);
      } else {
        refreshKey++;
      }
    }
  }

  function handleCodeChange(val: string) {
    if (!activeProject) return;

    const updated: PlaygroundProject = {
      ...activeProject,
      [currentTabSpec.key]: val,
      updatedAt: new Date().toISOString()
    };

    projects = projects.map((p) => (p.id === updated.id ? updated : p));
    savePlaygroundProject(updated);
  }

  function handleTitleChange(e: Event) {
    if (!activeProject) return;

    const input = e.currentTarget;

    if (!(input instanceof HTMLInputElement)) return;

    const updated: PlaygroundProject = {
      ...activeProject,
      title: input.value,
      updatedAt: new Date().toISOString()
    };

    projects = projects.map((p) => (p.id === updated.id ? updated : p));
    savePlaygroundProject(updated);
  }

  function adjustFontSize(delta: number) {
    editorFontSize = clampEditorFontSize(editorFontSize + delta);

    if (typeof window !== 'undefined') {
      localStorage.setItem('weblove_editor_font_size', String(editorFontSize));
    }
  }

  function handleFormatCode() {
    if (!activeProject || !modeSpec.canFormat) return;

    const formatted = formatCode(activeProject[currentTabSpec.key], currentTabSpec.key);
    handleCodeChange(formatted);
    playSound('tick');
  }

  function handleRun() {
    refreshKey++;
    playSound('pop');
  }

  function handleOpenLearnDuckDb(e: MouseEvent) {
    if (!isTauriDesktop()) return;

    e.preventDefault();
    void openExternalUrl(LEARN_DUCKDB_URL);
  }
</script>

<div class="h-full grid grid-cols-1 md:grid-cols-12 min-h-0 overflow-hidden divide-y md:divide-y-0 md:divide-x-2 divide-slate-200 dark:divide-slate-800 bg-canvas">
  <!-- Left Sidebar: Saved Local Projects -->
  {#if !focusMode}
    <aside class="md:col-span-3 h-full flex flex-col bg-surface overflow-hidden">
      <div class="h-12 px-4 border-b-2 border-slate-200 flex items-center justify-between shrink-0 relative">
        <div class="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-700">
          <FolderCode size={15} class="text-indigo-600" />
          <span>Scratchpads</span>
        </div>
        <button
          type="button"
          onclick={() => (showTemplateMenu = !showTemplateMenu)}
          class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer transition-colors"
        >
          <Plus size={13} />
          New
        </button>

        {#if showTemplateMenu}
          <div class="absolute right-3 top-11 z-30 w-68 max-h-96 overflow-y-auto scrollbar-themed bg-white border-2 border-slate-200 rounded-xl shadow-xl p-1.5 space-y-1">
            {#each PLAYGROUND_MODE_ORDER as groupMode}
              <div class="px-2 pt-1.5 pb-0.5 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                {PLAYGROUND_MODES[groupMode].groupHeading}
              </div>
              {#each PLAYGROUND_TEMPLATES.filter((t) => t.mode === groupMode) as tpl (tpl.id)}
                <button
                  type="button"
                  onclick={() => handleCreateFromTemplate(tpl)}
                  class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-indigo-50 transition-colors cursor-pointer"
                >
                  <div class="text-xs font-bold text-slate-800">{tpl.label}</div>
                  <div class="text-[10px] text-slate-500">{tpl.description}</div>
                </button>
              {/each}
            {/each}
          </div>
        {/if}
      </div>

      <div class="flex-1 overflow-y-auto scrollbar-themed p-3 space-y-2">
        {#each projects as proj (proj.id)}
          {@const meta = PLAYGROUND_MODES[proj.mode]}

          <!-- svelte-ignore a11y_click_events_have_key_events -->
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <div
            data-sound="click"
            onclick={() => selectProject(proj)}
            class={`p-3 rounded-xl border-2 flex items-center justify-between gap-2 cursor-pointer transition-all ${
              proj.id === activeProject?.id
                ? 'bg-indigo-50 border-indigo-400 text-indigo-950'
                : 'bg-white border-slate-200 hover:border-slate-300 text-ink'
            }`}
          >
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="text-xs font-bold truncate">{proj.title || 'Untitled Project'}</span>
                <span class={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded border shrink-0 ${meta.badgeClass}`}>
                  {meta.label}
                </span>
              </div>
              <div class="text-[10px] font-mono text-slate-400 mt-0.5">
                {new Date(proj.updatedAt).toLocaleDateString()}
              </div>
            </div>
            <button
              type="button"
              data-sound="tick"
              onclick={(e) => {
                e.stopPropagation();
                handleDeleteProject(proj.id);
              }}
              class="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer transition-colors shrink-0"
              title="Delete project"
              aria-label="Delete project"
            >
              <Trash2 size={13} />
            </button>
          </div>
        {/each}
      </div>

      {#if activeProject}
        <div class="p-3 border-t border-slate-200 bg-slate-50">
          <label class="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 mb-1" for="pg-project-title">
            Project Name
          </label>
          <input
            id="pg-project-title"
            type="text"
            value={activeProject.title}
            oninput={handleTitleChange}
            class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-ink focus:outline-none focus:border-indigo-500"
          />
        </div>
      {/if}
    </aside>
  {/if}

  <!-- Center Pane: Editor -->
  <div
    class={`h-full flex flex-col bg-slate-50 overflow-hidden ${focusMode ? 'md:col-span-8' : 'md:col-span-5'}`}
    style={`font-size: ${editorFontSize}px;`}
  >
    <div class="h-12 bg-surface border-b-2 border-slate-200 px-3 flex items-center justify-between shrink-0">
      <div class="flex items-center gap-2">
        {#each modeSpec.tabs as tab (tab.key)}
          <button
            type="button"
            onclick={() => (activeTab = tab.key)}
            class={`px-3 py-1 text-xs font-black rounded-xl border-2 transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              currentTabSpec.key === tab.key
                ? tab.activeClass
                : 'bg-white border-slate-200 border-b-2 hover:bg-slate-100 text-slate-700'
            }`}
          >
            {#if tab.isSqlBadge}
              <Database size={12} />
            {/if}
            <span>{tab.label}</span>
          </button>
        {/each}
      </div>

      <div class="flex items-center gap-1.5">
        <button
          type="button"
          onclick={() => adjustFontSize(-1)}
          class="px-1.5 h-7 rounded-lg bg-white border border-slate-200 text-[11px] font-mono font-bold text-slate-600 hover:text-ink cursor-pointer"
          title="Decrease editor font size"
        >
          A-
        </button>
        <button
          type="button"
          onclick={() => adjustFontSize(1)}
          class="px-1.5 h-7 rounded-lg bg-white border border-slate-200 text-[11px] font-mono font-bold text-slate-600 hover:text-ink cursor-pointer"
          title="Increase editor font size"
        >
          A+
        </button>
        {#if modeSpec.canFormat}
          <button
            type="button"
            onclick={handleFormatCode}
            class="px-2 h-7 rounded-lg bg-white border border-slate-200 flex items-center gap-1 text-[11px] font-mono font-bold text-slate-600 hover:text-ink cursor-pointer"
            title="Format active tab"
          >
            <Sparkles size={12} />
            <span class="hidden sm:inline">Format</span>
          </button>
        {/if}
        <button
          type="button"
          onclick={handleExportProjectZip}
          class="px-2 h-7 rounded-lg bg-white border border-slate-200 flex items-center gap-1 text-[11px] font-mono font-bold text-slate-600 hover:text-ink cursor-pointer"
          title={modeSpec.exportTooltip}
        >
          <Download size={12} />
          <span class="hidden sm:inline">Export</span>
        </button>
        <button
          type="button"
          data-sound="none"
          onclick={handleRun}
          class="px-2.5 h-7 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1 text-[11px] font-mono font-bold cursor-pointer transition-colors"
          title="Run code (Ctrl+Enter)"
        >
          <Play size={12} class="fill-current" />
          <span>Run</span>
        </button>
        <button
          type="button"
          onclick={() => (showEditorFeaturesModal = true)}
          class="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:text-ink cursor-pointer transition-colors"
          title="Code Editor Features & Shortcuts"
          aria-label="Code Editor Features"
        >
          <HelpCircle size={13} />
        </button>
        <button
          type="button"
          onclick={() => (focusMode = !focusMode)}
          class={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
            focusMode
              ? 'bg-indigo-600 border-indigo-600 text-white'
              : 'bg-white border-slate-200 text-slate-500 hover:text-ink'
          }`}
          title={focusMode ? 'Exit Focus Mode' : 'Focus Mode'}
        >
          {#if focusMode}
            <Minimize2 size={13} />
          {:else}
            <Maximize2 size={13} />
          {/if}
        </button>
      </div>
    </div>

    {#if modeSpec.showSqlHeaderBar}
      <div class="px-3 py-1.5 bg-slate-900 border-b border-slate-800 text-[11px] font-mono text-slate-300 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <span>
          Tables: <strong class="text-sky-300">users</strong>, <strong class="text-sky-300">tasks</strong>, <strong class="text-sky-300">orders</strong>
        </span>
        <a
          href={LEARN_DUCKDB_URL}
          target="_blank"
          rel="noopener noreferrer"
          onclick={handleOpenLearnDuckDb}
          class="inline-flex items-center gap-1 text-emerald-300 hover:text-emerald-200 font-bold underline underline-offset-2"
          title="Full DuckDB-Wasm studio with SQL dialect cheat sheets, visualizer & local CSV/Parquet uploads"
        >
          <span>Need full SQL + CSV/Parquet? Try Learn DuckDB</span>
          <ExternalLink size={11} />
        </a>
      </div>
    {/if}

    <div class="flex-1 min-h-0 overflow-hidden">
      {#if activeProject}
        {#key `${activeProject.id}:${currentTabSpec.language}`}
          <CodeMirrorEditor
            code={activeProject[currentTabSpec.key]}
            language={currentTabSpec.language}
            onChange={handleCodeChange}
            onRun={handleRun}
          />
        {/key}
      {/if}
    </div>
  </div>

  <!-- Right Pane: Live Preview & Console -->
  <div class="h-full flex flex-col bg-surface overflow-hidden md:col-span-4">
    {#if playgroundSyntaxError}
      <div class="px-3 py-1.5 bg-red-50 border-b-2 border-red-300 text-red-800 text-xs font-semibold shrink-0">
        {playgroundSyntaxError}
      </div>
    {/if}
    {#if activeProject}
      {#key `${activeProject.id}:${activeProject.mode}`}
        <BrowserPreview
          {...modeSpec.buildPreviewProps(activeProject)}
          {refreshKey}
        />
      {/key}
    {/if}
  </div>
</div>

<EditorFeaturesModal
  isOpen={showEditorFeaturesModal}
  onClose={() => (showEditorFeaturesModal = false)}
/>
