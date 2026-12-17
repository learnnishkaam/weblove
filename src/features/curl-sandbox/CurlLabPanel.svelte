<script lang="ts">
  import { Play, GitBranch, RotateCcw, CornerDownLeft } from '@lucide/svelte';
  import {
    createOfflineContainerState,
    curlToFlowDiagram,
    executeCurl,
    LOGIN_PLAYBOOK_CMD,
    PLAYBOOK_GROUPS,
    QUICK_LAUNCH_PLAYBOOKS,
    type CurlExecutionResult,
    type OfflineContainerState,
    type PlaybookEntry
  } from './index';
  import type { FlowDiagram } from '../flow-visualizer/types';

  interface Props {
    initialCommand?: string;
    onTraceDiagram?: (diagram: FlowDiagram) => void;
    onActivity?: (requestCount: number) => void;
  }

  type MainView = 'output' | 'container' | 'playbooks';

  type OutputSubTab = 'body' | 'headers' | 'wire';

  let {
    initialCommand = 'curl -i https://api.haydermuhib.me/health',
    onTraceDiagram,
    onActivity
  }: Props = $props();

  const TOTAL_PLAYBOOKS = PLAYBOOK_GROUPS.reduce((sum, group) => sum + group.entries.length, 0);

  let commandInput = $state('');
  let activeView = $state<MainView>('output');
  let outputTab = $state<OutputSubTab>('body');
  let cookieJar = $state<Record<string, string>>({});
  let container = $state<OfflineContainerState>(createOfflineContainerState());
  let lastResult = $state<CurlExecutionResult | null>(null);
  let lastAppliedInitial = '';

  $effect(() => {
    const incoming = initialCommand;

    if (incoming && incoming !== lastAppliedInitial) {
      lastAppliedInitial = incoming;
      commandInput = incoming;
    }
  });

  function runCommand(cmdOverride?: string) {
    const toRun = (cmdOverride ?? commandInput).trim();

    if (!toRun) return;

    if (cmdOverride) {
      commandInput = cmdOverride;
    }

    const nextContainer: OfflineContainerState = {
      ...container,
      tasks: container.tasks.map((task) => ({ ...task })),
      sessions: Object.fromEntries(
        Object.entries(container.sessions).map(([id, sess]) => [id, { ...sess }])
      )
    };

    const res = executeCurl(toRun, cookieJar, nextContainer);
    container = nextContainer;
    lastResult = res;
    activeView = 'output';

    if (res.parsed.verbose) {
      outputTab = 'wire';
    } else if (res.parsed.headOnly && !res.stdout.includes('{')) {
      outputTab = 'headers';
    } else {
      outputTab = 'body';
    }

    if (res.finalHop?.responseHeaders['set-cookie'] || Object.keys(res.cookies).length > 0) {
      cookieJar = { ...res.cookies };
    }

    onActivity?.(container.requestCount);
  }

  function resetContainer() {
    container = createOfflineContainerState();
    cookieJar = {};
    lastResult = null;
    activeView = 'output';
    onActivity?.(0);
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      runCommand();
    }
  }

  function handleTrace() {
    if (!lastResult || !onTraceDiagram) return;

    onTraceDiagram(curlToFlowDiagram(lastResult));
  }

  let cookieEntries = $derived(Object.entries(cookieJar));

  let activeSession = $derived(
    container.activeSessionId ? container.sessions[container.activeSessionId] ?? null : null
  );

  let sessionList = $derived(Object.values(container.sessions));

  let responseHeaderEntries = $derived(
    lastResult?.finalHop ? Object.entries(lastResult.finalHop.responseHeaders) : []
  );

  let wireLines = $derived(
    lastResult?.stderr ? lastResult.stderr.split('\n').filter((line) => line.length > 0) : []
  );

  function statusColorClass(status: number): string {
    if (status >= 200 && status < 300) return 'text-emerald-400';

    if (status >= 300 && status < 400) return 'text-amber-400';

    return 'text-rose-400';
  }

  function methodColorClass(method: PlaybookEntry['method']): string {
    switch (method) {
      case 'POST':
        return 'text-emerald-400';
      case 'PATCH':
        return 'text-violet-400';
      case 'DELETE':
        return 'text-rose-400';
      case 'HEAD':
        return 'text-sky-400';
      case 'OPTIONS':
        return 'text-amber-400';
      default:
        return 'text-slate-200';
    }
  }

  function wireLineClass(line: string): string {
    if (line.startsWith('>')) return 'text-sky-300';

    if (line.startsWith('<')) return 'text-emerald-300';

    if (line.startsWith('*')) return 'text-zinc-500';

    return 'text-rose-400';
  }
</script>

<div class="flex flex-col h-full w-full bg-[#0A0C10] text-zinc-200 select-text overflow-hidden font-sans">
  <!-- Top Ruled Telemetry & Navigation Bar (data-terminal style) -->
  <div class="h-9 bg-[#101319] border-b border-[#1E232C] px-3 flex items-center justify-between gap-2 shrink-0">
    <!-- Active Container Telemetry -->
    <div class="flex items-center gap-2 min-w-0 font-mono text-[11px]">
      <span class="h-2 w-2 rounded-full bg-emerald-400 shrink-0" title="Level 14 Isolated Offline Container Running"></span>
      <span class="text-zinc-100 font-bold tracking-tight truncate">{container.containerId}</span>
      <span class="text-zinc-600 hidden sm:inline">/</span>
      <span class="text-zinc-400 hidden sm:inline truncate">api.haydermuhib.me</span>
      <span class="text-zinc-600 hidden md:inline">·</span>
      <span class="text-zinc-500 tabular-nums hidden md:inline">{container.requestCount} req</span>
    </div>

    <!-- Underline View Tabs + Quiet Utility Actions -->
    <div class="flex items-center gap-3 h-full shrink-0">
      <div class="flex items-center gap-3 h-full" role="tablist" aria-label="Container panel views">
        <button
          type="button"
          role="tab"
          aria-selected={activeView === 'output'}
          onclick={() => (activeView = 'output')}
          class={`h-full inline-flex items-center text-[11px] font-semibold border-b-2 transition-colors cursor-pointer ${
            activeView === 'output'
              ? 'border-emerald-400 text-zinc-100'
              : 'border-transparent text-zinc-500 hover:text-zinc-300'
          }`}
        >
          Output
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeView === 'container'}
          onclick={() => (activeView = 'container')}
          class={`h-full inline-flex items-center gap-1.5 text-[11px] font-semibold border-b-2 transition-colors cursor-pointer ${
            activeView === 'container'
              ? 'border-emerald-400 text-zinc-100'
              : 'border-transparent text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <span>Container</span>
          <span class="font-mono text-[10px] text-zinc-500 tabular-nums">{container.tasks.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeView === 'playbooks'}
          onclick={() => (activeView = 'playbooks')}
          class={`h-full inline-flex items-center text-[11px] font-semibold border-b-2 transition-colors cursor-pointer ${
            activeView === 'playbooks'
              ? 'border-emerald-400 text-zinc-100'
              : 'border-transparent text-zinc-500 hover:text-zinc-300'
          }`}
        >
          Playbooks
        </button>
      </div>

      <div class="h-3.5 w-px bg-[#1E232C]"></div>

      <div class="flex items-center gap-2">
        {#if lastResult?.finalHop && onTraceDiagram}
          <button
            type="button"
            onclick={handleTrace}
            class="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer"
            title="Expand this request into the interactive Flow Visualizer"
          >
            <GitBranch size={12} />
            <span>Trace</span>
          </button>
        {/if}

        <button
          type="button"
          onclick={resetContainer}
          class="inline-flex items-center text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
          title="Reset container DB, sessions, and cookies"
          aria-label="Reset container"
        >
          <RotateCcw size={12} />
        </button>
      </div>
    </div>
  </div>

  <!-- Single-Row Command Prompt Bar -->
  <div class="bg-[#0D1015] border-b border-[#1E232C] px-3 py-2 flex items-center gap-2 shrink-0">
    <span class="font-mono text-xs font-bold text-emerald-400 select-none shrink-0">$</span>
    <input
      type="text"
      bind:value={commandInput}
      onkeydown={handleKeyDown}
      placeholder="curl -i https://api.haydermuhib.me/health"
      class="flex-1 min-w-0 bg-transparent font-mono text-[12px] text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
      aria-label="curl command input"
    />
    <button
      type="button"
      onclick={() => runCommand()}
      class="inline-flex items-center gap-1.5 h-7 px-3 rounded bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-[11px] transition-colors cursor-pointer shrink-0"
    >
      <Play size={11} class="fill-current" />
      <span>Run</span>
    </button>
  </div>

  <!-- Main Workspace Surface -->
  <div class="flex-1 min-h-0 overflow-y-auto scrollbar-themed">
    {#if activeView === 'container'}
      <div class="divide-y divide-[#1E232C] font-mono text-[11px]">
        <div class="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-[#0D1015]">
          <div class="space-y-0.5">
            <div class="text-zinc-100 font-semibold font-sans text-xs">
              Level 14 Isolated Offline Environment
            </div>
            <div class="text-zinc-500 text-[10.5px] font-sans">
              Virtual HTTP/2 server at <code class="text-zinc-300 font-mono">api.haydermuhib.me</code>: zero external internet traffic.
            </div>
          </div>
          <div class="text-right tabular-nums">
            <div class="text-emerald-400 font-bold text-[11px]">Running · Local</div>
            <div class="text-zinc-500 text-[10px]">{container.requestCount} requests served</div>
          </div>
        </div>

        <div class="px-3.5 py-2.5">
          <div class="flex items-center justify-between mb-2">
            <span class="text-[11px] font-sans font-semibold text-zinc-400">Session Store (/auth/*)</span>
            <span class="text-[10.5px] text-zinc-500 tabular-nums">
              {cookieEntries.length} cookie{cookieEntries.length === 1 ? '' : 's'} in jar
            </span>
          </div>

          {#if sessionList.length === 0}
            <div class="flex items-center justify-between py-1 text-zinc-500">
              <span>No active session: run POST /auth/login to issue cookie &amp; token</span>
              <button
                type="button"
                onclick={() => runCommand(LOGIN_PLAYBOOK_CMD)}
                class="text-emerald-400 hover:text-emerald-300 font-sans font-semibold cursor-pointer shrink-0 ml-2"
              >
                Login →
              </button>
            </div>
          {:else}
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="text-[10px] text-zinc-500 border-b border-[#1E232C]">
                  <th class="py-1 font-medium">Session ID</th>
                  <th class="py-1 font-medium">Token</th>
                  <th class="py-1 font-medium text-right">State</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#181C24]">
                {#each sessionList as sess (sess.sessionId)}
                  <tr>
                    <td class="py-1.5 text-zinc-200">{sess.sessionId}</td>
                    <td class="py-1.5 text-zinc-400">{sess.accessToken}</td>
                    <td class={`py-1.5 text-right font-bold ${sess.revoked ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {sess.revoked ? 'Revoked' : 'Active'}
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
          {/if}
        </div>

        <div class="px-3.5 py-2.5">
          <div class="flex items-center justify-between mb-2">
            <span class="text-[11px] font-sans font-semibold text-zinc-400">In-Memory Database (/tasks)</span>
            <span class="text-[10.5px] text-zinc-500 tabular-nums">{container.tasks.length} rows</span>
          </div>

          {#if container.tasks.length === 0}
            <div class="py-1 text-zinc-500">Table empty: run POST /tasks to insert a row</div>
          {:else}
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="text-[10px] text-zinc-500 border-b border-[#1E232C]">
                  <th class="py-1 font-medium w-14">ID</th>
                  <th class="py-1 font-medium">Title</th>
                  <th class="py-1 font-medium text-right w-16">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#181C24]">
                {#each container.tasks as task (task.id)}
                  <tr>
                    <td class="py-1.5 text-zinc-500 tabular-nums">#{task.id}</td>
                    <td class="py-1.5 text-zinc-200">{task.title}</td>
                    <td class={`py-1.5 text-right ${task.done ? 'text-emerald-400' : 'text-zinc-500'}`}>
                      {task.done ? 'done' : 'open'}
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
          {/if}
        </div>
      </div>
    {:else if activeView === 'playbooks'}
      <div class="divide-y divide-[#1E232C]">
        {#each PLAYBOOK_GROUPS as group (group.title)}
          <div class="py-2">
            <div class="px-3.5 pb-1.5 text-[11px] font-semibold text-zinc-400">
              {group.title}
            </div>
            <div class="divide-y divide-[#151921]">
              {#each group.entries as entry (`${entry.method}:${entry.path}:${entry.summary}`)}
                <button
                  type="button"
                  onclick={() => runCommand(entry.cmd)}
                  class="w-full px-3.5 py-1.5 flex items-center justify-between gap-3 hover:bg-[#131720] transition-colors text-left cursor-pointer group"
                >
                  <div class="flex items-center gap-2.5 min-w-0">
                    <span class={`font-mono text-[10.5px] font-bold w-14 shrink-0 ${methodColorClass(entry.method)}`}>
                      {entry.method}
                    </span>
                    <span class="font-mono text-[11.5px] text-zinc-200 shrink-0">{entry.path}</span>
                    <span class="text-[11px] text-zinc-500 truncate hidden sm:inline">
                      {entry.summary}
                    </span>
                  </div>
                  <CornerDownLeft size={12} class="text-zinc-600 group-hover:text-zinc-300 shrink-0 transition-colors" />
                </button>
              {/each}
            </div>
          </div>
        {/each}
      </div>
    {:else if !lastResult}
      <div class="divide-y divide-[#1E232C]">
        <div class="px-3.5 py-2 flex items-center justify-between text-[11px] text-zinc-400 bg-[#0D1015]">
          <span>Click a request below or type any <code class="font-mono text-zinc-200">curl</code> command above</span>
          <button
            type="button"
            onclick={() => (activeView = 'playbooks')}
            class="text-emerald-400 hover:text-emerald-300 font-semibold cursor-pointer shrink-0 ml-2"
          >
            All {TOTAL_PLAYBOOKS} playbooks →
          </button>
        </div>

        <div class="divide-y divide-[#151921]">
          {#each QUICK_LAUNCH_PLAYBOOKS as item (item.path)}
            <button
              type="button"
              onclick={() => runCommand(item.cmd)}
              class="w-full px-3.5 py-2 flex items-center justify-between gap-3 hover:bg-[#131720] transition-colors text-left cursor-pointer group"
            >
              <div class="flex items-center gap-2.5 min-w-0">
                <span class={`font-mono text-[10.5px] font-bold w-11 shrink-0 ${methodColorClass(item.method)}`}>
                  {item.method}
                </span>
                <span class="font-mono text-[11.5px] text-zinc-100 shrink-0">{item.path}</span>
                <span class="text-[11px] text-zinc-500 truncate">{item.summary}</span>
              </div>
              <CornerDownLeft size={12} class="text-zinc-600 group-hover:text-emerald-400 shrink-0 transition-colors" />
            </button>
          {/each}
        </div>
      </div>
    {:else}
      <div class="flex flex-col min-h-full">
        <div class="px-3.5 py-2 bg-[#0D1015] border-b border-[#1E232C] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
          <div class="flex items-center gap-2.5 min-w-0">
            {#if lastResult.finalHop}
              <span class={`font-bold tabular-nums ${statusColorClass(lastResult.finalHop.status)}`}>
                {lastResult.finalHop.status} {lastResult.finalHop.statusText}
              </span>
              <span class="text-zinc-600">·</span>
              <span class="text-zinc-400 tabular-nums">{lastResult.finalHop.durationMs}ms</span>
              {#if lastResult.hops.length > 1}
                <span class="text-zinc-600">·</span>
                <span class="text-amber-400 tabular-nums">{lastResult.hops.length} hops</span>
              {/if}
              {#if lastResult.finalHop.responseHeaders['content-type']}
                <span class="text-zinc-600 hidden sm:inline">·</span>
                <span class="text-zinc-500 truncate hidden sm:inline">
                  {lastResult.finalHop.responseHeaders['content-type'].split(';')[0]}
                </span>
              {/if}
            {:else}
              <span class="text-rose-400 font-bold">Command Error</span>
            {/if}
            <span class="text-zinc-600">·</span>
            <span class={`tabular-nums ${lastResult.exitCode === 0 ? 'text-zinc-400' : 'text-rose-400 font-bold'}`}>
              exit {lastResult.exitCode}
            </span>
          </div>

          <div class="flex items-center gap-3 font-sans text-[11px] shrink-0">
            <button
              type="button"
              onclick={() => (outputTab = 'body')}
              class={`cursor-pointer transition-colors ${
                outputTab === 'body' ? 'text-zinc-100 font-semibold' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Body
            </button>
            <button
              type="button"
              onclick={() => (outputTab = 'headers')}
              class={`cursor-pointer transition-colors ${
                outputTab === 'headers' ? 'text-zinc-100 font-semibold' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Headers ({responseHeaderEntries.length})
            </button>
            {#if wireLines.length > 0}
              <button
                type="button"
                onclick={() => (outputTab = 'wire')}
                class={`cursor-pointer transition-colors ${
                  outputTab === 'wire' ? 'text-zinc-100 font-semibold' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                Wire ({wireLines.length})
              </button>
            {/if}
          </div>
        </div>

        {#if lastResult.finalHop?.gateNote}
          <div class="px-3.5 py-1.5 border-b border-[#181C24] text-[11.5px] text-zinc-300 flex items-center justify-between gap-2">
            <span class="truncate">{lastResult.finalHop.gateNote}</span>
            {#if activeSession}
              <span class="font-mono text-[10px] text-emerald-400 shrink-0">
                session active
              </span>
            {/if}
          </div>
        {/if}

        <div class="p-3.5 font-mono text-[11.5px] leading-relaxed">
          {#if outputTab === 'headers'}
            <table class="w-full text-left border-collapse">
              <tbody class="divide-y divide-[#161A22]">
                {#each responseHeaderEntries as [key, value] (key)}
                  <tr>
                    <td class="py-1 pr-4 text-zinc-400 align-top whitespace-nowrap">{key}</td>
                    <td class="py-1 text-zinc-200 break-all">{value}</td>
                  </tr>
                {/each}
              </tbody>
            </table>
          {:else if outputTab === 'wire'}
            <div class="space-y-0.5">
              {#each wireLines as line, idx (`${idx}:${line}`)}
                <div class={`whitespace-pre-wrap break-words ${wireLineClass(line)}`}>{line}</div>
              {/each}
            </div>
          {:else}
            {#if lastResult.stderr && !lastResult.parsed.verbose}
              <pre class="whitespace-pre-wrap break-words text-rose-400 mb-2">{lastResult.stderr}</pre>
            {/if}
            {#if lastResult.stdout}
              <pre class="whitespace-pre-wrap break-words text-zinc-200">{lastResult.stdout}</pre>
            {:else if lastResult.finalHop}
              <div class="text-zinc-500">
                Empty response body ({lastResult.finalHop.status} {lastResult.finalHop.statusText}). Switch to
                <button
                  type="button"
                  onclick={() => (outputTab = 'headers')}
                  class="text-zinc-200 underline cursor-pointer"
                >
                  Headers
                </button>
                to inspect status &amp; headers.
              </div>
            {/if}
          {/if}
        </div>
      </div>
    {/if}
  </div>
</div>
