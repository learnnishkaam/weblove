<script lang="ts">
  import {
    Terminal,
    Code2,
    Network,
    Database,
    ChevronUp,
    ChevronDown,
    Trash2,
    Copy,
    Check,
    ArrowUpRight
  } from '@lucide/svelte';
  import { buildCurlFromRequest } from '../../curl-sandbox/parser';

  export interface ConsoleEntry {
    id: number;
    level: 'log' | 'warn' | 'error' | 'info';
    text: string;
    timestamp: string;
  }

  export interface InspectedDomNode {
    id: string;
    tag: string;
    domId: string;
    classes: string;
    text: string;
    depth: number;
    styles: {
      display: string;
      position: string;
      color: string;
      backgroundColor: string;
      fontSize: string;
      width: string;
      height: string;
      margin: string;
      border: string;
      padding: string;
    };
  }

  export interface NetworkEntry {
    id: number;
    method: string;
    url: string;
    status: number;
    statusText: string;
    durationMs: number;
    requestHeaders: Record<string, string>;
    requestBody: string | null;
    responseHeaders: Record<string, string>;
    responseBody: string;
  }

  export interface StorageSnapshot {
    localStorage: Array<{ key: string; value: string }>;
    sessionStorage: Array<{ key: string; value: string }>;
    cookies: Array<{ key: string; value: string }>;
  }

  interface Props {
    isOpen: boolean;
    onToggleOpen: () => void;
    consoleEntries: ConsoleEntry[];
    onClearConsole: () => void;
    domNodes: InspectedDomNode[];
    networkEntries: NetworkEntry[];
    onClearNetwork: () => void;
    storage: StorageSnapshot;
    onOpenInCurlLab?: (curlCommand: string) => void;
  }

  let {
    isOpen,
    onToggleOpen,
    consoleEntries,
    onClearConsole,
    domNodes,
    networkEntries,
    onClearNetwork,
    storage,
    onOpenInCurlLab
  }: Props = $props();

  type DevTab = 'console' | 'elements' | 'network' | 'storage';

  let activeTab = $state<DevTab>('console');
  let selectedDomId = $state<string | null>(null);
  let selectedNetId = $state<number | null>(null);
  let copiedNetId = $state<number | null>(null);

  let errorCount = $derived(consoleEntries.filter((e) => e.level === 'error').length);

  let storageTotal = $derived(
    storage.localStorage.length + storage.sessionStorage.length + storage.cookies.length
  );

  let selectedDomNode = $derived(
    domNodes.find((n) => n.id === selectedDomId) ?? domNodes[0] ?? null
  );

  let selectedNetwork = $derived(
    networkEntries.find((n) => n.id === selectedNetId) ?? networkEntries[networkEntries.length - 1] ?? null
  );

  function selectTab(tab: DevTab) {
    activeTab = tab;

    if (!isOpen) {
      onToggleOpen();
    }
  }

  async function copyAsCurl(entry: NetworkEntry) {
    const cmd = buildCurlFromRequest({
      method: entry.method,
      url: entry.url,
      headers: entry.requestHeaders,
      body: entry.requestBody
    });

    try {
      await navigator.clipboard?.writeText(cmd);
    } catch {
      // Clipboard may be restricted in headless/sandbox environments
    }

    copiedNetId = entry.id;
    setTimeout(() => {
      if (copiedNetId === entry.id) copiedNetId = null;
    }, 1500);
  }

  function sendToCurlLab(entry: NetworkEntry) {
    if (!onOpenInCurlLab) return;

    const cmd = buildCurlFromRequest({
      method: entry.method,
      url: entry.url,
      headers: entry.requestHeaders,
      body: entry.requestBody
    });

    onOpenInCurlLab(cmd);
  }
</script>

<div class="border-t border-slate-200 dark:border-slate-700 bg-slate-900 text-slate-200 shrink-0 select-text">
  <!-- DevTools Tab Bar -->
  <div class="h-8 px-2 flex items-center justify-between bg-slate-800/95 gap-1">
    <div class="flex items-center gap-0.5 min-w-0 overflow-x-auto">
      <button
        type="button"
        onclick={() => selectTab('console')}
        class={`inline-flex items-center gap-1.5 px-2 py-1 rounded text-[11px] font-mono font-bold transition-colors cursor-pointer shrink-0 ${
          isOpen && activeTab === 'console'
            ? 'bg-slate-950 text-white'
            : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
        }`}
      >
        <Terminal size={12} class="text-slate-400" />
        <span>Console</span>
        {#if consoleEntries.length > 0}
          <span class="px-1.5 rounded-full text-[9.5px] bg-slate-700 text-slate-200">{consoleEntries.length}</span>
        {/if}
        {#if errorCount > 0}
          <span class="px-1.5 rounded-full text-[9.5px] bg-red-600 text-white">{errorCount}</span>
        {/if}
      </button>

      <button
        type="button"
        onclick={() => selectTab('elements')}
        class={`inline-flex items-center gap-1.5 px-2 py-1 rounded text-[11px] font-mono font-bold transition-colors cursor-pointer shrink-0 ${
          isOpen && activeTab === 'elements'
            ? 'bg-slate-950 text-white'
            : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
        }`}
      >
        <Code2 size={12} class="text-sky-400" />
        <span>Elements</span>
      </button>

      <button
        type="button"
        onclick={() => selectTab('network')}
        class={`inline-flex items-center gap-1.5 px-2 py-1 rounded text-[11px] font-mono font-bold transition-colors cursor-pointer shrink-0 ${
          isOpen && activeTab === 'network'
            ? 'bg-slate-950 text-white'
            : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
        }`}
      >
        <Network size={12} class="text-emerald-400" />
        <span>Network</span>
        {#if networkEntries.length > 0}
          <span class="px-1.5 rounded-full text-[9.5px] bg-emerald-700 text-white">{networkEntries.length}</span>
        {/if}
      </button>

      <button
        type="button"
        onclick={() => selectTab('storage')}
        class={`inline-flex items-center gap-1.5 px-2 py-1 rounded text-[11px] font-mono font-bold transition-colors cursor-pointer shrink-0 ${
          isOpen && activeTab === 'storage'
            ? 'bg-slate-950 text-white'
            : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
        }`}
      >
        <Database size={12} class="text-amber-400" />
        <span>Storage</span>
        {#if storageTotal > 0}
          <span class="px-1.5 rounded-full text-[9.5px] bg-slate-700 text-slate-200">{storageTotal}</span>
        {/if}
      </button>
    </div>

    <div class="flex items-center gap-1 shrink-0">
      {#if isOpen && activeTab === 'console' && consoleEntries.length > 0}
        <button
          type="button"
          onclick={onClearConsole}
          class="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10.5px] font-mono text-slate-400 hover:text-white cursor-pointer"
          title="Clear console"
        >
          <Trash2 size={11} />
        </button>
      {:else if isOpen && activeTab === 'network' && networkEntries.length > 0}
        <button
          type="button"
          onclick={onClearNetwork}
          class="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10.5px] font-mono text-slate-400 hover:text-white cursor-pointer"
          title="Clear network log"
        >
          <Trash2 size={11} />
        </button>
      {/if}

      <button
        type="button"
        onclick={onToggleOpen}
        class="inline-flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:text-white hover:bg-slate-700 cursor-pointer"
        title={isOpen ? 'Collapse DevTools drawer' : 'Expand DevTools drawer'}
        aria-label={isOpen ? 'Collapse DevTools drawer' : 'Expand DevTools drawer'}
      >
        {#if isOpen}
          <ChevronDown size={13} />
        {:else}
          <ChevronUp size={13} />
        {/if}
      </button>
    </div>
  </div>

  <!-- DevTools Content Body -->
  {#if isOpen}
    <div class="max-h-48 overflow-y-auto bg-slate-950 font-mono text-[11px] scrollbar-themed">
      {#if activeTab === 'console'}
        <div class="px-3 py-2 space-y-1">
          {#if consoleEntries.length === 0}
            <div class="text-slate-500 italic py-1">No console output yet. Use console.log(), console.warn(), or console.error() in your JS.</div>
          {:else}
            {#each consoleEntries as entry (entry.id)}
              <div
                class={`flex items-start gap-2 px-2 py-1 rounded ${
                  entry.level === 'error'
                    ? 'bg-red-950/60 text-red-300 border-l-2 border-red-500'
                    : entry.level === 'warn'
                      ? 'bg-amber-950/50 text-amber-300 border-l-2 border-amber-500'
                      : 'text-slate-200'
                }`}
              >
                <span class="text-[10px] text-slate-500 shrink-0 mt-0.5">{entry.timestamp}</span>
                <span class="whitespace-pre-wrap break-all">{entry.text}</span>
              </div>
            {/each}
          {/if}
        </div>
      {:else if activeTab === 'elements'}
        {#if domNodes.length === 0}
          <div class="px-3 py-3 text-slate-500 italic">No DOM elements captured yet. Add HTML markup to inspect elements and box model metrics.</div>
        {:else}
          <div class="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-800">
            <div class="p-2 space-y-0.5 max-h-44 overflow-y-auto">
              {#each domNodes as node (node.id)}
                <button
                  type="button"
                  onclick={() => (selectedDomId = node.id)}
                  style={`padding-left: ${6 + node.depth * 12}px;`}
                  class={`w-full text-left py-0.5 pr-2 rounded truncate cursor-pointer transition-colors ${
                    selectedDomNode?.id === node.id
                      ? 'bg-sky-500/20 text-sky-200'
                      : 'text-slate-300 hover:bg-slate-800/80'
                  }`}
                >
                  <span class="text-pink-400">&lt;{node.tag}</span>{#if node.domId}<span class="text-amber-300">#{node.domId}</span>{/if}{#if node.classes}<span class="text-emerald-300">.{node.classes.split(' ').slice(0, 2).join('.')}</span>{/if}<span class="text-pink-400">&gt;</span>
                  {#if node.text}
                    <span class="text-slate-500 ml-1">{node.text}</span>
                  {/if}
                </button>
              {/each}
            </div>

            {#if selectedDomNode}
              <div class="p-2.5 space-y-1.5 text-[10.5px]">
                <div class="text-sky-300 font-bold">
                  Computed Box &amp; Styles: &lt;{selectedDomNode.tag}&gt;
                </div>
                <div class="grid grid-cols-2 gap-1 text-slate-300">
                  <div><span class="text-slate-500">size:</span> {selectedDomNode.styles.width} × {selectedDomNode.styles.height}</div>
                  <div><span class="text-slate-500">display:</span> {selectedDomNode.styles.display}</div>
                  <div><span class="text-slate-500">margin:</span> {selectedDomNode.styles.margin}</div>
                  <div><span class="text-slate-500">padding:</span> {selectedDomNode.styles.padding}</div>
                  <div><span class="text-slate-500">position:</span> {selectedDomNode.styles.position}</div>
                  <div><span class="text-slate-500">font-size:</span> {selectedDomNode.styles.fontSize}</div>
                </div>
              </div>
            {/if}
          </div>
        {/if}
      {:else if activeTab === 'network'}
        {#if networkEntries.length === 0}
          <div class="px-3 py-3 text-slate-500 italic">No fetch() requests recorded yet. Call fetch('/api/health') in preview JS or use the curl tab.</div>
        {:else}
          <div class="divide-y divide-slate-800">
            <div class="max-h-24 overflow-y-auto divide-y divide-slate-800/70">
              {#each networkEntries as req (req.id)}
                <div class="flex items-center justify-between gap-2 px-2.5 py-1 hover:bg-slate-900">
                  <button
                    type="button"
                    onclick={() => (selectedNetId = req.id)}
                    class="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <span class="font-bold text-sky-400 shrink-0">{req.method}</span>
                    <span class={`px-1.5 rounded text-[10px] font-bold shrink-0 ${req.status < 300 ? 'bg-emerald-500/20 text-emerald-300' : req.status < 400 ? 'bg-amber-500/20 text-amber-300' : 'bg-red-500/20 text-red-300'}`}>
                      {req.status}
                    </span>
                    <span class="truncate text-slate-200">{req.url}</span>
                    <span class="text-slate-500 shrink-0">{req.durationMs}ms</span>
                  </button>
                  <div class="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onclick={() => copyAsCurl(req)}
                      class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 cursor-pointer"
                      title="Copy request as curl command"
                    >
                      {#if copiedNetId === req.id}
                        <Check size={10} class="text-emerald-400" />
                        <span>Copied</span>
                      {:else}
                        <Copy size={10} />
                        <span>Copy cURL</span>
                      {/if}
                    </button>
                    {#if onOpenInCurlLab}
                      <button
                        type="button"
                        onclick={() => sendToCurlLab(req)}
                        class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-400/20 hover:bg-amber-400/30 text-[10px] text-amber-300 cursor-pointer"
                        title="Open this request in the curl Lab"
                      >
                        <ArrowUpRight size={10} />
                        <span>curl</span>
                      </button>
                    {/if}
                  </div>
                </div>
              {/each}
            </div>

            {#if selectedNetwork}
              <div class="px-3 py-2 text-[10.5px] bg-slate-900/60 space-y-1">
                <div class="text-emerald-300 font-bold">
                  {selectedNetwork.method} {selectedNetwork.url} → {selectedNetwork.status} {selectedNetwork.statusText}
                </div>
                {#if selectedNetwork.responseBody}
                  <pre class="text-slate-300 whitespace-pre-wrap break-all max-h-20 overflow-y-auto">{selectedNetwork.responseBody}</pre>
                {/if}
              </div>
            {/if}
          </div>
        {/if}
      {:else}
        <div class="px-3 py-2 space-y-2 text-[10.5px]">
          <div>
            <div class="text-amber-300 font-bold mb-1">localStorage ({storage.localStorage.length})</div>
            {#if storage.localStorage.length === 0}
              <div class="text-slate-500 italic">Empty</div>
            {:else}
              {#each storage.localStorage as item (`ls:${item.key}`)}
                <div class="flex justify-between gap-2 border-b border-slate-800/80 py-0.5">
                  <span class="text-sky-300">{item.key}</span>
                  <span class="text-slate-300 truncate">{item.value}</span>
                </div>
              {/each}
            {/if}
          </div>

          <div>
            <div class="text-emerald-300 font-bold mb-1">sessionStorage ({storage.sessionStorage.length}) &amp; Cookies ({storage.cookies.length})</div>
            {#if storage.sessionStorage.length === 0 && storage.cookies.length === 0}
              <div class="text-slate-500 italic">Empty</div>
            {:else}
              {#each storage.sessionStorage as item (`ss:${item.key}`)}
                <div class="flex justify-between gap-2 border-b border-slate-800/80 py-0.5">
                  <span class="text-emerald-300">session:{item.key}</span>
                  <span class="text-slate-300 truncate">{item.value}</span>
                </div>
              {/each}
              {#each storage.cookies as item (`ck:${item.key}`)}
                <div class="flex justify-between gap-2 border-b border-slate-800/80 py-0.5">
                  <span class="text-pink-300">cookie:{item.key}</span>
                  <span class="text-slate-300 truncate">{item.value}</span>
                </div>
              {/each}
            {/if}
          </div>
        </div>
      {/if}
    </div>
  {/if}
</div>
