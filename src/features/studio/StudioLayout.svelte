<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import confetti from 'canvas-confetti';
  import { formatCode } from '../../lib/formatter';
  import { clampEditorFontSize, resolveStudioShortcut } from './studioHelpers';
  import {
    getLesson,
    getTrack,
    getTrackLocation,
    getLessonProjectInfo,
    isConceptualReadingLesson,
    type Lesson,
    type Track,
    type TrackLocationInfo
  } from '../../lib/curriculum';
  import { evaluateCode, type TestResult } from '../../lib/validator';
  import { playSound } from '../../lib/sound';
  import {
    markCompleted,
    isCompleted,
    markAssisted,
    clearAssisted,
    saveDraft,
    getDraft,
    saveProjectCode,
    getProjectCode,
    setCurrentLesson
  } from '../../lib/storage';
  import CodeMirrorEditor from './editor/CodeMirrorEditor.svelte';
  import EditorFeaturesModal from './editor/EditorFeaturesModal.svelte';
  import MindMapModal from '../mindmap/MindMapModal.svelte';
  import { getMindMapForLevel } from '../mindmap/data';
  import FlowVisualizer, { type FlowWindowMode } from '../flow-visualizer/FlowVisualizer.svelte';
  import { getDiagram } from '../flow-visualizer/diagrams';
  import type { FlowDiagram } from '../flow-visualizer/types';
  import CurlLabPanel from '../curl-sandbox/CurlLabPanel.svelte';
  import { createContainerSession } from '../curl-sandbox';
  import BrowserPreview, { type PreviewMode } from './preview/BrowserPreview.svelte';
  import LessonBriefPane from './LessonBriefPane.svelte';
  import SolutionRevealModal from './SolutionRevealModal.svelte';
  import StudioHeader from './StudioHeader.svelte';
  import TestResultsPanel from './TestResultsPanel.svelte';
  import {
    ArrowLeft,
    ArrowRight,
    Play,
    RotateCcw,
    Sparkles,
    Maximize2,
    Minimize2,
    HelpCircle
  } from '@lucide/svelte';

  const DEFAULT_CURL_COMMAND = 'curl -i https://api.haydermuhib.me/health';
  const CURL_LAB_LEVELS = new Set([14, 15, 17]);

  function getDefaultCurlCommandForLevel(levelNumber?: number): string {
    if (levelNumber === 15) {
      return `curl -i -H 'If-None-Match: "users-v1-a8f3"' https://api.haydermuhib.me/users`;
    }

    if (levelNumber === 17) {
      return `curl -i -X POST -c cookies.txt https://api.haydermuhib.me/auth/login -H "Content-Type: application/json" -d '{"email":"student@haydermuhib.me"}'`;
    }

    return DEFAULT_CURL_COMMAND;
  }

  interface StudioProps {
    trackId: string;
    lessonId: string;
    backTitle?: string;
    onBack?: () => void;
    onOpenTrackOverview?: () => void;
    onNavigateLesson?: (trackId: string, lessonId: string) => void;
    onOpenSettings?: () => void;
  }

  let {
    trackId,
    lessonId,
    backTitle = 'Back to Track Overview',
    onBack = () => {},
    onOpenTrackOverview,
    onNavigateLesson = (_trackId: string, _lessonId: string) => {},
    onOpenSettings = () => {}
  }: StudioProps = $props();

  let track = $state<Track | null>(null);
  let lesson = $state<Lesson | null>(null);
  let trackLocation = $state<TrackLocationInfo | undefined>(undefined);

  function detectTypeScriptLesson(currentLesson: Lesson | null, currentTrack: Track | null): boolean {
    return Boolean(
      (currentLesson?.starterCodes && 'ts' in currentLesson.starterCodes) ||
        (currentLesson?.solutionCodes && 'ts' in currentLesson.solutionCodes) ||
        currentTrack?.id === 'intro_typescript' ||
        currentTrack?.id === 'intermediate_typescript'
    );
  }

  function detectSvelteLesson(currentLesson: Lesson | null): boolean {
    return Boolean(
      currentLesson?.tests?.some((t) => t.properties?.type === 'svelte_compile')
    );
  }

  function detectSqlLesson(currentLesson: Lesson | null): boolean {
    return Boolean(
      currentLesson?.tests?.some((t) => t.properties?.type === 'sql_exec')
    );
  }

  let currentLessonIndex: number = $derived.by(() => {
    if (!track || !lesson) return 0;

    const idx = track.lessons.findIndex((l) => l.id === lesson?.id);

    return idx !== -1 ? idx + 1 : 0;
  });

  let totalLessonsInTrack: number = $derived(track?.lessons.length || 0);
  let projectInfo = $derived(getLessonProjectInfo(lesson || undefined, track || undefined));
  let isConceptualReading: boolean = $derived(isConceptualReadingLesson(lesson || undefined, track || undefined));
  let isReadingLesson: boolean = $derived(isConceptualReading || !lesson?.tests || lesson.tests.length === 0);
  let isTypeScriptLesson: boolean = $derived(detectTypeScriptLesson(lesson, track));
  let isSvelteLesson: boolean = $derived(detectSvelteLesson(lesson));
  let isSqlLesson: boolean = $derived(detectSqlLesson(lesson));
  let activeSqlTest = $derived(lesson?.tests?.find((t) => t.properties?.type === 'sql_exec' && t.properties?.sqlSeed));

  let hasSolution: boolean = $derived(
    Boolean(
      lesson?.solutionCodes &&
        (lesson.solutionCodes.html?.trim() ||
          lesson.solutionCodes.css?.trim() ||
          lesson.solutionCodes.js?.trim() ||
          lesson.solutionCodes.ts?.trim())
    )
  );

  // Active code tabs
  let activeTab = $state<'html' | 'css' | 'js'>('html');
  let userHtml = $state('');
  let userCss = $state('');
  let userJs = $state('');

  let activeCode = $derived(activeTab === 'html' ? userHtml : activeTab === 'css' ? userCss : userJs);

  let activeLanguage = $derived<'html' | 'css' | 'js' | 'ts' | 'svelte' | 'sql'>(
    activeTab === 'js'
      ? (isSqlLesson ? 'sql' : isTypeScriptLesson ? 'ts' : 'js')
      : activeTab === 'html' && isSvelteLesson
        ? 'svelte'
        : activeTab
  );

  // Tests, Flow, MindMap, & Level 14 Container
  let testResults: TestResult[] = $state([]);
  let testLogs: string[] = $state([]);
  let lessonDiagram = $derived(getDiagram(lesson?.diagramId));
  let tracedFlowDiagram = $state<FlowDiagram | null>(null);
  let activeFlowDiagram = $derived(tracedFlowDiagram ?? lessonDiagram);
  let flowMode = $state<FlowWindowMode | 'closed'>('closed');

  const container = createContainerSession();
  let previewMode = $state<PreviewMode>('user');
  let activeCurlCommand = $state(DEFAULT_CURL_COMMAND);

  let isRunningTests = $state(false);
  let allPassed = $state(false);
  let showHints = $state(false);
  let focusMode = $state(false);
  let isMindMapOpen = $state(false);
  let usedSolutionThisRun = $state(false);
  let showSolutionModal = $state(false);
  let showEditorFeaturesModal = $state(false);
  let previewRefreshKey = $state(0);

  const mindMap = $derived(getMindMapForLevel(trackLocation?.levelNumber, trackLocation?.levelTitle));
  let showCurlLab = $derived(trackLocation?.levelNumber !== undefined && CURL_LAB_LEVELS.has(trackLocation.levelNumber));

  function openLessonFlow() {
    if (!lessonDiagram) return;

    tracedFlowDiagram = null;
    flowMode = 'expanded';
  }

  function openTracedFlow(diagram: FlowDiagram) {
    tracedFlowDiagram = diagram;
    flowMode = 'expanded';
  }

  function closeFlow() {
    flowMode = 'closed';
    tracedFlowDiagram = null;
  }

  function focusContainerLab(cmd?: string) {
    if (!showCurlLab) return;

    if (cmd) {
      activeCurlCommand = cmd;
    }

    previewMode = 'curl';
    container.activate();
  }

  $effect(() => {
    if (!showCurlLab) {
      container.reset();
    }
  });

  onDestroy(() => {
    container.destroy();
  });

  let editorFontSize = $state(
    typeof window !== 'undefined'
      ? clampEditorFontSize(Number(localStorage.getItem('weblove_editor_font_size')) || 14)
      : 14
  );

  function adjustFontSize(delta: number) {
    editorFontSize = clampEditorFontSize(editorFontSize + delta);

    if (typeof window !== 'undefined') {
      localStorage.setItem('weblove_editor_font_size', String(editorFontSize));
    }
  }

  function handleFormatCode() {
    if (activeTab === 'html') {
      userHtml = formatCode(userHtml, 'html');
      handleCodeChange(userHtml);
    } else if (activeTab === 'css') {
      userCss = formatCode(userCss, 'css');
      handleCodeChange(userCss);
    } else {
      userJs = formatCode(userJs, isTypeScriptLesson ? 'ts' : 'js');
      handleCodeChange(userJs);
    }

    playSound('tick');
  }

  function handleRefreshPreview() {
    previewRefreshKey++;
  }

  function handleContinueReading() {
    if (lesson) {
      markCompleted(lesson.id, trackId);
      allPassed = true;
    }

    goToNext();
  }

  let loadSequence = 0;

  async function loadCurrentLesson() {
    const seq = ++loadSequence;

    try {
      const [loadedTrack, loadedLesson] = await Promise.all([
        getTrack(trackId),
        getLesson(trackId, lessonId)
      ]);

      if (seq !== loadSequence) return;

      track = loadedTrack || null;
      lesson = loadedLesson || null;
      trackLocation = getTrackLocation(trackId);

      if (!lesson) return;

      const pInfo = getLessonProjectInfo(lesson, track || undefined);
      const savedDraft = getDraft(trackId, lessonId);
      const starters = lesson.starterCodes || {};
      const starterScript = starters.ts ?? starters.js ?? '';
      const isTs = detectTypeScriptLesson(lesson, track);

      if (savedDraft) {
        userHtml = savedDraft.html ?? '';
        userCss = savedDraft.css ?? '';
        userJs = savedDraft.js ?? '';
      } else if (pInfo && pInfo.type === 'multi-lesson') {
        const projectState = getProjectCode(pInfo.projectId);
        userHtml = projectState?.html || starters.html || '';
        userCss = projectState?.css || starters.css || '';
        userJs = projectState?.js || starterScript;
      } else {
        userHtml = starters.html ?? '';
        userCss = starters.css ?? '';
        userJs = starterScript;
      }

      if (userHtml) activeTab = 'html';
      else if (userCss) activeTab = 'css';
      else if (userJs || isTs || detectSqlLesson(lesson)) activeTab = 'js';
      else activeTab = 'html';

      testResults = [];
      testLogs = [];
      allPassed = isCompleted(lesson.id, trackId);
      showHints = false;
      usedSolutionThisRun = false;
      flowMode = 'closed';
      tracedFlowDiagram = null;
      activeCurlCommand = getDefaultCurlCommandForLevel(trackLocation?.levelNumber);
      previewMode = 'user';

      handleRefreshPreview();
      setCurrentLesson(trackLocation?.levelId ?? '', trackId, lessonId);
    } catch (e) {
      console.error('Error loading lesson:', e);
    }
  }

  let persistTimer: ReturnType<typeof setTimeout> | null = null;

  function persistCodeSnapshot() {
    if (persistTimer) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }

    const snapshot = { html: userHtml, css: userCss, js: userJs };

    saveDraft(trackId, lessonId, snapshot);

    const pInfo = getLessonProjectInfo(lesson || undefined, track || undefined);

    if (pInfo && pInfo.type === 'multi-lesson') {
      saveProjectCode(pInfo.projectId, snapshot);
    }
  }

  function schedulePersistCodeSnapshot() {
    if (persistTimer) clearTimeout(persistTimer);

    persistTimer = setTimeout(() => {
      persistCodeSnapshot();
    }, 300);
  }

  function handleCodeChange(val: string) {
    if (activeTab === 'html') userHtml = val;
    else if (activeTab === 'css') userCss = val;
    else if (activeTab === 'js') userJs = val;

    if (allPassed) allPassed = false;

    schedulePersistCodeSnapshot();
  }

  async function runValidation() {
    if (!lesson) return;

    persistCodeSnapshot();
    isRunningTests = true;

    try {
      const results = await evaluateCode(userHtml, userCss, userJs, lesson.tests || [], {
        language: isTypeScriptLesson ? 'ts' : 'js'
      });

      testResults = results;
      testLogs = results.logs || [];

      const passed = results.length > 0 && results.every((r) => r.passed);
      allPassed = passed;

      if (passed) {
        markCompleted(lesson.id, trackId);

        if (!usedSolutionThisRun) {
          clearAssisted(lesson.id, trackId);
        }

        persistCodeSnapshot();
        playSound('success');

        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.8 }
        });
      } else if (results.length > 0) {
        playSound('error');
      }
    } catch (e) {
      playSound('error');
      console.error('Test execution failed:', e);
    } finally {
      isRunningTests = false;
    }
  }

  function resetCode() {
    if (!lesson) return;

    if (persistTimer) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }

    const starters = lesson.starterCodes || {};
    userHtml = starters.html ?? '';
    userCss = starters.css ?? '';
    userJs = starters.ts ?? starters.js ?? '';
    saveDraft(trackId, lessonId, { html: userHtml, css: userCss, js: userJs });

    testResults = [];
    allPassed = false;
    usedSolutionThisRun = false;
    handleRefreshPreview();
  }

  function revealSolution() {
    if (!lesson) return;

    const solutions = lesson.solutionCodes || {};

    if (solutions.html) userHtml = solutions.html;

    if (solutions.css) userCss = solutions.css;

    const solutionScript = solutions.ts ?? solutions.js;

    if (solutionScript) userJs = solutionScript;

    persistCodeSnapshot();

    usedSolutionThisRun = true;
    markAssisted(lesson.id, trackId);
    showSolutionModal = false;
    playSound('pop');
    handleRefreshPreview();
  }

  function getSiblingLesson(direction: 'prev' | 'next'): string | null {
    if (!track || !lesson) return null;

    const idx = track.lessons.findIndex((l) => l.id === lesson?.id);

    if (idx === -1) return null;

    if (direction === 'prev' && idx > 0) return track.lessons[idx - 1].id;

    if (direction === 'next' && idx < track.lessons.length - 1) return track.lessons[idx + 1].id;

    return null;
  }

  function goToPrevious() {
    if (persistTimer) persistCodeSnapshot();

    const prevId = getSiblingLesson('prev');

    if (prevId) onNavigateLesson(trackId, prevId);
  }

  function goToNext() {
    if (persistTimer) persistCodeSnapshot();

    const nextId = getSiblingLesson('next');

    if (nextId) onNavigateLesson(trackId, nextId);
  }

  function handleStudioKeydown(e: KeyboardEvent) {
    const action = resolveStudioShortcut(e);

    if (!action) return;

    if (action === 'escape') {
      if (showSolutionModal) {
        showSolutionModal = false;
        e.preventDefault();
      } else if (showEditorFeaturesModal) {
        showEditorFeaturesModal = false;
        e.preventDefault();
      } else if (isMindMapOpen) {
        isMindMapOpen = false;
        e.preventDefault();
      }

      return;
    }

    if (action === 'run') {
      e.preventDefault();

      if (isReadingLesson) {
        handleContinueReading();
      } else {
        runValidation();
      }
    } else if (action === 'preview') {
      e.preventDefault();
      handleRefreshPreview();
    } else if (action === 'next') {
      e.preventDefault();
      e.stopPropagation();
      goToNext();
    } else if (action === 'prev') {
      e.preventDefault();
      e.stopPropagation();
      goToPrevious();
    } else if (action === 'hint') {
      e.preventDefault();
      showHints = !showHints;
    } else if (action === 'shortcuts') {
      e.preventDefault();
      onOpenSettings();
    }
  }

  $effect(() => {
    if (trackId && lessonId) {
      loadCurrentLesson();
    }
  });

  onMount(() => {
    window.addEventListener('keydown', handleStudioKeydown, { capture: true });

    return () => {
      if (persistTimer) persistCodeSnapshot();

      window.removeEventListener('keydown', handleStudioKeydown, { capture: true });
    };
  });
</script>

{#snippet flowHost()}
  {#if activeFlowDiagram && flowMode !== 'closed'}
    <FlowVisualizer
      diagram={activeFlowDiagram}
      mode={flowMode}
      onModeChange={(next) => (flowMode = next)}
      onClose={closeFlow}
    />
  {/if}
{/snippet}

{#snippet curlLab()}
  <CurlLabPanel
    initialCommand={activeCurlCommand}
    onTraceDiagram={openTracedFlow}
    onActivity={(count) => container.setRequestCount(count)}
  />
{/snippet}

<div class="h-screen flex flex-col bg-canvas overflow-hidden">
  <StudioHeader
    trackTitle={track?.title}
    lessonTitle={lesson?.title}
    {currentLessonIndex}
    {totalLessonsInTrack}
    {projectInfo}
    {isConceptualReading}
    {showCurlLab}
    containerStatus={container.status}
    containerRequestCount={container.requestCount}
    activeDiagram={lessonDiagram}
    {mindMap}
    {backTitle}
    {onBack}
    {onOpenTrackOverview}
    onActivateContainer={() => focusContainerLab()}
    onOpenFlow={openLessonFlow}
    onOpenMindMap={() => (isMindMapOpen = true)}
    {onOpenSettings}
  />

  <!-- Studio Main 3-Pane Body -->
  <div class="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-0 overflow-hidden divide-y md:divide-y-0 md:divide-x-2 divide-slate-200 dark:divide-slate-800">
    {#if !focusMode}
      {#key `${trackId}:${lessonId}`}
        <LessonBriefPane
          {lesson}
          {projectInfo}
          {allPassed}
          activeDiagram={lessonDiagram}
          {testResults}
          {showHints}
          onOpenFlow={openLessonFlow}
          onToggleHints={() => (showHints = !showHints)}
        />
      {/key}
    {/if}

    <!-- Center Pane: CodeMirror Editor -->
    <div
      class={`studio-pane ${focusMode ? 'md:col-span-8' : 'md:col-span-4'} h-full flex flex-col bg-slate-50 dark:bg-slate-900/60 overflow-hidden`}
      style={`font-size: ${editorFontSize}px;`}
    >
      <!-- Editor Header / Language Tabs -->
      <div class="h-12 bg-surface border-b-2 border-slate-200 dark:border-slate-800 px-3 flex items-center justify-between shrink-0">
        <div class="flex items-center gap-2">
          <button
            type="button"
            onclick={() => (activeTab = 'html')}
            class={`px-3 py-1 text-xs font-black rounded-xl border-2 transition-all cursor-pointer ${
              activeTab === 'html'
                ? isSvelteLesson
                  ? 'bg-[#FF3E00] border-[#C72E00] border-b-4 text-white'
                  : 'bg-[#E34F26] border-[#B83510] border-b-4 text-white'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 border-b-2 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            {isSvelteLesson ? 'SVELTE' : 'HTML'}
          </button>
          <button
            type="button"
            onclick={() => (activeTab = 'css')}
            class={`px-3 py-1 text-xs font-black rounded-xl border-2 transition-all cursor-pointer ${
              activeTab === 'css'
                ? 'bg-[#1572B6] border-[#0E5080] border-b-4 text-white'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 border-b-2 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            CSS
          </button>
          <button
            type="button"
            onclick={() => (activeTab = 'js')}
            class={`px-3 py-1 text-xs font-black rounded-xl border-2 transition-all cursor-pointer ${
              activeTab === 'js'
                ? isSqlLesson
                  ? 'bg-[#0284C7] border-[#0369A1] border-b-4 text-white'
                  : isTypeScriptLesson
                    ? 'bg-[#3178C6] border-[#235A97] border-b-4 text-white'
                    : 'bg-[#F7DF1E] border-[#C9B50C] border-b-4 text-ink'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 border-b-2 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            {isSqlLesson ? 'SQL' : isTypeScriptLesson ? 'TS' : 'JS'}
          </button>
        </div>

        <div class="flex items-center gap-1.5">
          <button
            type="button"
            onclick={() => adjustFontSize(-1)}
            class="px-1.5 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300 hover:text-ink cursor-pointer transition-colors"
            title="Decrease editor font size"
          >
            A-
          </button>
          <button
            type="button"
            onclick={() => adjustFontSize(1)}
            class="px-1.5 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300 hover:text-ink cursor-pointer transition-colors"
            title="Increase editor font size"
          >
            A+
          </button>
          <button
            type="button"
            onclick={handleFormatCode}
            class="px-2 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center gap-1 text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300 hover:text-ink cursor-pointer transition-colors"
            title="Format active tab"
          >
            <Sparkles size={12} />
            <span class="hidden sm:inline">Format</span>
          </button>
          <button
            type="button"
            onclick={() => (focusMode = !focusMode)}
            class={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
              focusMode
                ? 'bg-indigo-600 border-indigo-600 text-white'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-ink'
            }`}
            title={focusMode ? 'Exit Focus Mode' : 'Focus Mode (hide instructions)'}
          >
            {#if focusMode}
              <Minimize2 size={13} />
            {:else}
              <Maximize2 size={13} />
            {/if}
          </button>
          <button
            type="button"
            onclick={() => (showEditorFeaturesModal = true)}
            class="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-ink cursor-pointer transition-colors"
            title="Code Editor Features & Shortcuts"
            aria-label="Code Editor Features"
          >
            <HelpCircle size={13} />
          </button>
          <button
            type="button"
            data-sound="tick"
            onclick={resetCode}
            class="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-ink cursor-pointer transition-colors"
            title="Reset to starter code"
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      <!-- Editor Canvas -->
      <div class="flex-1 overflow-hidden p-2.5">
        <CodeMirrorEditor
          code={activeCode}
          language={activeLanguage}
          onChange={handleCodeChange}
          onRun={runValidation}
          onPreview={handleRefreshPreview}
          onHint={() => (showHints = !showHints)}
          onNext={goToNext}
          onPrev={goToPrevious}
          onShortcuts={onOpenSettings}
        />
      </div>
    </div>

    <!-- Right Pane: Browser Preview & Test Output -->
    <div class="studio-pane md:col-span-4 h-full flex flex-col bg-surface overflow-hidden">
      <div class="h-1/2 flex flex-col border-b-2 border-slate-200 dark:border-slate-800 overflow-hidden">
        <BrowserPreview
          html={userHtml}
          css={userCss}
          js={userJs}
          targetHtml={lesson?.solutionCodes?.html ?? ''}
          targetCss={lesson?.solutionCodes?.css ?? ''}
          targetJs={lesson?.solutionCodes?.ts ?? lesson?.solutionCodes?.js ?? ''}
          language={isTypeScriptLesson ? 'ts' : 'js'}
          isSvelte={isSvelteLesson}
          sqlSeed={activeSqlTest?.properties?.sqlSeed}
          sqlParams={activeSqlTest?.properties?.sqlParams}
          refreshKey={previewRefreshKey}
          lessonKey={`${trackId}:${lessonId}`}
          bind:previewMode
          {showCurlLab}
          curlLab={showCurlLab ? curlLab : undefined}
          flowHost={activeFlowDiagram && flowMode !== 'closed' ? flowHost : undefined}
          isFlowDocked={flowMode === 'inline' && Boolean(activeFlowDiagram)}
          onSelectCurlTab={() => container.activate()}
          onOpenInCurlLab={(cmd) => focusContainerLab(cmd)}
        />
      </div>

      <div class="h-1/2 flex flex-col overflow-hidden">
        <TestResultsPanel
          {testResults}
          logs={testLogs}
          isRunning={isRunningTests}
          {isReadingLesson}
          onContinueReading={handleContinueReading}
        />
      </div>
    </div>
  </div>

  <!-- Studio Bottom Action Dock -->
  <footer class="h-16 bg-surface border-t-2 border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between shrink-0">
    <div class="flex items-center gap-3">
      <button
        type="button"
        onclick={goToPrevious}
        disabled={!getSiblingLesson('prev')}
        class="btn-lingo-neutral text-xs py-2 px-3"
      >
        <ArrowLeft size={14} class="mr-1" />
        <span>Previous</span>
      </button>

      {#if !isReadingLesson && hasSolution}
        <button
          type="button"
          onclick={() => (showSolutionModal = true)}
          class="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer transition-colors"
        >
          Show Solution
        </button>
      {/if}
    </div>

    <div class="flex items-center gap-3">
      {#if isReadingLesson}
        <button
          type="button"
          onclick={handleContinueReading}
          class="btn-lingo-html text-xs py-2 px-5 flex items-center gap-1.5"
          title="Continue to next lesson"
        >
          <span>{getSiblingLesson('next') ? 'Mark Read & Continue' : 'Finish Track'}</span>
          <ArrowRight size={14} />
        </button>
      {:else if allPassed && getSiblingLesson('next')}
        <button
          type="button"
          onclick={goToNext}
          class="btn-lingo-html text-xs py-2 px-5"
        >
          <span>Continue</span>
          <ArrowRight size={14} class="ml-1.5" />
        </button>
      {:else}
        <button
          type="button"
          data-sound="none"
          onclick={runValidation}
          disabled={isRunningTests}
          class="btn-lingo-js text-xs py-2 px-5"
        >
          <Play size={14} class="mr-1.5" />
          <span>{isRunningTests ? 'Running...' : 'Run Tests (Ctrl+Enter)'}</span>
        </button>
      {/if}
    </div>
  </footer>

  <SolutionRevealModal
    isOpen={showSolutionModal}
    onCancel={() => (showSolutionModal = false)}
    onConfirm={revealSolution}
  />

  <EditorFeaturesModal
    isOpen={showEditorFeaturesModal}
    onClose={() => (showEditorFeaturesModal = false)}
  />

  {#if mindMap}
    <MindMapModal
      config={mindMap}
      isOpen={isMindMapOpen}
      onClose={() => (isMindMapOpen = false)}
    />
  {/if}
</div>
