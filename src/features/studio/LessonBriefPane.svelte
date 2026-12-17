<script lang="ts">
  import { CheckCircle2, GitBranch, HelpCircle, Maximize2 } from '@lucide/svelte';
  import { enhanceLessonHtml } from './contentFormatter';
  import { playSound } from '../../lib/sound';
  import { getEmbedBridgeOrigin, isTauriDesktop, openExternalUrl } from '../../lib/updater';
  import { getFlowCategoryTheme } from '../flow-visualizer/flowTheme';
  import type { FlowDiagram } from '../flow-visualizer/types';
  import type { Lesson, ProjectInfo } from '../../lib/curriculum';
  import type { TestResult } from '../../lib/validator';

  interface LessonBriefPaneProps {
    lesson: Lesson | null;
    projectInfo: ProjectInfo | null;
    allPassed: boolean;
    activeDiagram?: FlowDiagram;
    testResults: TestResult[];
    showHints: boolean;
    onOpenFlow: () => void;
    onToggleHints: () => void;
  }

  let {
    lesson,
    projectInfo,
    allPassed,
    activeDiagram,
    testResults,
    showHints,
    onOpenFlow,
    onToggleHints
  }: LessonBriefPaneProps = $props();

  let manualChecklist = $state<Record<number, boolean>>({});
  let quizSelections = $state<Record<number, number>>({});
  let quizChecked = $state<Record<number, boolean>>({});
  let revealedHintCount = $state(1);
  let embedBridgeOrigin = $state<string | null>(null);

  $effect(() => {
    if (!isTauriDesktop() || embedBridgeOrigin) return;

    void getEmbedBridgeOrigin().then((origin) => {
      if (origin) embedBridgeOrigin = origin;
    });
  });

  function handleCopyUrlClick(event: MouseEvent) {
    if (!(event.target instanceof HTMLElement)) return;

    const externalLink = event.target.closest('a[href^="https://"], a[href^="http://"]');

    if (externalLink instanceof HTMLAnchorElement && isTauriDesktop()) {
      event.preventDefault();
      void openExternalUrl(externalLink.href);

      return;
    }

    const btn = event.target.closest('.copy-url-btn');

    if (btn instanceof HTMLElement) {
      const url = btn.getAttribute('data-copy-url');

      if (url) {
        navigator.clipboard?.writeText(url);
        const originalText = btn.textContent;
        btn.textContent = 'Copied!';
        btn.classList.add('bg-emerald-600', 'text-white');
        setTimeout(() => {
          btn.textContent = originalText;
          btn.classList.remove('bg-emerald-600', 'text-white');
        }, 1200);
      }
    }
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  onclick={handleCopyUrlClick}
  class="studio-pane md:col-span-4 h-full overflow-y-auto p-6 bg-surface flex flex-col justify-between scrollbar-themed"
>
  <div class="space-y-5">
    <div class="flex items-start justify-between gap-3">
      <h1 class="text-2xl font-black font-display text-ink tracking-tight">
        {lesson?.title}
      </h1>
      {#if allPassed}
        <span class="completed-badge shrink-0 px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-full border border-emerald-300 text-[11px] font-black flex items-center gap-1 uppercase">
          <CheckCircle2 size={13} class="text-emerald-600" />
          Completed
        </span>
      {:else}
        <span class="shrink-0 px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full border border-slate-200 text-[11px] font-bold uppercase">
          In Progress
        </span>
      {/if}
    </div>

    <!-- Lesson Theory Body -->
    <div class="lesson-theory-content">
      {#if lesson?.body}
        {@html enhanceLessonHtml(lesson.body, { embedBridgeOrigin })}
      {:else if projectInfo}
        <div class="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-emerald-950 text-xs leading-relaxed space-y-2">
          <div class="font-black uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
            <span>
              {projectInfo.type === 'multi-lesson'
                ? `Multi-Step Project: ${projectInfo.projectName}`
                : `Project Capstone: ${projectInfo.projectName}`}
            </span>
          </div>
          <p>
            In this {projectInfo.type === 'multi-lesson'
              ? projectInfo.step
                ? `milestone (Step ${projectInfo.step} of ${projectInfo.totalSteps})`
                : 'project milestone'
              : 'capstone project'}, build and test your solution step-by-step according to the task specifications below.
          </p>
        </div>
      {:else}
        <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-700 text-xs leading-relaxed">
          <p>Complete the exercise according to the task requirements below, then run the tests to verify your solution.</p>
        </div>
      {/if}
    </div>

    <!-- Interactive Flow Visualizer Callout -->
    {#if activeDiagram}
      {@const flowTheme = getFlowCategoryTheme(activeDiagram.category)}
      <button
        type="button"
        onclick={onOpenFlow}
        class="w-full text-left p-3.5 card-lingo hover:bg-canvas/60 transition-all cursor-pointer flex items-center justify-between gap-3 group"
      >
        <div class="flex items-center gap-3 min-w-0">
          <span
            class="w-9 h-9 rounded-xl border-2 border-b-4 text-white flex items-center justify-center shrink-0 shadow-xs"
            style={`background-color: ${flowTheme.accent}; border-color: ${flowTheme.accent}; border-bottom-color: ${flowTheme.border};`}
          >
            <GitBranch size={16} />
          </span>
          <div class="min-w-0">
            <div
              class="text-[10px] font-mono font-black uppercase tracking-wider"
              style={`color: ${flowTheme.inkText};`}
            >
              {flowTheme.label} · {activeDiagram.steps.length} Steps
            </div>
            <div class="text-xs sm:text-sm font-black font-display text-ink truncate">
              {activeDiagram.title}
            </div>
          </div>
        </div>
        <span
          class="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-b-4 text-white text-[11px] font-black uppercase tracking-wider transition-all group-hover:brightness-105 active:translate-y-[2px] active:border-b-2"
          style={`background-color: ${flowTheme.accent}; border-color: ${flowTheme.accent}; border-bottom-color: ${flowTheme.border};`}
        >
          <Maximize2 size={12} />
          <span>Expand Flow</span>
        </span>
      </button>
    {/if}

    <!-- Task Card -->
    {#if lesson?.task}
      <div class="p-4 bg-amber-50/90 rounded-2xl border-2 border-b-4 border-amber-300 shadow-xs">
        <div class="text-[11px] font-black uppercase tracking-wider text-amber-900 mb-2 flex items-center gap-1.5">
          <span>Task Requirement</span>
        </div>
        <div class="task-requirement-content">
          {@html enhanceLessonHtml(lesson.task)}
        </div>
      </div>
    {/if}

    <!-- Capstone / Project Requirements Checklist -->
    {#if projectInfo && lesson?.tests && lesson.tests.length > 0}
      {@const passedCount =
        testResults.length > 0
          ? testResults.filter((r) => r.passed).length
          : Object.values(manualChecklist).filter(Boolean).length}
      <div class="p-4 bg-white dark:bg-slate-900/60 rounded-2xl border-2 border-b-4 border-slate-200 dark:border-slate-700/80 shadow-xs space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">
            Project Checklist
          </span>
          <span class="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold {passedCount === lesson.tests.length ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}">
            {passedCount}/{lesson.tests.length}
          </span>
        </div>
        <ul class="space-y-1.5">
          {#each lesson.tests as req, rIdx}
            {@const autoResult = testResults[rIdx]}
            {@const isChecked = autoResult ? autoResult.passed : Boolean(manualChecklist[rIdx])}
            <li>
              <button
                type="button"
                onclick={() => {
                  if (!autoResult) {
                    manualChecklist = { ...manualChecklist, [rIdx]: !manualChecklist[rIdx] };
                  }
                }}
                class="w-full flex items-start gap-2 text-left text-xs py-1 px-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
              >
                <span
                  class={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 text-[10px] font-black ${
                    isChecked
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : autoResult && !autoResult.passed
                        ? 'bg-red-50 border-red-400 text-red-600'
                        : 'bg-white border-slate-300 text-transparent'
                  }`}
                >
                  {isChecked ? '✓' : autoResult && !autoResult.passed ? '×' : ''}
                </span>
                <span class={isChecked ? 'text-slate-500 line-through' : 'text-slate-700 dark:text-slate-200 font-medium'}>
                  {req.description || `Requirement ${rIdx + 1}`}
                </span>
              </button>
            </li>
          {/each}
        </ul>
      </div>
    {/if}

    <!-- Formative Quick Check Quizzes -->
    {#if lesson?.questions && lesson.questions.length > 0}
      <div class="p-4 bg-indigo-50/70 dark:bg-indigo-950/30 rounded-2xl border-2 border-b-4 border-indigo-200 dark:border-indigo-800 shadow-xs space-y-3">
        <div class="text-[11px] font-black uppercase tracking-wider text-indigo-900 dark:text-indigo-200 flex items-center justify-between gap-2">
          <span>Quick Check</span>
          <span class="font-mono text-[10px] px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-200">
            {lesson.questions.length} {lesson.questions.length === 1 ? 'Question' : 'Questions'}
          </span>
        </div>

        {#each lesson.questions as q, qIdx}
          {@const selected = quizSelections[qIdx]}
          {@const checked = Boolean(quizChecked[qIdx])}
          {@const isCorrect = checked && selected === q.correctIndex}
          <div class="p-3 rounded-xl bg-white dark:bg-slate-900 border border-indigo-100 dark:border-indigo-900/70 space-y-2">
            <p class="text-xs font-bold text-slate-800 dark:text-slate-100 leading-snug">
              {q.prompt}
            </p>
            <div class="space-y-1.5">
              {#each q.options as opt, oIdx}
                {@const isPicked = selected === oIdx}
                <button
                  type="button"
                  onclick={() => {
                    quizSelections = { ...quizSelections, [qIdx]: oIdx };
                    quizChecked = { ...quizChecked, [qIdx]: true };
                    playSound(oIdx === q.correctIndex ? 'pop' : 'tick');
                  }}
                  class={`w-full text-left text-xs px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer flex items-center gap-2 ${
                    checked && oIdx === q.correctIndex
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-900 font-bold'
                      : checked && isPicked && oIdx !== q.correctIndex
                        ? 'bg-red-50 border-red-400 text-red-900 font-semibold'
                        : isPicked
                          ? 'bg-indigo-50 border-indigo-400 text-indigo-900 font-semibold'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-300'
                  }`}
                >
                  <span class="font-mono text-[10px] font-black uppercase text-slate-400 shrink-0">
                    {String.fromCharCode(65 + oIdx)}.
                  </span>
                  <span>{opt}</span>
                </button>
              {/each}
            </div>

            {#if checked}
              <div
                class={`text-[11px] px-2.5 py-2 rounded-lg leading-relaxed ${
                  isCorrect
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                    : 'bg-amber-50 text-amber-900 border border-amber-200'
                }`}
              >
                <span class="font-black">{isCorrect ? 'Correct: ' : 'Not quite: '}</span>
                <span>{q.explanation}</span>
              </div>
            {/if}
          </div>
        {/each}
      </div>
    {/if}

    <!-- Expandable Hints -->
    {#if lesson?.hints && lesson.hints.length > 0}
      <div class="border-2 border-b-4 border-slate-200 dark:border-slate-700/80 rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-3.5">
        <button
          type="button"
          onclick={onToggleHints}
          class="w-full flex items-center justify-between text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <div class="flex items-center gap-2">
            <HelpCircle size={16} class="text-amber-500" />
            <span>Hints ({lesson.hints.length})</span>
          </div>
          <span class="text-[11px] font-mono text-slate-400 dark:text-slate-500">
            {showHints ? 'Hide' : 'Reveal (Alt+H)'}
          </span>
        </button>

        {#if showHints}
          <div class="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700 space-y-2 text-xs text-slate-600 dark:text-slate-300 font-medium">
            {#each lesson.hints.slice(0, revealedHintCount) as hint, hIdx}
              <div class="flex gap-2">
                <span class="font-black text-ink font-mono">{hIdx + 1}.</span>
                <div class="min-w-0 flex-1">{@html enhanceLessonHtml(hint)}</div>
              </div>
            {/each}
            {#if revealedHintCount < lesson.hints.length}
              <div class="pt-1.5 flex items-center gap-2">
                <button
                  type="button"
                  onclick={() => (revealedHintCount = Math.min(lesson?.hints?.length ?? 0, revealedHintCount + 1))}
                  class="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-[11px] cursor-pointer transition-colors"
                >
                  Reveal Next Hint ({revealedHintCount}/{lesson.hints.length})
                </button>
                <button
                  type="button"
                  onclick={() => (revealedHintCount = lesson?.hints?.length ?? 1)}
                  class="px-2 py-1 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 font-semibold text-[11px] cursor-pointer transition-colors"
                >
                  Show All
                </button>
              </div>
            {/if}
          </div>
        {/if}
      </div>
    {/if}
  </div>
</div>
